package cn.trailguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.ArrayList;
import java.util.UUID;
import org.springframework.beans.factory.annotation.*;
import org.springframework.stereotype.Component;

@Component
class CatalogBackups {
    record Snapshot(int format, String operation, long beforeRevision, String beforeVersion, String beforePayload,
                    long afterRevision, String afterVersion, String afterPayload) {}
    private final ObjectMapper mapper;
    private final Path directory;

    @Autowired
    CatalogBackups(ObjectMapper mapper, @Value("${trail.content-backup-dir:.data/backups}") String directory) {
        this(mapper, Path.of(directory));
    }

    CatalogBackups(ObjectMapper mapper, Path directory) {
        this.mapper = mapper;
        this.directory = directory.toAbsolutePath().normalize();
    }

    String write(Snapshot backup) {
        Path temporary = null;
        try {
            var createdParents = new ArrayList<Path>();
            for (Path missing = directory; missing != null && !Files.exists(missing); missing = missing.getParent()) {
                if (missing.getParent() != null) createdParents.add(missing.getParent());
            }
            Files.createDirectories(directory);
            boolean posix = Files.getFileStore(directory).supportsFileAttributeView("posix");
            if (posix) Files.setPosixFilePermissions(directory, PosixFilePermissions.fromString("rwx------"));
            temporary = posix
                ? Files.createTempFile(directory, ".pending-", ".tmp", PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")))
                : Files.createTempFile(directory, ".pending-", ".tmp");
            byte[] bytes = mapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(backup);
            try (var channel = FileChannel.open(temporary, StandardOpenOption.WRITE)) {
                var buffer = ByteBuffer.wrap(bytes);
                while (buffer.hasRemaining()) channel.write(buffer);
                channel.force(true);
            }
            String filename = "content-" + backup.operation() + "-" + UUID.randomUUID() + ".json";
            Files.move(temporary, directory.resolve(filename), StandardCopyOption.ATOMIC_MOVE);
            // Fail closed when durable atomic backup storage is unavailable.
            forceDirectory(directory);
            for (var parent : createdParents) forceDirectory(parent);
            return filename;
        } catch (IOException e) {
            throw new IllegalStateException("备份写入或持久化失败；数据库未更改", e);
        } finally {
            if (temporary != null) {
                try { Files.deleteIfExists(temporary); }
                catch (IOException ignored) { /* An orphaned .pending file is never accepted for rollback. */ }
            }
        }
    }

    private void forceDirectory(Path path) throws IOException {
        try (var channel = FileChannel.open(path, StandardOpenOption.READ)) { channel.force(true); }
    }

    Snapshot read(String filename) {
        if (filename == null || !filename.matches("content-(upgrade|supplement|rollback)-[a-f0-9-]{36}\\.json")) {
            throw new IllegalArgumentException("请提供备份目录中的完整备份文件名，不接受路径");
        }
        try {
            var backup = mapper.readValue(Files.readAllBytes(directory.resolve(filename)), Snapshot.class);
            if (backup.format() != 1 || !("upgrade".equals(backup.operation()) || "rollback".equals(backup.operation()) || "supplement".equals(backup.operation()))
                || backup.beforePayload() == null || backup.afterPayload() == null) {
                throw new IllegalStateException("备份格式无效");
            }
            return backup;
        } catch (IOException e) {
            throw new IllegalStateException("备份无法读取；数据库未更改", e);
        }
    }
}
