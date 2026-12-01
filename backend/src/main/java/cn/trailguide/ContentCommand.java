package cn.trailguide;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("content-command")
class ContentCommand implements ApplicationRunner {
    private final CatalogUpgrade upgrade;
    private final String command;
    private final String backup;

    ContentCommand(CatalogUpgrade upgrade, @Value("${trail.content-command:}") String command,
                   @Value("${trail.content-backup:}") String backup) {
        this.upgrade = upgrade;
        this.command = command;
        this.backup = backup;
    }

    @Override public void run(ApplicationArguments args) {
        var report = switch (command) {
            case "upgrade" -> upgrade.upgrade(Seed.load("/catalog-original.json"), Seed.load("/catalog-subtypes-baseline.json"));
            case "review-equipment" -> upgrade.reviewEquipment();
            case "review-subtypes" -> upgrade.reviewSubtypes();
            case "add-face-gear" -> upgrade.addFaceGear();
            case "rollback" -> upgrade.rollback(backup);
            default -> throw new IllegalArgumentException("trail.content-command 仅支持 upgrade、add-face-gear、review-equipment、review-subtypes 或 rollback");
        };
        System.out.printf("content-command=%s updated=%d skipped=%d backup=%s%n",
            command, report.updated(), report.skipped(), report.backup() == null ? "none" : report.backup());
        System.out.printf("updatedIds=%s%nskippedIds=%s%nmissingIds=%s%n",
            report.updatedIds(), report.skippedIds(), report.missingIds());
    }
}
