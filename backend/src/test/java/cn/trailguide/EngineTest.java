package cn.trailguide;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
class EngineTest {
 final Model.Catalog catalog = Seed.load();
 Model.Trip trip(String stay, boolean cook, double low, String rain) {return new Model.Trip(2,stay,low,22.0,"mountain","rock","light",rain,"strong","normal","normal",cook);}
 @Test void campingAddsSleepButCookingIsConditional(){
  var camp=Engine.recommend(catalog,trip("camp",false,10,"none"));
  assertThat(camp.items()).extracting(Model.Item::id).contains("tent","pad","sleeping-bag").doesNotContain("stove");
  assertThat(Engine.recommend(catalog,trip("camp",true,10,"none")).items()).extracting(Model.Item::id).contains("stove");
  assertThat(Engine.recommend(catalog,trip("lodge",false,10,"none")).items()).extracting(Model.Item::id).doesNotContain("tent","pad","stove");
 }
 @Test void unsupportedHasNoPartialKit(){assertThat(Engine.recommend(catalog,trip("camp",false,-1,"none")).items()).isEmpty();}
 @Test void rainChangesReasonsAndItems(){var dry=Engine.recommend(catalog,trip("lodge",false,15,"none"));var wet=Engine.recommend(catalog,trip("lodge",false,15,"light"));assertThat(wet).isNotEqualTo(dry);assertThat(wet.items()).extracting(Model.Item::id).doesNotHaveDuplicates();}
 @Test void invalidTemperatureRejected(){assertThatThrownBy(()->Engine.recommend(catalog,trip("camp",false,25,"none"))).isInstanceOf(IllegalArgumentException.class);}
 @Test void configurableTemperatureBoundary(){
 var adjusted=new Model.Catalog(catalog.version(),0,30,8,catalog.articles(),catalog.rules());
 assertThat(Engine.recommend(adjusted,trip("lodge",false,10,"none")).items()).extracting(Model.Item::id).doesNotContain("fleece");
 assertThat(Engine.recommend(adjusted,trip("lodge",false,7.9,"none")).items()).extracting(Model.Item::id).contains("fleece");
 assertThat(Engine.recommend(adjusted,trip("lodge",false,8,"none")).items()).extracting(Model.Item::id).doesNotContain("fleece");
 }
 @Test void rangeBoundariesAndSevereWeather(){
 assertThat(Engine.recommend(catalog,trip("camp",false,0,"none")).status()).isEqualTo("supported");
 assertThat(Engine.recommend(catalog,trip("camp",false,0,"heavy")).items()).isEmpty();
 }
 @Test void deterministic(){assertThat(Engine.recommend(catalog,trip("camp",false,10,"none"))).isEqualTo(Engine.recommend(catalog,trip("camp",false,10,"none")));}
 @Test void faceGearOnlyAddedForStrongSunWithUniqueIds(){
 var strong=Engine.recommend(catalog,trip("lodge",false,10,"none"));
 assertThat(strong.items()).extracting(Model.Item::id).contains("sunglasses","face-covering").doesNotHaveDuplicates();
 assertThat(strong.items().stream().filter(i->i.body().equals("face")).toList()).hasSize(2).allSatisfy(i->assertThat(i.groups()).containsExactly("行进时穿"));
 assertThat(strong.items().stream().filter(i->i.id().equals("sunglasses")).findFirst().orElseThrow().priority()).isEqualTo("条件携带");
 assertThat(strong.items().stream().filter(i->i.id().equals("face-covering")).findFirst().orElseThrow().priority()).isEqualTo("可选");
 var normal=new Model.Trip(2,"lodge",10.0,22.0,"mountain","rock","light","none","normal","normal","normal",false);
 assertThat(Engine.recommend(catalog,normal).items()).extracting(Model.Item::id).doesNotContain("sunglasses","face-covering");
 }
}
