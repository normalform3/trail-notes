import {expect,it} from 'vitest';
import {resolveGuideView,readOverlayContext,modalDestination,newOverlayContext} from './guideOverlay';
import {parseRoute} from './navigation';
import {browseCategories} from './browse';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Catalog} from './types';
const articles=(raw as Catalog).articles;
it('keeps a category within the encyclopedia and never skips singleton categories',()=>{
 const view=resolveGuideView(parseRoute('#/category/outer-layer'),{},articles);
 expect(view.background.name).toBe('encyclopedia');expect(view.categoryId).toBe('outer-layer');expect(view.modal).toBe(false);
});
it('uses the matching encyclopedia category underneath a directly shared gear dialog',()=>{
 const view=resolveGuideView(parseRoute('#/gear/pants?type=softshell'),{},articles);
 expect(view).toMatchObject({modal:true,categoryId:'hiking-pants',background:{name:'encyclopedia',part:'legs'}});
});
it('restores the exact checklist group and scroll context across dialog content switches',()=>{
 const ctx=newOverlayContext('#/checklist?group=备用衣物',324,{focusSelector:'[data-guide-trigger="title-shell"]'});
 const view=resolveGuideView(parseRoute('#/gear/shell'),{guideOverlay:ctx},articles);
 expect(view.modal).toBe(true);expect(view.background).toMatchObject({name:'checklist',group:'备用衣物'});
 expect(readOverlayContext(JSON.parse(JSON.stringify(ctx)))).toEqual(ctx);
});
it('preserves category-panel search context beneath the dialog',()=>{
 const ctx=newOverlayContext('#/category/insulation',140,{panelBase:'#/encyclopedia?q=保暖&part=torso'});
 const view=resolveGuideView(parseRoute('#/gear/insulated-jacket?type=down'),{guideOverlay:ctx},articles);
 expect(view).toMatchObject({modal:true,categoryId:'insulation',background:{q:'保暖',part:'torso'}});
});
it('treats a category as a dialog chooser only when a valid overlay context exists',()=>{
 const ctx=newOverlayContext('#/outfits/cool-windy',200,{});
 expect(resolveGuideView(parseRoute('#/category/insulation'),{guideOverlay:ctx},articles)).toMatchObject({modal:true,background:{name:'outfits',id:'cool-windy'}});
 expect(modalDestination(articles,'#/gear/insulated-jacket')).toBe('#/category/insulation');
 expect(modalDestination(articles,'#/gear/fleece')).toBe('#/gear/fleece');
});
it('rejects unsafe or malformed source state and retains a stable fallback',()=>{
 for(const href of ['https://example.com','#/admin','#/settings','#/gear/pants'])expect(readOverlayContext({backgroundHref:href,backgroundY:0,ownsEntry:true})).toBeNull();
 expect(readOverlayContext({backgroundHref:'#/checklist',backgroundY:NaN,ownsEntry:true})).toBeNull();
 expect(resolveGuideView(parseRoute('#/gear/missing'),{guideOverlay:{backgroundHref:'#/admin'}},articles)).toMatchObject({modal:true,background:{name:'encyclopedia'}});
});
it('retains every category link including one-item categories',async()=>{
 const {categoryHref}=await import('./browse');
 for(const category of browseCategories(articles))expect(categoryHref(category)).toBe('#/category/'+category.id);
});
