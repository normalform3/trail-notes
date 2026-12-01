package cn.trailguide;
import java.util.*;
public class Model {
 public record Subtype(String id,String name,List<String> aliases,String suitable,String advantages,String limitations,String selection,String source,boolean published) {}
 public record Component(String name,String detail) {}
 @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_EMPTY)
 public record Article(String id,String name,String body,String system,String intro,String usage,String types,String selection,String pairing,String mistakes,String source,String updated,boolean published,List<Subtype> subtypes,List<String> compareWith,List<Component> components) {
  public Article {
   subtypes=subtypes==null?List.of():List.copyOf(subtypes);
   compareWith=compareWith==null?List.of():List.copyOf(compareWith);
   components=components==null?List.of():List.copyOf(components);
  }
  public Article(String id,String name,String body,String system,String intro,String usage,String types,String selection,String pairing,String mistakes,String source,String updated,boolean published) {
   this(id,name,body,system,intro,usage,types,selection,pairing,mistakes,source,updated,published,List.of(),List.of(),List.of());
  }
  public Article publicView(Set<String> visibleIds) {
   return new Article(id,name,body,system,intro,usage,types,selection,pairing,mistakes,source,updated,published,subtypes.stream().filter(Subtype::published).toList(),compareWith.stream().filter(visibleIds::contains).toList(),components);
  }
 }
 public record Rule(String id,String field,String value,String gear,String group,String priority,String reason,boolean published){}
 public record Catalog(String version,double minTemp,double maxTemp,double coolBelow,List<Article> articles,List<Rule> rules){}
 public record Trip(Integer days,String stay,Double low,Double high,String scene,String surface,String wind,String rain,String sun,String effort,String comfort,Boolean cook){}
 public record Item(String id,String name,String body,String system,List<String> groups,String priority,List<String> reasons){}
 public record Result(String status,String message,String version,Trip trip,List<Item> items){}
}
