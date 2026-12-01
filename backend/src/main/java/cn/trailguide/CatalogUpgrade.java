package cn.trailguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class CatalogUpgrade {
    record Report(List<String> updatedIds, List<String> skippedIds, List<String> missingIds, String backup) {
        int updated() { return updatedIds.size(); }
        int skipped() { return skippedIds.size(); }
    }
    private final ContentRepository repository;
    private final ObjectMapper mapper;
    private final TransactionTemplate transaction;
    private final CatalogBackups backups;

    CatalogUpgrade(ContentRepository repository, ObjectMapper mapper, PlatformTransactionManager transactions, CatalogBackups backups) {
        this.repository = repository;
        this.mapper = mapper;
        this.transaction = new TransactionTemplate(transactions);
        this.backups = backups;
    }

    Report upgrade(Model.Catalog original, Model.Catalog target) {
        Engine.validate(original);
        Engine.validate(target);
        return transaction.execute(status -> {
            var row = existing();
            var current = read(row.payload);
            Engine.validate(current);
            var oldArticles = byId(original.articles());
            var newArticles = byId(target.articles());
            var articles = new ArrayList<Model.Article>();
            var updatedIds = new ArrayList<String>();
            var skippedIds = new ArrayList<String>();
            for (var article : current.articles()) {
                var replacement = newArticles.get(article.id());
                if (article.equals(oldArticles.get(article.id())) && replacement != null && !replacement.equals(article)) {
                    articles.add(replacement);
                    updatedIds.add(article.id());
                } else {
                    articles.add(article);
                    skippedIds.add(article.id());
                }
            }
            var currentIds = byId(current.articles()).keySet();
            var missingIds = original.articles().stream().map(Model.Article::id).filter(id -> !currentIds.contains(id)).toList();
            if (updatedIds.isEmpty()) return new Report(List.of(), List.copyOf(skippedIds), missingIds, null);
            String version = target.version().equals(current.version())
                ? target.version() + "-upgrade-r" + Math.addExact(row.revision, 1) : target.version();
            var next = new Model.Catalog(version, current.minTemp(), current.maxTemp(), current.coolBelow(), articles, current.rules());
            Engine.validate(next);
            String payload = write(next);
            // Both states are durable before the DB write. A crash after commit still leaves
            // enough information to verify and undo the transaction without a second file write.
            String backup = backups.write(snapshot("upgrade", row, current.version(), payload, version));
            row.payload = payload;
            repository.saveAndFlush(row); // @Version rejects the whole transaction on concurrent edits.
            return new Report(List.copyOf(updatedIds), List.copyOf(skippedIds), missingIds, backup);
        });
    }

    Report addFaceGear() {
        var additions = Seed.load("/catalog-face.json");
        Engine.validate(additions);
        return transaction.execute(status -> {
            var row = existing();
            var current = read(row.payload);
            Engine.validate(current);
            var articles = new ArrayList<>(current.articles());
            var rules = new ArrayList<>(current.rules());
            var updated = new ArrayList<String>();
            var skipped = new ArrayList<String>();
            for (var addition : additions.articles()) {
                var existing = articles.stream().filter(a -> a.id().equals(addition.id())).findFirst();
                if (existing.isPresent()) {
                    if (!existing.get().equals(addition)) throw new IllegalStateException("内容增补冲突：" + addition.id() + "；数据库未更改");
                    skipped.add(addition.id());
                } else { articles.add(addition); updated.add(addition.id()); }
            }
            for (var addition : additions.rules()) {
                var existing = rules.stream().filter(r -> r.id().equals(addition.id())).findFirst();
                if (existing.isPresent()) {
                    if (!existing.get().equals(addition)) throw new IllegalStateException("规则增补冲突：" + addition.id() + "；数据库未更改");
                    skipped.add(addition.id());
                } else { rules.add(addition); updated.add(addition.id()); }
            }
            if (updated.isEmpty()) return new Report(List.of(), List.copyOf(skipped), List.of(), null);
            String version = current.version() + "-face-r" + Math.addExact(row.revision, 1);
            var next = new Model.Catalog(version, current.minTemp(), current.maxTemp(), current.coolBelow(), articles, rules);
            Engine.validate(next);
            String payload = write(next);
            String backup = backups.write(snapshot("supplement", row, current.version(), payload, version));
            row.payload = payload;
            repository.saveAndFlush(row);
            return new Report(List.copyOf(updated), List.copyOf(skipped), List.of(), backup);
        });
    }

    // This release has a frozen before/after pair; later seed edits cannot change its migration.
    Report reviewEquipment() {
        return review("/catalog-equipment-baseline.json", "/catalog-equipment-review.json", "equipment");
    }

    Report reviewSubtypes() {
        return review("/catalog-subtypes-baseline.json", "/catalog-subtypes-review.json", "subtypes");
    }

    private Report review(String baselineResource, String targetResource, String suffix) {
        var baseline = Seed.load(baselineResource);
        var target = Seed.load(targetResource);
        Engine.validate(baseline);
        Engine.validate(target);
        return transaction.execute(status -> {
            var row = existing();
            var current = read(row.payload);
            Engine.validate(current);
            var articles = new ArrayList<>(current.articles());
            var rules = new ArrayList<>(current.rules());
            var updated = new ArrayList<String>();
            var skipped = new ArrayList<String>();
            var conflicts = new ArrayList<String>();
            var oldArticles = byId(baseline.articles());
            var oldRules = new HashMap<String, Model.Rule>();
            baseline.rules().forEach(rule -> oldRules.put(rule.id(), rule));
            for (var addition : target.articles()) {
                var found = articles.stream().filter(a -> a.id().equals(addition.id())).findFirst().orElse(null);
                if (addition.equals(found)) { skipped.add(addition.id()); continue; }
                if (!Objects.equals(found, oldArticles.get(addition.id()))) { conflicts.add("百科:" + addition.id()); continue; }
                if (found != null) articles.remove(found);
                articles.add(addition);
                updated.add(addition.id());
            }
            for (var addition : target.rules()) {
                var found = rules.stream().filter(r -> r.id().equals(addition.id())).findFirst().orElse(null);
                if (addition.equals(found)) { skipped.add(addition.id()); continue; }
                if (!Objects.equals(found, oldRules.get(addition.id()))) { conflicts.add("规则:" + addition.id()); continue; }
                if (found != null) rules.remove(found);
                rules.add(addition);
                updated.add(addition.id());
            }
            if (!conflicts.isEmpty()) throw new IllegalStateException("装备内容更新冲突：" + String.join("、", conflicts) + "；数据库未更改");
            if (updated.isEmpty()) return new Report(List.of(), List.copyOf(skipped), List.of(), null);
            String version = current.version() + "-" + suffix + "-r" + Math.addExact(row.revision, 1);
            var next = new Model.Catalog(version, current.minTemp(), current.maxTemp(), current.coolBelow(), articles, rules);
            Engine.validate(next);
            String payload = write(next);
            String backup = backups.write(snapshot("upgrade", row, current.version(), payload, version));
            row.payload = payload;
            repository.saveAndFlush(row);
            return new Report(List.copyOf(updated), List.copyOf(skipped), List.of(), backup);
        });
    }

    Report rollback(String filename) {
        var backup = backups.read(filename);
        var before = read(backup.beforePayload());
        var after = read(backup.afterPayload());
        Engine.validate(before);
        Engine.validate(after);
        if (!Objects.equals(before.version(), backup.beforeVersion()) || !Objects.equals(after.version(), backup.afterVersion())
            || backup.beforeRevision() < 0 || backup.afterRevision() != Math.addExact(backup.beforeRevision(), 1)) {
            throw new IllegalStateException("备份元数据无效，未回退");
        }
        return transaction.execute(status -> {
            var row = existing();
            var current = read(row.payload);
            if (row.revision != backup.afterRevision() || !current.version().equals(backup.afterVersion())
                || !row.payload.equals(backup.afterPayload())) {
                throw new IllegalStateException("当前内容与备份的升级后状态不一致，可能尚未升级或已有后续编辑；未回退");
            }
            String safetyBackup = backups.write(snapshot("rollback", row, current.version(), backup.beforePayload(), backup.beforeVersion()));
            row.payload = backup.beforePayload();
            repository.saveAndFlush(row);
            return new Report(before.articles().stream().map(Model.Article::id).toList(), List.of(), List.of(), safetyBackup);
        });
    }

    private CatalogBackups.Snapshot snapshot(String operation, ContentDocument row, String version, String payload, String nextVersion) {
        if (row.revision == null || row.revision < 0) throw new IllegalStateException("内容 revision 无效");
        return new CatalogBackups.Snapshot(1, operation, row.revision, version, row.payload,
            Math.addExact(row.revision, 1), nextVersion, payload);
    }

    private ContentDocument existing() {
        return repository.findById(1L).orElseThrow(() -> new IllegalStateException("内容库尚未初始化；请先正常启动并读取目录，未执行升级"));
    }

    private Map<String, Model.Article> byId(List<Model.Article> articles) {
        var result = new HashMap<String, Model.Article>();
        articles.forEach(article -> result.put(article.id(), article));
        return result;
    }

    private Model.Catalog read(String payload) {
        try { return mapper.readValue(payload, Model.Catalog.class); }
        catch (Exception e) { throw new IllegalStateException("内容 JSON 无效，未更改数据库", e); }
    }

    private String write(Model.Catalog catalog) {
        try { return mapper.writeValueAsString(catalog); }
        catch (Exception e) { throw new IllegalStateException("内容无法序列化，未更改数据库", e); }
    }
}
