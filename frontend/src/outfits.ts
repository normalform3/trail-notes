import type {Catalog,FigureAsset,ModelGender,OutfitPreset,PresetEntry,PresetGroup,Trip} from './types';
import {presetFigures} from './outfitFigures';
const entry=(gear:string,style:string,reason:string,priority:PresetEntry['priority']='基础建议'):PresetEntry=>({gear,style,reason,priority});
const sources=[
 {title:'REI · 分层穿衣的基本分工',url:'https://www.rei.com/learn/expert-advice/layering-basics.html'},
 {title:'REI · 徒步衣物与配件',url:'https://www.rei.com/learn/expert-advice/how-to-choose-hiking-clothes.html'},
 {title:'REI · 基础出行准备系统',url:'https://www.rei.com/learn/expert-advice/ten-essentials.html'}
];
const groupDescriptions={
 '行进穿搭':'模特展示这一组穿搭；按行走出汗、风雨和实际体感增减。',
 '休息加穿':'停下后重新判断保暖与防风需求，不表示把所有衣物同时穿上。',
 '备用衣物':'装入背包，保持干燥，按需要替换或加穿。',
 '携带物资':'图中不逐件展示这些物资，出发前按用途核对，并结合路线补充。'
};
function group(name:PresetGroup['name'],entries:PresetEntry[]):PresetGroup{return {name,description:groupDescriptions[name],entries}}
const walking=(shirt:string,pack='单日背包'):PresetEntry[]=>[
 entry('base',shirt,'贴肤试穿，留意背包肩带和接缝摩擦。'),
 entry('pants','轻便长裤','覆盖腿部，确认抬腿与跨步不受限制。'),
 entry('shoes','合脚的徒步鞋','按路面和个人适应情况选鞋，不凭鞋帮高度判断。'),
 entry('socks','与鞋内空间匹配的徒步袜','避免褶皱和摩擦，备用袜单独保持干燥。'),
 entry('pack',pack,'调整肩带与背负，装好物资后试背。')
];
const supplies=():PresetEntry[]=>[
 entry('water','饮水与处理准备','核实可靠补给，按路线与个人需要安排携带和处理方式。'),
 entry('food','食物与备用能量','选择自己能吃下的食物，考虑延误余量。'),
 entry('navigation','离线地图与备用信息','提前保存路线、撤回和联络信息，不只依赖在线信号。'),
 entry('lamp','头灯与备用电源','出发前测试照明与电量，放在容易找到的位置。'),
 entry('blanket','应急庇护补充','为意外延误留准备，不能代替计划露营的睡眠系统。'),
 entry('first-aid','个人急救与足部护理用品','结合个人情况与掌握的技能准备，并检查有效期。'),
 entry('repair-kit','独立修补小包','按随身装备匹配补片、胶带和会使用的工具，与医疗用品分开。'),
 entry('whistle','易取用的求救哨','不能替代通信与行程报备，提前熟悉固定和取用。'),
 entry('sunscreen','裸露皮肤的防晒用品','按产品说明使用和补涂，配合衣物覆盖与遮荫。','条件携带'),
 entry('insect-repellent','按当地虫情准备防虫用品','本示例不提供虫情判断；核对产品适用人群和说明。','可选'),
 entry('hygiene','卫生与垃圾收纳','把清洁物品、食物和垃圾分开，带回需要带走的物品。'),
 entry('drybag','内层防水收纳','分开存放干衣与重要物资，避免把湿外层装在同一袋。')
];
const drySpare=()=>entry('spare','干燥的替换衣物与袜子','这是携带备用，不是要求行进时多穿一套。');
const spareShell=()=>entry('shell','备用防风雨外层','按风雨变化取用，不需要始终穿着。','条件携带');
const sunAccessories=(gaiter=false):PresetEntry[]=>[
 entry('hat','遮阳帽','试戴并检查帽檐与眼镜是否互相挤压。','条件携带'),
 entry('sunglasses','太阳镜','核对镜片防护说明，根据光线变化摘戴。','条件携带'),
 ...(gaiter?[entry('face-covering','薄面巾 / 脖套','图示松戴于颈部，按需要调整覆盖，兼顾视野与透气。','可选')]:[])
];
const trip=(low:number,high:number,patch:Partial<Trip>={}):Trip=>({days:1,stay:'none',low,high,scene:'mountain',surface:'earth',wind:'none',rain:'none',sun:'normal',effort:'normal',comfort:'normal',cook:false,...patch});
function preset(id:string,title:string,summary:string,weather:string,sceneLabel:string,focus:string,conditions:Trip,worn:PresetEntry[],rest:PresetEntry[],backup:PresetEntry[],carried= supplies()):OutfitPreset{
 const models=Object.fromEntries((['female','male'] as ModelGender[]).map(model=>[model,{src:`/images/outfits/${id}-${model}.png`,alt:`${model==='female'?'女性':'男性'}模特：${title}的行进穿搭素描`,points:presetFigures[`${id}-${model}`]||[]}])) as Record<ModelGender,FigureAsset>;
 return {id,title,summary,weather,sceneLabel,focus,trip:conditions,groups:[group('行进穿搭',worn),group('休息加穿',rest),group('备用衣物',backup),group('携带物资',carried)],models,sources,updated:'2026-11-27'};
}
export const outfitPresets:OutfitPreset[]=[
 preset('sunny-country','晴暖郊野','从轻便贴身层开始，把变化时需要的衣层留在背包里。','晴朗 · 明显日晒','郊野步道 · 单日','短袖贴身层、轻便长裤与遮阳配件',trip(18,25,{scene:'country',sun:'strong',effort:'easy'}),[...walking('短袖速干贴身层'),...sunAccessories()],[entry('fleece','按停留时长选用的薄保暖层','停下后再判断是否需要，图中未同时穿着。','可选')],[spareShell(),drySpare()]),
 preset('hot-open-trail','炎热开阔路段','用轻薄覆盖与可调节配件组织穿搭，随日晒、遮阴和体感调整。','炎热 · 明显日晒','开阔普通步道 · 单日','薄长袖、透气长裤与面颈配件',trip(26,30,{sun:'strong'}),[...walking('轻薄长袖贴身层'),...sunAccessories(true)],[],[spareShell(),drySpare()]),
 preset('mild-cloudy','温和多云山地','行进穿着保持简洁，休息时再处理保暖与天气变化。','多云 · 无明显风雨','普通山地步道 · 单日','长袖贴身层，休息层与外层分开准备',trip(12,20),walking('长袖速干贴身层'),[entry('fleece','休息时按需加穿抓绒','停步前后复核体感，开始持续行走后及时调节。','条件携带')],[spareShell(),drySpare()]),
 preset('cool-windy','凉爽有风山地','用可增减的衣层处理行进与停步的差别，外层随风与出汗调节。','凉爽 · 有风','普通山地步道 · 单日','贴身层、薄抓绒与可调节防风外层',trip(5,12,{wind:'light'}),[...walking('长袖速干贴身层'),entry('fleece','薄抓绒中间层','图示穿在外层里面，活动升温后可以脱减。','条件携带'),entry('shell','可通风的防风外层','图示前胸打开以示分层；实际按风和体感调节。','条件携带')],[],[drySpare(),entry('gloves','轻量手套','按手部体感取用，图中未戴。','可选')]),
 preset('light-rain','小雨普通步道','外层负责应对小雨，备用干衣和背包内层收纳同样要准备。','有风 · 可能有雨','普通步道 · 单日','带帽防风雨外层与干燥备用',trip(10,18,{wind:'light',rain:'light'}),[...walking('长袖速干贴身层'),entry('shell','带帽防风雨外层','检查帽兜、拉链与通风；普通长裤不等于防水雨裤。','条件携带')],[entry('fleece','保持干燥的休息保暖层','与湿外层分开收纳，停步时按实际条件使用。','条件携带')],[drySpare()]),
 preset('cool-camp','凉夜两日露营','把日间穿搭、干燥替换和夜间睡眠系统分开规划；示例不做饭。','有风 · 无雨 · 含夜间低温','普通步道 · 2 日露营','日间衣层、过夜背包与完整睡眠物资',trip(5,15,{days:2,stay:'camp',wind:'light'}),walking('长袖速干贴身层','过夜背包').concat(entry('fleece','薄抓绒行进层','图示为行走阶段，升温后可调整，不代表夜间保暖配置。','条件携带')),[],[spareShell(),drySpare(),entry('gloves','备用轻量手套','按体感取用，不作为低温防护保证。','可选')],[...supplies(),entry('tent','计划露营帐篷','确认允许扎营，出发前完整试搭并检查配件。'),entry('pad','适配的隔热睡垫','与睡袋、营地地面和实际夜间条件一起核对。'),entry('sleeping-bag','适配的睡袋','核对温标说明、使用条件与个人差异，示例气温不是性能保证。')])
];
// Keep editorial roles separate in data; the detail view merges them by gear ID.
for(const outfit of outfitPresets){
 if(outfit.trip.scene==='mountain')outfit.groups[3]!.entries.push(entry('trekking-poles','按地形选用的登山杖','先熟悉锁紧和落杖，不保证防伤；图中不展示这件可选物资。','可选'));
 if(outfit.trip.low!<10||outfit.trip.stay==='camp'){
  outfit.groups[1]!.entries.push(entry('insulated-jacket','停步与营地保暖衣','与行进抓绒分工，保持干燥，按停留和体感选配，不表示全部同时穿上。','条件携带'));
  outfit.groups[2]!.entries.push(entry('warm-hat','干燥保暖帽','用于偏凉停步或营地，图中未同时佩戴。','条件携带'));
 }
 if(outfit.trip.rain==='light')outfit.groups[2]!.entries.push(entry('rain-pants','备用防水雨裤','需要时套穿，普通长裤不等于防雨；湿雨裤与干衣分开。','条件携带'));
}
export function presetTrip(preset:OutfitPreset):Trip{return {...preset.trip}}
export function resolvePreset(preset:OutfitPreset,catalog:Catalog|null){
 const articles=new Map((catalog?.articles||[]).filter(a=>a.published).map(a=>[a.id,a]));
 const missingIds=[...new Set(preset.groups.flatMap(g=>g.entries.map(e=>e.gear)))].filter(id=>!articles.has(id));
 const inRange=!!catalog&&preset.trip.low!==null&&preset.trip.high!==null&&preset.trip.low>=catalog.minTemp&&preset.trip.high<=catalog.maxTemp;
 const groups=preset.groups.map(g=>({name:g.name,description:g.description,items:g.entries.flatMap(e=>{
  const article=articles.get(e.gear);return article?[{id:article.id,name:article.name,body:article.body,system:article.system,groups:[g.name],priority:e.priority,reasons:[`${e.style}。${e.reason}`]}]:[];
 })}));
 return {available:!!catalog&&inRange&&!missingIds.length,missingIds,inRange,groups};
}
