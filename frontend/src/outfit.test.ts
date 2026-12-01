import {expect,it} from 'vitest';
import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import OutfitChecklist from './components/OutfitChecklist.vue';
import type {Item} from './types';
const items:Item[]=[{id:'base',name:'排汗内层',body:'torso',system:'衣物',groups:['行进时穿'],priority:'基础建议',reasons:['排汗']},{id:'sunglasses',name:'太阳镜',body:'face',system:'防晒与配件',groups:['行进时穿'],priority:'条件携带',reasons:['日晒']}];
it('shows every item and only labels recommended body parts',async()=>{
 const html=await renderToString(createSSRApp(OutfitChecklist,{items,group:'行进时穿',model:'male',checked:[]}));
 expect(html).toContain('排汗内层');expect(html).toContain('太阳镜');expect(html).toContain('hiker-male.png');
 expect(html).toContain('kit-item-base');expect(html).toContain('查看面部装备');
 expect(html).not.toContain('查看足部装备');
});
it('uses packing guidance instead of a body for carried supplies',async()=>{
 const html=await renderToString(createSSRApp(OutfitChecklist,{items:[],group:'携带物资',model:'female',checked:[]}));
 expect(html).toContain('装进背包');expect(html).not.toContain('figure-overlay');
});
it('distinguishes packed spare layers from clothing worn together',async()=>{
 const html=await renderToString(createSSRApp(OutfitChecklist,{items:[],group:'备用衣物',model:'female',checked:[]}));
 expect(html).toContain('携带备用');expect(html).toContain('hiker-sketch.png');
});
it('keeps custom body values in the list without treating object properties as groups',async()=>{
 const html=await renderToString(createSSRApp(OutfitChecklist,{items:[...items,{...items[0]!,id:'custom',body:'constructor',name:'自定义装备'}],group:'行进时穿',model:'male',checked:[]}));
 expect(html).toContain('自定义装备');expect(html).toContain('kit-item-custom');
});
