package cn.trailguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:upgrade-test")
class CatalogUpgradeTest {
    @Autowired ContentRepository repository;
    @Autowired CatalogStore store;
    @Autowired ObjectMapper mapper;
    @Autowired PlatformTransactionManager transactions;
    @Autowired JdbcTemplate jdbc;
    @TempDir Path directory;
    Model.Catalog original;
    Model.Catalog target;
    CatalogBackups backups;
    CatalogUpgrade upgrade;

    @BeforeEach void prepare() throws Exception {
        repository.deleteAll();
        try (var stream = getClass().getResourceAsStream("/catalog-original.json")) {
            original = mapper.readValue(stream, Model.Catalog.class);
        }
        var articles = original.articles().stream().map(a -> withIntro(a, "Expanded " + a.intro())).toList();
        target = catalog("expanded-v2", articles, original.rules());
        backups = new CatalogBackups(mapper, directory);
        upgrade = new CatalogUpgrade(repository, mapper, transactions, backups);
    }

    @Test void plainReadNeverUpgradesExistingContent() {
        store.save(original, null);
        assertThat(store.get()).isEqualTo(original);
        assertThat(repository.findById(1L).orElseThrow().revision).isZero();
    }

    @Test void upgradeBacksUpExactPayloadAndOnlyReplacesUnmodifiedArticles() throws Exception {
        var articles = new ArrayList<>(original.articles());
        articles.set(0, withIntro(articles.get(0), "My custom guide"));
        var unpublished = articles.get(1);
        articles.set(1, new Model.Article(unpublished.id(), unpublished.name(), unpublished.body(), unpublished.system(), unpublished.intro(), unpublished.usage(), unpublished.types(), unpublished.selection(), unpublished.pairing(), unpublished.mistakes(), unpublished.source(), unpublished.updated(), false));
        String deleted = articles.remove(2).id();
        articles.add(new Model.Article("custom-gear", "自定义", "body", "system", "intro", "usage", "types", "selection", "pairing", "mistakes", "https://example.org", "2026-01-01", true));
        var rules = original.rules().stream().filter(r -> !r.gear().equals(deleted) && !r.gear().equals(unpublished.id())).toList();
        var current = new Model.Catalog("custom-v1", -5, 35, 12, articles, rules);
        store.save(current, null);
        jdbc.update("update content_document set payload=? where id=1", mapper.writerWithDefaultPrettyPrinter().writeValueAsString(current));
        String before = repository.findById(1L).orElseThrow().payload;

        var result = upgrade.upgrade(original, target);

        assertThat(result.updated()).isEqualTo(19);
        assertThat(result.skipped()).isEqualTo(3);
        assertThat(result.updatedIds()).hasSize(19).contains(articles.get(2).id());
        assertThat(result.skippedIds()).containsExactly(articles.get(0).id(), articles.get(1).id(), "custom-gear");
        assertThat(result.missingIds()).containsExactly(deleted);
        var saved = store.get();
        assertThat(saved.version()).isEqualTo("expanded-v2");
        assertThat(saved.minTemp()).isEqualTo(-5);
        assertThat(saved.maxTemp()).isEqualTo(35);
        assertThat(saved.coolBelow()).isEqualTo(12);
        assertThat(saved.rules()).isEqualTo(rules);
        assertThat(saved.articles()).contains(articles.get(0), articles.get(1), articles.get(articles.size() - 1));
        assertThat(saved.articles()).noneMatch(a -> a.id().equals(deleted));
        assertThat(saved.articles().get(2).intro()).startsWith("Expanded ");
        var backup = mapper.readTree(Files.readString(directory.resolve(result.backup())));
        assertThat(backup.path("beforePayload").asText()).isEqualTo(before);
        assertThat(backup.path("beforeVersion").asText()).isEqualTo("custom-v1");
        assertThat(backup.path("beforeRevision").asLong()).isZero();
        assertThat(backup.path("afterPayload").asText()).isEqualTo(repository.findById(1L).orElseThrow().payload);
        assertThat(backup.path("afterRevision").asLong()).isEqualTo(1);
    }

