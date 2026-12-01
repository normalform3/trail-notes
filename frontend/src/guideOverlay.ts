import {parseRoute,type Route} from './navigation';
import {bodyHref,browseCategories,findDetail,gearDestination} from './browse';
import type {Article} from './types';

export interface OverlayContext {
 backgroundHref:string;backgroundY:number;ownsEntry:true;
 panelBase?:string;focusSelector?:string;chooserHref?:string;
}
interface GuideState {guideOverlay?:unknown;panelBase?:unknown}
const backgroundPages=['encyclopedia','category','checklist','outfits'];
function validBackground(href:unknown):href is string{return typeof href==='string'&&href.startsWith('#/')&&backgroundPages.includes(parseRoute(href).name)}
export function readOverlayContext(value:unknown):OverlayContext|null {
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>;
 if(!validBackground(v.backgroundHref)||typeof v.backgroundY!=='number'||!Number.isFinite(v.backgroundY)||v.backgroundY<0||v.ownsEntry!==true)return null;
 const result:OverlayContext={backgroundHref:v.backgroundHref,backgroundY:v.backgroundY,ownsEntry:true};
 if(typeof v.panelBase==='string'&&parseRoute(v.panelBase).name==='encyclopedia')result.panelBase=v.panelBase;
 if(typeof v.focusSelector==='string'&&v.focusSelector.length<=500)result.focusSelector=v.focusSelector;
 if(typeof v.chooserHref==='string'&&parseRoute(v.chooserHref).name==='category')result.chooserHref=v.chooserHref;
 return result;
}
export function newOverlayContext(backgroundHref:string,backgroundY:number,options:Pick<OverlayContext,'panelBase'|'focusSelector'|'chooserHref'>):OverlayContext {
 return readOverlayContext({backgroundHref,backgroundY,ownsEntry:true,...options})||{backgroundHref:'#/encyclopedia',backgroundY:0,ownsEntry:true};
}
export function modalDestination(articles:Article[],href:string){
 const route=parseRoute(href);
 return route.name==='gear'&&!route.subtype?gearDestination(articles,route.id):href;
}
export function resolveGuideView(route:Route,state:GuideState,articles:Article[]){
 const context=readOverlayContext(state.guideOverlay);
 const modal=route.name==='gear'||route.name==='category'&&context!==null;
 const categories=browseCategories(articles);
 const detail=route.name==='gear'?findDetail(articles,route.id,route.subtype):undefined;
 const parent=detail?.category||categories.find(c=>c.items.some(i=>i.article.id===route.id));
 const fallbackHref=parent?'#/category/'+parent.id:bodyHref(detail?.article.body||'torso');
 const backgroundHref=modal?(context?.backgroundHref||fallbackHref):route.name==='category'?'#/category/'+route.id:null;
 let background=backgroundHref?parseRoute(backgroundHref):route;
 let categoryId='';
 if(background.name==='category'){
  categoryId=background.id;
  const category=categories.find(c=>c.id===categoryId);
  const base=context?.panelBase||state.panelBase;
  const parsedBase=typeof base==='string'&&parseRoute(base).name==='encyclopedia'?parseRoute(base):parseRoute('#/encyclopedia');
  background={...parsedBase,part:category?.body||parsedBase.part};
 }
 return {modal,context,background,categoryId,backgroundHref:backgroundHref||'',fallbackHref};
}
