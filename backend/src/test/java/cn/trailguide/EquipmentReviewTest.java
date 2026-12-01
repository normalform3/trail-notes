package cn.trailguide;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.PlatformTransactionManager;
import static org.assertj.core.api.Assertions.*;
@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:equipment-review-test")
class EquipmentReviewTest {
 @Autowired ContentRepository repository;
 @Autowired CatalogStore store;
 @Autowired ObjectMapper mapper;
 @Autowired PlatformTransactionManager transactions;
 @TempDir Path directory;
 CatalogUpgrade upgrade;
 Model.Catalog baseline;
 @BeforeEach void setup(){repository.deleteAll();baseline=Seed.load("/catalog-equipment-baseline.json");upgrade=new CatalogUpgrade(repository,mapper,transactions,new CatalogBackups(mapper,directory));}
 @Test void updatesAllContentAndRulesPreservingRangeAndUnrelatedRulesAndSupportsRepeatRollback() throws Exception {
  var extra=new Model.Rule("custom-rule","always","yes","base","行进时穿","可选","custom",true);
  var rules=new ArrayList<>(baseline.rules());rules.add(extra);
  var before=new Model.Catalog("custom-range",-5,35,12,baseline.articles(),rules);store.save(before,null);
  var result=upgrade.reviewEquipment();var saved=store.get();
  assertThat(saved.articles()).hasSize(33);assertThat(saved.rules()).contains(extra);assertThat(saved.minTemp()).isEqualTo(-5);assertThat(saved.maxTemp()).isEqualTo(35);assertThat(saved.coolBelow()).isEqualTo(12);
  assertThat(saved.articles()).containsAll(Seed.load("/catalog-equipment-review.json").articles());assertThat(saved.rules()).containsAll(Seed.load("/catalog-equipment-review.json").rules());
  long revision=repository.findById(1L).orElseThrow().revision;
  assertThat(upgrade.reviewEquipment().backup()).isNull();assertThat(repository.findById(1L).orElseThrow().revision).isEqualTo(revision);
  try(var files=Files.list(directory)){assertThat(files.count()).isEqualTo(1);}
  upgrade.rollback(result.backup());assertThat(store.get()).isEqualTo(before);
  assertThatThrownBy(()->upgrade.rollback(result.backup())).isInstanceOf(IllegalStateException.class);
 }
 @Test void conflictingExistingArticleOrRuleRejectsWholeUpdateWithoutBackup() throws Exception {
  var a=baseline.articles().get(0);var articles=new ArrayList<>(baseline.articles());articles.set(0,new Model.Article(a.id(),"custom",a.body(),a.system(),a.intro(),a.usage(),a.types(),a.selection(),a.pairing(),a.mistakes(),a.source(),a.updated(),true));
  var before=new Model.Catalog("custom",0,30,10,articles,baseline.rules());store.save(before,null);
  assertThatThrownBy(()->upgrade.reviewEquipment()).hasMessageContaining(a.id());assertThat(store.get()).isEqualTo(before);
  repository.deleteAll();var rules=new ArrayList<>(baseline.rules());var r=rules.get(0);rules.set(0,new Model.Rule(r.id(),r.field(),r.value(),r.gear(),r.group(),r.priority(),"custom",true));
  before=new Model.Catalog("custom",0,30,10,baseline.articles(),rules);store.save(before,null);
  assertThatThrownBy(()->upgrade.reviewEquipment()).hasMessageContaining(r.id());assertThat(store.get()).isEqualTo(before);
  try(var files=Files.list(directory)){assertThat(files.count()).isZero();}
 }
 @Test void missingDatabaseAndBackupFailureNeverWrite() throws Exception {
  assertThatThrownBy(()->upgrade.reviewEquipment()).isInstanceOf(IllegalStateException.class);assertThat(repository.count()).isZero();
  store.save(baseline,null);var blocked=Files.writeString(directory.resolve("blocked"),"file");upgrade=new CatalogUpgrade(repository,mapper,transactions,new CatalogBackups(mapper,blocked));
  assertThatThrownBy(()->upgrade.reviewEquipment()).isInstanceOf(IllegalStateException.class);assertThat(store.get()).isEqualTo(baseline);
 }
 @Test void recommendationCoversNewGearAndDeduplicatesReasonsAndKeepsUnsupportedBoundary(){
  var c=Seed.load();Engine.validate(c);
  var warm=Engine.recommend(c,trip(18,25,"none","none","normal","country",false));
  assertThat(warm.items()).extracting(Model.Item::id).contains("sunscreen","repair-kit","whistle","insect-repellent").doesNotContain("insulated-jacket","warm-hat","rain-pants","trekking-poles","fire-starter");
  var rainy=Engine.recommend(c,trip(5,15,"camp","light","strong","mountain",true));
  assertThat(rainy.items()).extracting(Model.Item::id).contains("insulated-jacket","warm-hat","rain-pants","trekking-poles","fire-starter","sunglasses").doesNotHaveDuplicates();
  assertThat(rainy.items().stream().filter(i->i.id().equals("insulated-jacket")).findFirst().orElseThrow().reasons()).hasSize(2);
  assertThat(Engine.recommend(c,new Model.Trip(1,"none",5.,15.,"mountain","earth","strong","none","normal","normal","normal",false)).items()).isEmpty();
 }
 @Test void addedIdConflictAndDeletedBaselineEntryRejectWithoutRecreatingContent() {
  var target=Seed.load("/catalog-equipment-review.json");var added=target.articles().stream().filter(a->a.id().equals("rain-pants")).findFirst().orElseThrow();
  var articles=new ArrayList<>(baseline.articles());articles.add(new Model.Article(added.id(),"custom rain pants",added.body(),added.system(),added.intro(),added.usage(),added.types(),added.selection(),added.pairing(),added.mistakes(),added.source(),added.updated(),true));
  var before=new Model.Catalog("custom",0,30,10,articles,baseline.rules());store.save(before,null);
  assertThatThrownBy(()->upgrade.reviewEquipment()).hasMessageContaining("rain-pants");assertThat(store.get()).isEqualTo(before);
  repository.deleteAll();articles=new ArrayList<>(baseline.articles());articles.removeIf(a->a.id().equals("base"));
  var rules=baseline.rules().stream().filter(r->!r.gear().equals("base")).toList();before=new Model.Catalog("deleted",0,30,10,articles,rules);store.save(before,null);
  assertThatThrownBy(()->upgrade.reviewEquipment()).hasMessageContaining("base");assertThat(store.get()).isEqualTo(before);
 }
 @Test void rollbackRefusesLaterEdits() {
  store.save(baseline,null);var report=upgrade.reviewEquipment();var after=store.get();
  var edited=new Model.Catalog("later-edit",after.minTemp(),after.maxTemp(),after.coolBelow(),after.articles(),after.rules());store.save(edited,null);
  assertThatThrownBy(()->upgrade.rollback(report.backup())).isInstanceOf(IllegalStateException.class);assertThat(store.get()).isEqualTo(edited);
 }
 private Model.Trip trip(double low,double high,String stay,String rain,String sun,String scene,boolean cook){return new Model.Trip(stay.equals("none")?1:2,stay,low,high,scene,"earth","light",rain,sun,"normal","normal",cook);}
}
