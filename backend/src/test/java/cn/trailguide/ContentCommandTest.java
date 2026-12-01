package cn.trailguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import static org.assertj.core.api.Assertions.*;

@ExtendWith(OutputCaptureExtension.class)
class ContentCommandTest {
    @TempDir Path directory;

    @Test void mainRunsMaintenanceOnJpaCreatedFileDatabaseAndClosesWithoutWebSecurity(CapturedOutput output) throws Exception {
        String url = initializedDatabase(true);
        Application.main(new String[] {
            "--trail.content-command=upgrade", "--spring.datasource.url=" + url,
            "--trail.content-backup-dir=" + directory, "--spring.main.banner-mode=off"
        });
        assertThat(output.getOut()).contains("content-command=upgrade updated=", "Shutdown completed");
        assertThat(output.getOut()).doesNotContain("Tomcat started");
        try (var connection = DriverManager.getConnection(url, "sa", "");
             var result = connection.createStatement().executeQuery("select payload from content_document where id=1")) {
            result.next();
            var saved = new ObjectMapper().readValue(result.getString(1), Model.Catalog.class);
            // The existing upgrade replaces original entries only; new categories use add-face-gear.
            var originalIds = Seed.load("/catalog-original.json").articles().stream().map(Model.Article::id).toList();
            assertThat(saved.articles()).isEqualTo(Seed.load("/catalog-subtypes-baseline.json").articles().stream().filter(a -> originalIds.contains(a.id())).toList());
            assertThat(saved.rules()).isEqualTo(Seed.load("/catalog-original.json").rules());
        }
    }

    @Test void faceSupplementCommandClosesAndIsIdempotent(CapturedOutput output) throws Exception {
        String url = initializedDatabase();
        String[] args = {"--trail.content-command=add-face-gear", "--spring.datasource.url=" + url,
            "--trail.content-backup-dir=" + directory, "--spring.main.banner-mode=off"};
        Application.main(args);
        assertThat(output.getOut()).contains("content-command=add-face-gear updated=4");
        Application.main(args);
        assertThat(output.getOut()).contains("content-command=add-face-gear updated=0 skipped=4 backup=none");
        assertThat(output.getOut()).doesNotContain("Tomcat started");
        try (var connection = DriverManager.getConnection(url, "sa", "");
             var result = connection.createStatement().executeQuery("select payload, revision from content_document where id=1")) {
            result.next();
            var saved = new ObjectMapper().readValue(result.getString(1), Model.Catalog.class);
            assertThat(saved.articles()).extracting(Model.Article::id).contains("sunglasses", "face-covering");
            assertThat(saved.rules()).extracting(Model.Rule::id).contains("face-sun-glasses", "face-sun-covering");
            assertThat(result.getLong(2)).isEqualTo(1);
        }
    }

    @Test void failedRollbackPropagatesFailureAndLeavesDatabaseUnchanged() throws Exception {
        String url = initializedDatabase();
        assertThatThrownBy(() -> Application.main(new String[] {
            "--trail.content-command=rollback", "--spring.datasource.url=" + url,
            "--trail.content-backup-dir=" + directory, "--trail.content-backup=../outside.json",
            "--spring.main.banner-mode=off"
        })).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("不接受路径");
        try (var connection = DriverManager.getConnection(url, "sa", "");
             var result = connection.createStatement().executeQuery("select revision from content_document where id=1")) {
            result.next();
            assertThat(result.getLong(1)).isZero();
        }
    }

    @Test void maintenanceNeverCreatesMissingTables() throws Exception {
        String url = "jdbc:h2:file:" + directory.resolve("empty");
        assertThatThrownBy(() -> Application.main(new String[] {
            "--trail.content-command=upgrade", "--spring.datasource.url=" + url,
            "--trail.content-backup-dir=" + directory, "--spring.main.banner-mode=off"
        })).isInstanceOf(RuntimeException.class);
        try (var connection = DriverManager.getConnection(url, "sa", "");
             var tables = connection.getMetaData().getTables(null, null, "CONTENT_DOCUMENT", null)) {
            assertThat(tables.next()).isFalse();
        }
    }

    private String initializedDatabase() throws Exception {
        return initializedDatabase(false);
    }

    private String initializedDatabase(boolean file) throws Exception {
        String url = file ? "jdbc:h2:file:" + directory.resolve("existing")
            : "jdbc:h2:mem:command-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1";
        // Use the ordinary JPA mapping and update mode, matching a normally started app.
        // In H2, the existing LONGTEXT declaration produces VARCHAR metadata, not CLOB.
        try (var context = new SpringApplicationBuilder(Application.class).web(WebApplicationType.NONE).run(
                "--spring.datasource.url=" + url, "--spring.jpa.hibernate.ddl-auto=update", "--spring.main.banner-mode=off")) {
            context.getBean(CatalogStore.class).save(Seed.load("/catalog-original.json"), null);
        }
        return url;
    }
}
