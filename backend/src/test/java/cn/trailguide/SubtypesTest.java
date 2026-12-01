package cn.trailguide;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class SubtypesTest {
 final ObjectMapper mapper=new ObjectMapper();
 @Test void seedHasShopReadySubtypesAndComplementarySupplyComponents() {
  var articles=mapper.valueToTree(Seed.load()).path("articles");
  assertThat(articles).hasSize(33);
  var pants=java.util.stream.StreamSupport.stream(articles.spliterator(),false).filter(a->a.path("id").asText().equals("pants")).findFirst().orElseThrow();
  assertThat(pants.path("subtypes").toString()).contains("软壳裤","速干长裤");
  var water=java.util.stream.StreamSupport.stream(articles.spliterator(),false).filter(a->a.path("id").asText().equals("water")).findFirst().orElseThrow();
  assertThat(water.path("components").size()).isGreaterThan(1);
 }

 @Test void rejectsDuplicateSubtypeIdsAndInvalidReferences() throws Exception {
  var tree=mapper.valueToTree(Seed.load());
  var article=(com.fasterxml.jackson.databind.node.ObjectNode)tree.path("articles").get(0);
  var variants=(com.fasterxml.jackson.databind.node.ArrayNode)article.path("subtypes");
  variants.add(variants.get(0).deepCopy());
  var duplicate=mapper.treeToValue(tree,Model.Catalog.class);
  assertThatThrownBy(()->Engine.validate(duplicate)).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("细类");
  variants.remove(variants.size()-1);
  article.putArray("compareWith").add("missing");
  var missing=mapper.treeToValue(tree,Model.Catalog.class);
  assertThatThrownBy(()->Engine.validate(missing)).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("引用");
 }
 @Test void publicViewExcludesDraftSubtypesAndDraftReferences() throws Exception {
  var tree=mapper.valueToTree(Seed.load());
  var article=(com.fasterxml.jackson.databind.node.ObjectNode)tree.path("articles").get(0);
  ((com.fasterxml.jackson.databind.node.ObjectNode)article.path("subtypes").get(0)).put("published",false);
  article.putArray("compareWith").add("hidden");
  var a=mapper.treeToValue(article,Model.Article.class);
  var visible=a.publicView(java.util.Set.of(a.id()));
  assertThat(visible.subtypes()).hasSize(a.subtypes().size()-1).allMatch(Model.Subtype::published);
  assertThat(visible.compareWith()).isEmpty();
 }
 @Test void loadsLegacyArticlesWithoutNewFields() {
  var legacy=Seed.load("/catalog-equipment-review.json");
  Engine.validate(legacy);
  assertThat(legacy.articles()).allSatisfy(a->{assertThat(a.subtypes()).isEmpty();assertThat(a.components()).isEmpty();});
 }

 @Test void primaryTypesStillExplainOptionalComplementaryLayers() {
  var c=Seed.load();
  for(var id:java.util.List.of("drybag","pad","gloves")){
   var a=c.articles().stream().filter(article->article.id().equals(id)).findFirst().orElseThrow();
   assertThat(a.components()).as(id+" complement guidance").isNotEmpty();
  }
 }
}