    @Test void repeatUpgradeDoesNotChangeRevisionVersionOrWriteAnotherBackup() throws Exception {
        store.save(original, null);
        upgrade.upgrade(original, target);
        var before = repository.findById(1L).orElseThrow();
        var result = upgrade.upgrade(original, target);
        assertThat(result.updated()).isZero();
        assertThat(result.backup()).isNull();
        var after = repository.findById(1L).orElseThrow();
        assertThat(after.payload).isEqualTo(before.payload);
        assertThat(after.revision).isEqualTo(before.revision);
        try (var files = Files.list(directory)) { assertThat(files.count()).isEqualTo(1); }
    }

    @Test void backupFailureLeavesDatabaseUntouched() throws Exception {
        store.save(original, null);
        Path file = Files.writeString(directory.resolve("not-a-directory"), "occupied");
        upgrade = new CatalogUpgrade(repository, mapper, transactions, new CatalogBackups(mapper, file));
        assertThatThrownBy(() -> upgrade.upgrade(original, target)).isInstanceOf(IllegalStateException.class);
        assertThat(store.get()).isEqualTo(original);
        assertThat(repository.findById(1L).orElseThrow().revision).isZero();
    }

    @Test void revisionConflictRollsBackAllArticleReplacements() throws Exception {
        store.save(original, null);
        var spied = spy(backups);
        doAnswer(invocation -> {
            Object file = invocation.callRealMethod();
            // A second connection commits an edit after the snapshot was durably written.
            var concurrent = new org.springframework.transaction.support.TransactionTemplate(transactions);
            concurrent.setPropagationBehavior(org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            concurrent.executeWithoutResult(status -> jdbc.update("update content_document set revision=revision+1 where id=1"));
            return file;
        }).when(spied).write(any());
        upgrade = new CatalogUpgrade(repository, mapper, transactions, spied);
        assertThatThrownBy(() -> upgrade.upgrade(original, target)).isInstanceOf(RuntimeException.class);
        assertThat(store.get()).isEqualTo(original);
        assertThat(repository.findById(1L).orElseThrow().revision).isEqualTo(1);
        try (var files = Files.list(directory)) {
            String preparedBackup = files.findFirst().orElseThrow().getFileName().toString();
            assertThatThrownBy(() -> upgrade.rollback(preparedBackup)).isInstanceOf(IllegalStateException.class);
        }
    }

    @Test void rollbackRestoresExactOriginalAndRefusesSubsequentEdits() throws Exception {
        store.save(original, null);
        jdbc.update("update content_document set payload=? where id=1", mapper.writerWithDefaultPrettyPrinter().writeValueAsString(original));
        String before = repository.findById(1L).orElseThrow().payload;
        var applied = upgrade.upgrade(original, target);
        upgrade.rollback(applied.backup());
        assertThat(repository.findById(1L).orElseThrow().payload).isEqualTo(before);
        assertThat(repository.findById(1L).orElseThrow().revision).isEqualTo(2);
        assertThatThrownBy(() -> upgrade.rollback(applied.backup())).isInstanceOf(IllegalStateException.class);
        var appliedAgain = upgrade.upgrade(original, target);
        store.save(catalog("editor-v3", target.articles(), target.rules()), null);
        assertThatThrownBy(() -> upgrade.rollback(appliedAgain.backup())).isInstanceOf(IllegalStateException.class);
        assertThat(store.get().version()).isEqualTo("editor-v3");
    }

    @Test void rollbackChecksPayloadEvenIfVersionAndRevisionWereReused() throws Exception {
        store.save(original, null);
        var applied = upgrade.upgrade(original, target);
        var edited = catalog(target.version(), List.of(withIntro(target.articles().get(0), "later edit")), List.of());
        jdbc.update("update content_document set payload=? where id=1", mapper.writeValueAsString(edited));
        assertThatThrownBy(() -> upgrade.rollback(applied.backup())).isInstanceOf(IllegalStateException.class);
        assertThat(store.get()).isEqualTo(edited);
    }

    @Test void rollbackRejectsNewRevisionEvenWhenPayloadIsUnchanged() {
        store.save(original, null);
        var applied = upgrade.upgrade(original, target);
        jdbc.update("update content_document set revision=revision+1 where id=1");
        assertThatThrownBy(() -> upgrade.rollback(applied.backup())).isInstanceOf(IllegalStateException.class);
        assertThat(store.get()).isEqualTo(target);
    }

    @Test void replacingArticlesAlwaysChangesVersionEvenIfTargetVersionWasAlreadyUsed() {
        store.save(catalog(target.version(), original.articles(), original.rules()), null);
        upgrade.upgrade(original, target);
        assertThat(store.get().version()).isEqualTo(target.version() + "-upgrade-r1");
        assertThat(store.get().articles()).isEqualTo(target.articles());
    }

    @Test void neverSeedsMissingDatabaseFromMaintenanceCommand() {
        assertThatThrownBy(() -> upgrade.upgrade(original, target)).isInstanceOf(IllegalStateException.class);
        assertThat(repository.count()).isZero();
    }

    @Test void supplementPreservesExistingContentAndCanBeRepeatedAndRolledBack() throws Exception {
        var current = new Model.Catalog("custom", -5, 35, 12, original.articles(), original.rules());
        store.save(current, null);
        var result = upgrade.addFaceGear();
        assertThat(result.updatedIds()).contains("sunglasses", "face-covering", "face-sun-glasses", "face-sun-covering");
        assertThat(store.get().articles()).containsAll(current.articles());
        assertThat(store.get().rules()).containsAll(current.rules());
        assertThat(store.get().minTemp()).isEqualTo(-5);
        assertThat(store.get().maxTemp()).isEqualTo(35);
        assertThat(store.get().coolBelow()).isEqualTo(12);
        long revision = repository.findById(1L).orElseThrow().revision;
        assertThat(upgrade.addFaceGear().backup()).isNull();
        assertThat(repository.findById(1L).orElseThrow().revision).isEqualTo(revision);
        upgrade.rollback(result.backup());
        assertThat(store.get()).isEqualTo(current);
    }

    @Test void supplementRejectsArticleAndRuleConflictsWithoutPartialChanges() {
        var addition = new Model.Article("sunglasses", "Custom", "face", "system", "intro", "usage", "types", "selection", "pairing", "mistakes", "https://example.org", "2026-01-01", true);
        var articles = new ArrayList<>(original.articles()); articles.add(addition);
        var current = catalog("custom", articles, original.rules()); store.save(current, null);
        assertThatThrownBy(() -> upgrade.addFaceGear()).hasMessageContaining("sunglasses");
        assertThat(store.get()).isEqualTo(current);
        repository.deleteAll();
        var rules = new ArrayList<>(original.rules());
        rules.add(new Model.Rule("face-sun-glasses", "always", "yes", "base", "行进时穿", "基础建议", "custom", true));
        current = catalog("custom", original.articles(), rules); store.save(current, null);
        assertThatThrownBy(() -> upgrade.addFaceGear()).hasMessageContaining("face-sun-glasses");
        assertThat(store.get()).isEqualTo(current);
        assertThat(repository.findById(1L).orElseThrow().revision).isZero();
    }

    @Test void supplementBackupFailureAndMissingDatabaseNeverWrite() throws Exception {
        assertThatThrownBy(() -> upgrade.addFaceGear()).isInstanceOf(IllegalStateException.class);
        assertThat(repository.count()).isZero();
        store.save(original, null);
        Path file = Files.writeString(directory.resolve("blocked"), "occupied");
        upgrade = new CatalogUpgrade(repository, mapper, transactions, new CatalogBackups(mapper, file));
        assertThatThrownBy(() -> upgrade.addFaceGear()).isInstanceOf(IllegalStateException.class);
        assertThat(store.get()).isEqualTo(original);
        assertThat(repository.findById(1L).orElseThrow().revision).isZero();
    }

    private Model.Catalog catalog(String version, List<Model.Article> articles, List<Model.Rule> rules) {
        return new Model.Catalog(version, original.minTemp(), original.maxTemp(), original.coolBelow(), articles, rules);
    }

    private Model.Article withIntro(Model.Article a, String intro) {
        return new Model.Article(a.id(), a.name(), a.body(), a.system(), intro, a.usage(), a.types(), a.selection(), a.pairing(), a.mistakes(), a.source(), a.updated(), a.published());
    }
}
