import {expect,it} from 'vitest';
import {getTripAdvice,tripSummary} from './tripAdvice';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Catalog,Item,Trip} from './types';

const catalog=raw as Catalog;
const trip:Trip={days:1,stay:'none',low:10,high:22,scene:'mountain',surface:'earth',wind:'light',rain:'none',sun:'normal',effort:'normal',comfort:'normal',cook:false};
const article=(id:string)=>catalog.articles.find(a=>a.id===id)!;
const item=(id:string):Item=>({id,name:article(id).name,body:article(id).body,system:article(id).system,groups:['行进时穿'],priority:'基础建议',reasons:['来自已生成清单的真实理由']});
it('describes the saved trip without making a destination or weather inference',()=>{
 expect(tripSummary(trip)).toContain('单日往返');
 expect(tripSummary(trip)).toContain('10–22 ℃');
 expect(tripSummary({...trip,days:3,stay:'camp'})).toContain('3 日 · 自行露营');
});
it('keeps actual recommendation reasons and relates footwear selection to the road surface',()=>{
 const advice=getTripAdvice({...trip,surface:'rock'},item('shoes'),article('shoes'));
 expect(advice.reasons).toEqual(['来自已生成清单的真实理由']);
 expect(advice.checks.join(' ')).toContain('碎石');
 expect(advice.checks.join(' ')).toContain('试穿');
 expect(advice.conditions.join(' ')).toContain('有风');
 expect(advice.conditions.join(' ')).toContain('一般：持续行走');
});
it('changes rainwear guidance with the trip without removing the backup item',()=>{
 const dry=getTripAdvice(trip,item('shell'),article('shell'));
 const wet=getTripAdvice({...trip,rain:'light'},item('shell'),article('shell'));
 expect(dry.checks.join(' ')).toContain('预计无雨');
 expect(wet.checks.join(' ')).toContain('可能有雨');
 expect(wet.checks.join(' ')).toContain('防水');
 expect(dry.reasons).toEqual(wet.reasons);
 expect(dry.reuse).toContain('已有可靠雨衣');
});
it('uses actual camp packing needs and the selected subtype checks',()=>{
 const pack=article('pack');
 const subtype=pack.subtypes![0]!;
 const advice=getTripAdvice({...trip,days:2,stay:'camp'},item('pack'),pack,subtype);
 expect(advice.checks.join(' ')).toContain('露营');
 expect(advice.checks).toContain(subtype.selection);
});
it('supports unknown new articles using published selection content without invented rules',()=>{
 const custom={...article('pants'),id:'custom-gear',selection:'检查自己的物品。\n\n再确认细节。',pairing:'现有物品需核实用途。'};
 const advice=getTripAdvice(trip,{...item('pants'),id:'custom-gear'},custom);
 expect(advice.checks).toEqual(['检查自己的物品。']);
 expect(advice.reasons).toEqual(['来自已生成清单的真实理由']);
});
