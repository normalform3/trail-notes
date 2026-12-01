import {expect,it} from 'vitest';
import {outfitPresets,resolvePreset,presetTrip} from './outfits';
import {parseRoute,routeHref} from './navigation';
import rawCatalog from '../../backend/src/main/resources/catalog.json';
import type {Catalog} from './types';
const catalog=rawCatalog as unknown as Catalog;
it('defines six complete, valid presets using existing published gear and distinct gender assets',()=>{
 expect(outfitPresets).toHaveLength(6);
 expect(new Set(outfitPresets.map(p=>p.id)).size).toBe(6);
 const assets=new Set<string>();
 for(const preset of outfitPresets){
  const resolved=resolvePreset(preset,catalog);expect(resolved.available).toBe(true);
  expect(resolved.groups.map(g=>g.name)).toEqual(['行进穿搭','休息加穿','备用衣物','携带物资']);
  expect(resolved.groups[0]!.items.map(i=>i.id)).toEqual(expect.arrayContaining(['base','pants','shoes','socks','pack']));
  expect(resolved.groups[3]!.items.map(i=>i.id)).toEqual(expect.arrayContaining(['water','food','navigation','lamp','blanket','first-aid','hygiene']));
  for(const model of ['female','male'] as const){expect(preset.models[model].src).toMatch(/\/images\/outfits\//);assets.add(preset.models[model].src)}
 }
 expect(assets.size).toBe(12);
 const camp=outfitPresets.find(p=>p.id==='cool-camp')!;
 expect(presetTrip(camp)).toMatchObject({days:2,stay:'camp',cook:false});
 expect(resolvePreset(camp,catalog).groups[3]!.items.map(i=>i.id)).toEqual(expect.arrayContaining(['tent','pad','sleeping-bag']));
});
it('marks absent, unpublished or out-of-range content unavailable instead of presenting a partial complete set',()=>{
 const preset=outfitPresets[0]!;
 expect(resolvePreset(preset,null)).toMatchObject({available:false});
 expect(resolvePreset(preset,{...catalog,articles:catalog.articles.filter(a=>a.id!=='shoes')})).toMatchObject({available:false,missingIds:['shoes']});
 expect(resolvePreset(preset,{...catalog,articles:catalog.articles.map(a=>a.id==='base'?{...a,published:false}:a)}).available).toBe(false);
 expect(resolvePreset(preset,{...catalog,maxTemp:20}).available).toBe(false);
});
it('returns an independent trip draft without changing preset data',()=>{
 const preset=outfitPresets[0]!;const draft=presetTrip(preset);draft.low=-30;
 expect(presetTrip(preset).low).toBe(18);
});
it('supports refreshable outfit routes and rejects incomplete or malformed IDs',()=>{
 const route=parseRoute('#/outfits/sunny-country');expect(route).toMatchObject({name:'outfits',id:'sunny-country'});
 expect(routeHref(route)).toBe('#/outfits/sunny-country');
 for(const path of ['#/outfits/a/b','#/outfits/%3Cscript%3E'])expect(parseRoute(path).name).toBe('not-found');
});
it('provides independently calibrated markers for every figure and recommended body part',()=>{
 const allFigures=outfitPresets.flatMap(p=>[p.models.female,p.models.male]);
 expect(allFigures.every(f=>f.points.length===7)).toBe(true);
 const shapes=new Set(allFigures.map(f=>JSON.stringify(f.points)));
 expect(shapes.size).toBe(12);
 for(const preset of outfitPresets)for(const model of ['female','male'] as const){
  const worn=resolvePreset(preset,catalog).groups[0]!.items;
  for(const item of worn)expect(preset.models[model].points.some(p=>p.id===item.body)).toBe(true);
 }
});
