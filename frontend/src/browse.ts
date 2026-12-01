import type {Article,Subtype} from './types';
import {publicSubtypes} from './encyclopedia';
import {parts} from './navigation';

export interface BrowseItem {
 id:string;name:string;summary:string;href:string;article:Article;subtype?:Subtype;
 body:string;categoryId:string;categoryName:string;
}
export interface BrowseCategory {id:string;name:string;body:string;summary:string;iconId:string;items:BrowseItem[]}
interface Member {id:string;types?:boolean;name?:string;seedName?:string}
interface CategoryDefinition {id:string;name:string;body:string;summary:string;members:Member[]}
const definitions:CategoryDefinition[]=[
 {id:'base-layer',name:'贴身层',body:'torso',summary:'贴身排汗，选择舒适、易调节的内层。',members:[{id:'base',types:true}]},
 {id:'insulation',name:'保暖层',body:'torso',summary:'区分行进与停步保暖，再比较不同衣物。',members:[{id:'fleece',name:'抓绒衣',seedName:'抓绒保暖层'},{id:'insulated-jacket',types:true}]},
 {id:'outer-layer',name:'防护外层',body:'torso',summary:'应对风雨，留意防水结构与通风。',members:[{id:'shell',name:'防水冲锋衣',seedName:'防风雨外层'}]},
 {id:'spare-clothing',name:'备用衣物',body:'torso',summary:'保持干燥，按需要替换。',members:[{id:'spare'}]},
 {id:'hiking-pants',name:'行进裤装',body:'legs',summary:'兼顾跨步、覆盖与散热。',members:[{id:'pants',types:true}]},
 {id:'rain-protection',name:'下身防雨',body:'legs',summary:'需要时在行进裤外增加防水保护。',members:[{id:'rain-pants',name:'防水硬壳雨裤',seedName:'防水雨裤'}]},
 {id:'footwear',name:'徒步鞋',body:'feet',summary:'按脚型、负重与路面选鞋。',members:[{id:'shoes',types:true}]},
 {id:'socks',name:'徒步袜',body:'feet',summary:'先看贴合，再比较材料与缓冲。',members:[{id:'socks',types:true}]},
 {id:'sun-hats',name:'遮阳',body:'head',summary:'增加头面覆盖，兼顾视野与通风。',members:[{id:'hat',types:true}]},
 {id:'warm-hats',name:'头部保暖',body:'head',summary:'偏凉停步时增加头耳覆盖。',members:[{id:'warm-hat',types:true}]},
 {id:'lighting',name:'照明',body:'head',summary:'看清路面，并准备兼容的备用电源。',members:[{id:'lamp',types:true}]},
 {id:'eye-protection',name:'眼部防护',body:'face',summary:'核对紫外线防护，再比较镜片和包覆。',members:[{id:'sunglasses',types:true}]},
 {id:'neck-protection',name:'面颈覆盖',body:'face',summary:'按防晒或保暖用途选择面料。',members:[{id:'face-covering',types:true}]},
 {id:'handwear',name:'手部防护',body:'hands',summary:'兼顾保暖、防风与操作灵活性。',members:[{id:'gloves',types:true}]},
 {id:'walking-support',name:'行走支撑',body:'hands',summary:'比较登山杖的调节、锁定与收纳。',members:[{id:'trekking-poles',types:true}]},
 {id:'packs',name:'背负',body:'back',summary:'装入实际物资，检查背长与负重分担。',members:[{id:'pack',types:true}]},
 {id:'waterproof-storage',name:'防水收纳',body:'back',summary:'保护需要保持干燥的衣物与装备。',members:[{id:'drybag',types:true}]},
 {id:'sleep-shelter',name:'睡眠与庇护',body:'none',summary:'帐篷、睡袋与睡垫分别准备，配套使用。',members:[{id:'tent'},{id:'sleeping-bag'},{id:'pad'}]},
 {id:'food-water',name:'饮食饮水',body:'none',summary:'饮水、食物和炊事用品按行程配套准备。',members:[{id:'water'},{id:'food'},{id:'stove'},{id:'fire-starter'}]},
 {id:'navigation',name:'导航',body:'none',summary:'准备离线地图、路线信息与备用方案。',members:[{id:'navigation'}]},
 {id:'emergency',name:'应急与修补',body:'none',summary:'按路线和现有装备准备会使用的用品。',members:[{id:'blanket'},{id:'first-aid'},{id:'repair-kit'},{id:'whistle'}]},
 {id:'hygiene',name:'卫生与防虫',body:'none',summary:'个人卫生、垃圾收纳与防虫用品分开准备。',members:[{id:'hygiene'},{id:'insect-repellent'}]},
 {id:'skin-protection',name:'皮肤防晒',body:'none',summary:'核对防晒标识，并与衣帽覆盖配合。',members:[{id:'sunscreen'}]}
];
export function bodyHref(body:string){return '#/encyclopedia'+(body==='torso'?'':'?part='+encodeURIComponent(body))}
export function partName(body:string){return parts.find(p=>p[0]===body)?.[1]||'其他物资'}
function itemFor(article:Article,category:Pick<BrowseCategory,'id'|'name'|'body'>,name=article.name,subtype?:Subtype):BrowseItem {
 return {id:article.id+(subtype?'--'+subtype.id:''),name:subtype?.name||name,summary:subtype?.suitable||article.intro,
  href:'#/gear/'+article.id+(subtype?'?type='+subtype.id:''),article,subtype,body:category.body,categoryId:category.id,categoryName:category.name};
}
export function browseCategories(articles:Article[]):BrowseCategory[]{
 const visible=articles.filter(a=>a.published),covered=new Set<string>(),categories:BrowseCategory[]=[];
 for(const definition of definitions){
  const items=definition.members.flatMap(member=>{
   const article=visible.find(a=>a.id===member.id&&a.body===definition.body);
   if(!article)return [];
   covered.add(article.id);
   if(member.types)return publicSubtypes(article).map(t=>itemFor(article,definition,undefined,t));
   return [itemFor(article,definition,article.name===member.seedName?member.name:undefined)];
  });
  if(items.length)categories.push({...definition,iconId:items[0]!.article.id,items});
 }
 for(const article of visible.filter(a=>!covered.has(a.id))){
  const body=parts.some(p=>p[0]===article.body)?article.body:'none';
  const id='other-'+body;
  let category=categories.find(c=>c.id===id);
  if(!category){category={id,name:'其他装备',body,summary:'这一部位的其他已发布装备。',iconId:article.id,items:[]};categories.push(category)}
  category.items.push(itemFor(article,category));
 }
 return categories;
}
export function categoryHref(category:BrowseCategory){return '#/category/'+category.id}
export function findDetail(articles:Article[],id:string,subtype=''){
 const article=articles.find(a=>a.id===id&&a.published);
 if(!article||subtype&&!publicSubtypes(article).some(t=>t.id===subtype))return undefined;
 const categories=browseCategories(articles);
 const category=categories.find(c=>c.items.some(i=>i.article.id===id));
 if(!category){
  if(subtype)return undefined;
  // A published legacy parent remains readable without recreating withdrawn choices.
  const body=parts.some(p=>p[0]===article.body)?article.body:'none';
  return {article,item:itemFor(article,{id:'other-'+body,name:'其他装备',body}),category:undefined};
 }
 const item=category.items.find(i=>i.article.id===id&&(i.subtype?.id===subtype||!i.subtype));
 if(!item)return undefined;
 return {article,item,category};
}
export function gearDestination(articles:Article[],id:string,subtype=''){
 const href='#/gear/'+encodeURIComponent(id)+(subtype?'?type='+encodeURIComponent(subtype):'');
 if(subtype)return href;
 const category=browseCategories(articles).find(c=>c.items.some(i=>i.article.id===id));
 if(!category)return href;
 const whole=category.items.find(i=>i.article.id===id&&!i.subtype);
 return whole?.href||categoryHref(category);
}
export function searchEquipment(articles:Article[],query:string,system='全部'){
 const q=query.trim().toLocaleLowerCase();if(!q)return [];
 const scored=browseCategories(articles).flatMap(c=>c.items).filter(i=>system==='全部'||i.article.system===system).map(item=>{
  const names=item.subtype?[item.name,...item.subtype.aliases]:[item.name,item.article.name,...publicSubtypes(item.article).flatMap(t=>[t.name,...t.aliases])];
  const details=item.subtype?[item.subtype.suitable,item.subtype.advantages,item.subtype.limitations,item.subtype.selection]:[item.article.intro,item.article.usage,item.article.types,item.article.selection,...(item.article.components||[]).flatMap(c=>[c.name,c.detail])];
  const exact=names.some(name=>name.toLocaleLowerCase()===q);
  const nameMatch=names.some(name=>name.toLocaleLowerCase().includes(q));
  const match=[item.article.name,item.categoryName,partName(item.body),...details,...(!item.subtype?publicSubtypes(item.article).flatMap(t=>[t.suitable,t.advantages,t.limitations,t.selection]):[])].join(' ').toLocaleLowerCase().includes(q);
  return {item,score:exact?3:nameMatch?2:match?1:0};
 });
 return scored.filter(s=>s.score).sort((a,b)=>b.score-a.score).map(s=>s.item);
}
