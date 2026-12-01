import {expect,it} from 'vitest';
import {browseCategories,categoryHref,gearDestination,findDetail,searchEquipment} from './browse';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Article,Catalog} from './types';
const articles=(raw as Catalog).articles;
it('starts with clothing purposes rather than exposed garment subtypes',()=>{
 const torso=browseCategories(articles).filter(c=>c.body==='torso');
 expect(torso.map(c=>c.name)).toEqual(['贴身层','保暖层','防护外层','备用衣物']);
 const warmth=torso.find(c=>c.id==='insulation')!;
 expect(warmth.items.map(i=>i.name)).toEqual(['抓绒衣','羽绒保暖衣','化纤填充保暖衣']);
 expect(categoryHref(warmth)).toBe('#/category/insulation');
 expect(warmth.items[0]!.href).toBe('#/gear/fleece');
 expect(warmth.items[1]!.href).toBe('#/gear/insulated-jacket?type=down');
});
it('covers all published gear and keeps unmapped or relocated gear discoverable',()=>{
 const categories=browseCategories(articles);
 expect(new Set(categories.flatMap(c=>c.items.map(i=>i.article.id)))).toEqual(new Set(articles.map(a=>a.id)));
 const custom={...articles[0]!,id:'custom',name:'自定义装备',subtypes:undefined};
 const relocated={...articles[0]!,body:'legs'};
 const next=browseCategories([...articles.filter(a=>a.id!==relocated.id),relocated,custom]);
 expect(next.find(c=>c.id==='other-torso')?.items.map(i=>i.article.id)).toContain('custom');
 expect(next.find(c=>c.id==='other-legs')?.items.map(i=>i.article.id)).toContain('base');
});
it('never recreates deleted, unpublished gear or draft-only subtype entries',()=>{
 const next=articles.map(a=>a.id==='fleece'?{...a,published:false}:a.id==='insulated-jacket'?{...a,subtypes:a.subtypes?.map(t=>({...t,published:false}))}:a);
 expect(browseCategories(next).find(c=>c.id==='insulation')).toBeUndefined();
 expect(findDetail(next,'insulated-jacket','down')).toBeUndefined();
});
it('retains one-item category introductions and keeps legacy type links usable',()=>{
 const shell=browseCategories(articles).find(c=>c.id==='outer-layer')!;
 expect(categoryHref(shell)).toBe('#/category/outer-layer');
 expect(gearDestination(articles,'insulated-jacket')).toBe('#/category/insulation');
 expect(gearDestination(articles,'insulated-jacket','down')).toBe('#/gear/insulated-jacket?type=down');
 expect(findDetail(articles,'insulated-jacket','down')?.item.name).toBe('羽绒保暖衣');
 expect(findDetail(articles,'fleece','grid')?.item.name).toBe('抓绒衣');
 expect(findDetail(articles,'pants','missing')).toBeUndefined();
});
it('searches garment names and aliases and reports their category path',()=>{
 const down=searchEquipment(articles,'羽绒衣')[0]!;
 expect(down.href).toBe('#/gear/insulated-jacket?type=down');
 expect(down.categoryName).toBe('保暖层');
 expect(searchEquipment(articles,'偏光镜')[0]!.href).toBe('#/gear/sunglasses?type=polarized');
 expect(searchEquipment(articles,'软壳裤')[0]!.name).toBe('软壳裤');
 expect(searchEquipment(articles,'保暖层').map(i=>i.name)).toEqual(expect.arrayContaining(['抓绒衣','羽绒保暖衣']));
});
it('finds concrete garments using the old checklist category names',()=>{
 expect(searchEquipment(articles,'徒步长裤').map(i=>i.href)).toEqual(expect.arrayContaining(['#/gear/pants?type=softshell','#/gear/pants?type=quick-dry']));
 expect(searchEquipment(articles,'停步保暖衣').map(i=>i.name)).toEqual(expect.arrayContaining(['羽绒保暖衣','化纤填充保暖衣']));
});
it('searches visible variation selection text inside a whole garment',()=>{
 expect(searchEquipment(articles,'比较厚薄').map(i=>i.href)).toContain('#/gear/fleece');
});
it('does not recreate type choices omitted by the public API, while legacy parent reading stays available',()=>{
 const publicCatalog=articles.map(a=>a.id==='fleece'?{...a,published:false}:a.id==='insulated-jacket'?{...a,subtypes:undefined}:a);
 expect(browseCategories(publicCatalog).find(c=>c.id==='insulation')).toBeUndefined();
 expect(findDetail(publicCatalog,'insulated-jacket','down')).toBeUndefined();
 expect(findDetail(publicCatalog,'insulated-jacket')?.item.name).toBe('停步保暖衣');
});
it('honors custom maintained names instead of overwriting them with seed presentation names',()=>{
 const edited=articles.map(a=>a.id==='fleece'?{...a,name:'自定义保暖上衣'}:a);
 expect(browseCategories(edited).find(c=>c.id==='insulation')?.items[0]?.name).toBe('自定义保暖上衣');
});
