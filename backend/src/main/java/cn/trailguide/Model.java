package cn.trailguide;
import java.util.*;
public class Model {
 public record Article(String id,String name,String body,String system,String intro,String usage,String types,String selection,String pairing,String mistakes,String source,String updated,boolean published){}
 public record Rule(String id,String field,String value,String gear,String group,String priority,String reason,boolean published){}
 public record Catalog(String version,double minTemp,double maxTemp,double coolBelow,List<Article> articles,List<Rule> rules){}
 public record Trip(Integer days,String stay,Double low,Double high,String scene,String surface,String wind,String rain,String sun,String effort,String comfort,Boolean cook){}
 public record Item(String id,String name,String body,String system,List<String> groups,String priority,List<String> reasons){}
 public record Result(String status,String message,String version,Trip trip,List<Item> items){}
}
