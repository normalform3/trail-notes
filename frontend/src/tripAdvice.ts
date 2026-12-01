import type {Article,Item,Subtype,Trip} from './types';

const surfaces:Record<string,string>={paved:'铺装路面',earth:'土路与林间小径',rock:'碎石路面'};
const winds:Record<string,string>={none:'无明显风',light:'有风',strong:'强风'};
const rains:Record<string,string>={none:'预计无雨',light:'可能有雨',heavy:'大雨 / 极端降雨'};
const efforts:Record<string,string>={easy:'轻松：慢走，经常停留',normal:'一般：持续行走，适度爬升',hard:'较高：快走或连续爬升'};
const comfort:Record<string,string>={cold:'比较怕冷',normal:'体感一般',hot:'容易热'};

export function tripSummary(trip:Trip){
 const stay=trip.stay==='camp'?'自行露营':trip.stay==='lodge'?'民宿 / 山屋':'单日往返';
 return `${trip.days===1?stay:trip.days+' 日 · '+stay} · ${trip.low}–${trip.high} ℃`;
}

export function selectionChecks(id:string,trip:Trip,article:Article):string[]{
 const surface=surfaces[trip.surface]||'当前路面';
 switch(id){
  case 'shoes': return [`本次主要是${surface}，穿计划使用的袜子试穿，检查抓地、下坡顶趾和后跟滑动。`];
  case 'pants': return [`本次主要是${surface}，试做抬膝、跨步和深蹲，再检查裤脚与鞋的配合。`];
  case 'base': return [`本次活动强度为${efforts[trip.effort]||trip.effort}，重点比较排汗、接缝摩擦和活动空间。`];
  case 'shell': return [trip.rain==='none'?'本次预计无雨，按清单核对备用防护；先检查现有雨衣的状态、合身与收纳。':'本次可能有雨，重点核对防水结构、接缝、帽兜与通风；防泼水不等于完整防水。'];
  case 'rain-pants': return [`本次${rains[trip.rain]||'需核实降雨'}，套在行进裤外试跨步，检查腰口、裤脚及与鞋的衔接。`];
  case 'fleece':
  case 'insulated-jacket': return [`本次气温 ${trip.low}–${trip.high} ℃，${comfort[trip.comfort]||'按个人体感'}；先区分行进与停步用途，再试外层空间，不按温度数字直接保证保暖。`,trip.rain==='light'?'本次可能有雨，核对保暖衣物的干燥收纳与外层防护。':'背上实际背包试活动，比较散热、收纳和停步时的增减。'];
  case 'pack': return [trip.stay==='camp'?'本次自行露营，先装入实际睡眠物资、衣物和食水，再试背长、肩带与腰带。':`本次${trip.days===1?'单日往返':trip.days+' 日住宿徒步'}，先装入实际物资试背，不只按容量标签购买。`];
  case 'spare':
  case 'drybag': return [`本次${trip.days>1?'为 '+trip.days+' 日行程':'单日往返'}，先核对需要保持干燥的物品，再实际试装和检查封口。`];
  case 'water': return [`本次为 ${trip.days} 日行程，先核实可靠补水点，再检查现有容器的容量、密封与取用；本工具不估算个人需水量。`];
  default: return [article.selection.split(/\n\s*\n/)[0]?.trim()||'按本次用途检查现有物品的状态、合身与使用方法，再决定是否补齐。'];
 }
}

export function getTripAdvice(trip:Trip,item:Item,article:Article,subtype?:Subtype){
 const reuse=article.pairing.split(/\n\s*\n/).find(block=>block.includes('已有'))?.trim()
  ||'先按本次用途和下方选购要点检查现有物品；确认不适用或确有缺口后，再考虑购买或借用。';
 return {
  summary:tripSummary(trip),
  conditions:[trip.scene==='country'?'郊野步道':'普通山地步道',surfaces[trip.surface]||trip.surface,winds[trip.wind]||trip.wind,rains[trip.rain]||trip.rain,trip.sun==='strong'?'明显日晒 / 开阔路段':'一般日晒',efforts[trip.effort]||trip.effort,comfort[trip.comfort]||trip.comfort,...(trip.stay==='camp'?[trip.cook?'露营自行做饭':'露营不做饭']:[])],
  reasons:[...item.reasons],
  checks:[...new Set([...selectionChecks(item.id,trip,article),...(subtype?[subtype.selection]:[])])],
  reuse
 };
}
