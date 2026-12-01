export const parts = [['head','头部'],['face','面部'],['torso','上身'],['hands','手部'],['legs','腿部'],['feet','足部'],['back','背负'],['none','其他物资']] as const;
export const groups = ['行进时穿','休息加穿','备用衣物','携带物资'];
export type Page = 'home'|'encyclopedia'|'gear'|'category'|'plan'|'checklist'|'admin'|'settings'|'outfits'|'not-found';
export interface Route {name:Page; id:string; part:string; system:string; q:string; subtype:string; group:string}
export function parseRoute(hash:string):Route {
  const defaults:Route = {name:'home',id:'',part:'torso',system:'全部',q:'',subtype:'',group:groups[0]!};
  try {
    const [path='',query=''] = hash.replace(/^#/, '').split('?');
    const params = new URLSearchParams(query);
    const segments = path.split('/').filter(Boolean).map(decodeURIComponent);
    const name = segments[0] || 'home';
    if (!['home','encyclopedia','gear','category','plan','checklist','admin','settings','outfits'].includes(name) || segments.length > (['gear','category','outfits'].includes(name)?2:1) || ((name==='gear'||name==='category'||name==='outfits'&&segments.length>1)&&!/^[a-z0-9-]{1,60}$/.test(segments[1]||''))) return {...defaults,name:'not-found'};
    return {...defaults,name:name as Page,id:segments[1]||'',subtype:name==='gear'&&/^[a-z0-9-]{1,60}$/.test(params.get('type')||'')?params.get('type')!:'',part:parts.some(p=>p[0]===params.get('part'))?params.get('part')!:defaults.part,system:params.get('system')||'全部',q:params.get('q')||'',group:groups.includes(params.get('group')||'')?params.get('group')!:defaults.group};
  } catch {return {...defaults,name:'not-found'}}
}
export function routeHref(route:Route):string {
  const params = new URLSearchParams();
  if(route.name==='encyclopedia') {
    if(route.part!=='torso')params.set('part',route.part);
    if(route.system!=='全部')params.set('system',route.system);
    if(route.q)params.set('q',route.q);
  }
  if(route.name==='gear'&&route.subtype)params.set('type',route.subtype);
  if(route.name==='checklist'&&route.group!==groups[0])params.set('group',route.group);
  return `#/${route.name}${['gear','category','outfits'].includes(route.name)&&route.id?'/'+encodeURIComponent(route.id):''}${params.size?'?'+params.toString():''}`;
}
