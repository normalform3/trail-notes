package cn.trailguide;
import java.util.*;
import static cn.trailguide.Model.*;
public class Engine {
 static final Map<String,Set<String>> OPTIONS=Map.ofEntries(Map.entry("stay",Set.of("none","lodge","camp")),Map.entry("scene",Set.of("country","mountain")),Map.entry("surface",Set.of("paved","earth","rock")),Map.entry("wind",Set.of("none","light","strong")),Map.entry("rain",Set.of("none","light","heavy")),Map.entry("sun",Set.of("normal","strong")),Map.entry("effort",Set.of("easy","normal","hard")),Map.entry("comfort",Set.of("cold","normal","hot")));
 static void valid(String key,String value){if(value==null||!OPTIONS.get(key).contains(value))throw new IllegalArgumentException("请选择有效的出行条件："+key);}
 public static Result recommend(Catalog c,Trip t){
 if(t==null||t.days()==null||t.days()<1||t.days()>3||t.low()==null||t.high()==null||!Double.isFinite(t.low())||!Double.isFinite(t.high())||t.low()>t.high()||t.cook()==null)throw new IllegalArgumentException("请填写完整条件，最低温度不能高于最高温度");
 var values=new HashMap<String,String>();values.put("stay",t.stay());values.put("scene",t.scene());values.put("surface",t.surface());values.put("wind",t.wind());values.put("rain",t.rain());values.put("sun",t.sun());values.put("effort",t.effort());values.put("comfort",t.comfort());values.forEach(Engine::valid);
 if((t.days()==1&&!t.stay().equals("none"))||(t.days()>1&&t.stay().equals("none"))||(t.cook()&&!t.stay().equals("camp")))throw new IllegalArgumentException("天数、过夜方式与做饭条件不一致");
 if(t.low()<c.minTemp()||t.high()>c.maxTemp()||t.wind().equals("strong")||t.rain().equals("heavy"))return new Result("unsupported","暂未覆盖这组条件，请查看装备百科并另行核实出行条件。",c.version(),t,List.of());
 values.put("always","yes");values.put("cook",t.cook()?"yes":"no");values.put("multi",t.days()>1?"yes":"no");values.put("cool",t.low()<c.coolBelow()?"yes":"no");
 var articles=new HashMap<String,Article>();for(var a:c.articles())if(a.published())articles.put(a.id(),a);
 var items=new LinkedHashMap<String,Item>();
 for(var r:c.rules())if(r.published()&&r.value().equals(values.get(r.field()))){
 var a=articles.get(r.gear());if(a==null)return new Result("unsupported","当前方案内容不完整，暂未提供清单。",c.version(),t,List.of());
 var old=items.get(a.id());var groups=new ArrayList<String>();var reasons=new ArrayList<String>();if(old!=null){groups.addAll(old.groups());reasons.addAll(old.reasons());}if(!groups.contains(r.group()))groups.add(r.group());if(!reasons.contains(r.reason()))reasons.add(r.reason());
 String priority=old==null?r.priority():rank(old.priority())<=rank(r.priority())?old.priority():r.priority();items.put(a.id(),new Item(a.id(),a.name(),a.body(),a.system(),groups,priority,reasons));}
 if(items.isEmpty())return new Result("unsupported","尚无已发布的适用方案。",c.version(),t,List.of());
 return new Result("supported","基础科普参考；温度区间为本站内容覆盖范围，不是装备性能保证。",c.version(),t,List.copyOf(items.values()));
 }
 static int rank(String p){return List.of("基础建议","条件携带","可选").indexOf(p);}
 static boolean blank(String value){return value==null||value.isBlank();}
 static boolean https(String value){try{var uri=java.net.URI.create(value);return "https".equals(uri.getScheme())&&uri.getHost()!=null;}catch(Exception e){return false;}}
 public static void validate(Catalog c){
 if(c==null||c.version()==null||c.version().isBlank()||!Double.isFinite(c.minTemp())||!Double.isFinite(c.maxTemp())||c.minTemp()>c.maxTemp()||!Double.isFinite(c.coolBelow())||c.coolBelow()<c.minTemp()||c.coolBelow()>c.maxTemp()||c.articles()==null||c.rules()==null||c.articles().size()>200||c.rules().size()>1000)throw new IllegalArgumentException("内容结构或覆盖范围无效");
 var ids=new HashMap<String,Article>();for(var a:c.articles()){if(a.id()==null||!a.id().matches("[a-z0-9-]{1,60}")||ids.put(a.id(),a)!=null||a.name()==null||a.name().isBlank()||a.source()==null||!a.source().startsWith("https://")||a.intro()==null||a.usage()==null||a.types()==null||a.selection()==null||a.pairing()==null||a.mistakes()==null||a.updated()==null)throw new IllegalArgumentException("百科内容、来源或标识无效");}
 for(var a:c.articles()) {
  if(a.subtypes().size()>20||a.components().size()>30||a.compareWith().size()>10)throw new IllegalArgumentException("细类或关联内容过多");
  var subtypeIds=new HashSet<String>();
  for(var t:a.subtypes())if(t==null||t.id()==null||!t.id().matches("[a-z0-9-]{1,60}")||!subtypeIds.add(t.id())||blank(t.name())||t.aliases()==null||t.aliases().size()>20||t.aliases().stream().anyMatch(Engine::blank)||blank(t.suitable())||blank(t.advantages())||blank(t.limitations())||blank(t.selection())||!https(t.source()))throw new IllegalArgumentException("装备细类、来源或标识无效："+a.id());
  var refs=new HashSet<String>();
  for(var ref:a.compareWith())if(ref==null||ref.equals(a.id())||!refs.add(ref)||!ids.containsKey(ref)||a.published()&&!ids.get(ref).published())throw new IllegalArgumentException("细类关联引用或发布状态无效："+a.id());
  for(var component:a.components())if(component==null||blank(component.name())||blank(component.detail()))throw new IllegalArgumentException("互补物资说明无效："+a.id());
 }
 var ruleIds=new HashSet<String>();for(var r:c.rules()){boolean field=OPTIONS.containsKey(r.field())?OPTIONS.get(r.field()).contains(r.value()):Set.of("always","cook","multi","cool").contains(r.field())&&Set.of("yes","no").contains(r.value());if(r.id()==null||!ruleIds.add(r.id())||!field||!ids.containsKey(r.gear())||r.reason()==null||r.reason().isBlank()||!Set.of("行进时穿","休息加穿","备用衣物","携带物资").contains(r.group())||rank(r.priority())<0||r.published()&&!ids.get(r.gear()).published())throw new IllegalArgumentException("规则条件、装备引用或发布状态无效");}
 }
}
