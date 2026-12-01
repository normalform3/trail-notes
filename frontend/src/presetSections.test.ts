import {expect,it} from 'vitest';
import {presetSections} from './presetSections';
import type {Item} from './types';
const item=(id:string,body:string,system='穿着'):Item=>({id,name:id,body,system,groups:[],priority:'条件携带',reasons:[id+'说明']});
it('orders body sections and layers instead of following preset entry order',()=>{
 const sections=presetSections([{name:'行进穿搭',items:[item('shell','torso'),item('shoes','feet'),item('base','torso'),item('hat','head'),item('fleece','torso')]}]);
 expect(sections.map(s=>s.name)).toEqual(['头部','上身','鞋袜']);
 expect(sections[1]!.items.map(i=>i.id)).toEqual(['base','fleece','shell']);
});
it('merges the same gear once and retains each role and its explanation',()=>{
 const sections=presetSections([{name:'行进穿搭',items:[item('shell','torso')]},{name:'备用衣物',items:[{...item('shell','torso'),reasons:['备用说明']}]}]);
 const shell=sections[0]!.items[0]!;expect(sections[0]!.items).toHaveLength(1);
 expect(shell.uses).toEqual([{role:'行进穿搭',reasons:['shell说明']},{role:'携带备用',reasons:['备用说明']}]);
});
it('keeps carried headlamps out of the worn body section and orders supply systems',()=>{
 const sections=presetSections([{name:'携带物资',items:[item('tent','none','睡眠与庇护'),item('lamp','head','照明供电'),item('water','none','饮食饮水'),item('pack','back','背负'),item('drybag','back','背负')]}]);
 expect(sections.map(s=>s.name)).toEqual(['背负','其他物资']);
 expect(sections[0]!.items.map(i=>i.id)).toEqual(['pack','drybag']);
 expect(sections[1]!.systems.map(s=>s.name)).toEqual(['饮水食物','照明供电','睡眠庇护']);
 expect(presetSections([])).toEqual([]);
});
it('uses the strongest priority when one gear serves multiple roles',()=>{
 const sections=presetSections([{name:'行进穿搭',items:[{...item('shell','torso'),priority:'可选'}]},{name:'备用衣物',items:[{...item('shell','torso'),priority:'基础建议'}]}]);
 expect(sections[0]!.items[0]!.priority).toBe('基础建议');
});
