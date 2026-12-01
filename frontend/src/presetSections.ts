import type {Item} from './types';
export interface PresetUse {role:string;reasons:string[]}
export interface PresetDisplayItem extends Item {uses:PresetUse[]}
export interface PresetSection {name:string;items:PresetDisplayItem[];systems:{name:string;items:PresetDisplayItem[]}[]}
const bodies=[['head','头部'],['face','面部'],['torso','上身'],['hands','手部'],['legs','下身'],['feet','鞋袜'],['back','背负'],['none','其他物资']];
const systems=[['饮水食物',['饮食饮水']],['导航通信',['导航']],['照明供电',['照明供电']],['应急修补',['应急']],['卫生防护',['卫生','防晒','防晒与配件']],['睡眠庇护',['睡眠与庇护']],['炊具',['炊具']]] as const;
const layers=['base','fleece','insulated-jacket','shell','pants','rain-pants','shoes','socks'];
export function presetSections(groups:{name:string;items:Item[]}[]):PresetSection[]{
 const merged=new Map<string,PresetDisplayItem>();
 for(const group of groups)for(const item of group.items){
  let current=merged.get(item.id);
  if(!current){current={...item,groups:[],reasons:[],uses:[]};merged.set(item.id,current)}
  const priorities=['基础建议','条件携带','可选'];
  if(priorities.indexOf(item.priority)<priorities.indexOf(current.priority))current.priority=item.priority;
  const role=group.name==='备用衣物'?'携带备用':group.name;
  let use=current.uses.find(u=>u.role===role);if(!use){use={role,reasons:[]};current.uses.push(use)}
  for(const reason of item.reasons)if(!use.reasons.includes(reason))use.reasons.push(reason);
 }
 const supply=(item:PresetDisplayItem)=>{
  if(item.id==='stove')return '炊具';
  return systems.find(([,values])=>(values as readonly string[]).includes(item.system))?.[0]||'应急修补';
 };
 // Carried lamps and toiletries belong with supplies; the backpack itself remains under back.
 const body=(item:PresetDisplayItem)=>item.body==='back'?'back':item.id==='trekking-poles'?'hands':item.uses.every(u=>u.role==='携带物资')?'none':bodies.some(([id])=>id===item.body)?item.body:'none';
 return bodies.flatMap(([id,name])=>{
  const items=[...merged.values()].filter(i=>body(i)===id).sort((a,b)=>(layers.includes(a.id)?layers.indexOf(a.id):99)-(layers.includes(b.id)?layers.indexOf(b.id):99));
  return items.length?[{name:name!,items,systems:id==='none'?systems.flatMap(([name])=>{const group=items.filter(i=>supply(i)===name);return group.length?[{name,items:group}]:[]}):[]}]:[];
 });
}
