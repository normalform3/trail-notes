import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {expect,it} from 'vitest';
import GearDetail from './components/GearDetail.vue';
import KitItem from './components/KitItem.vue';
import EquipmentExplorer from './components/EquipmentExplorer.vue';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Catalog,Item} from './types';
const catalog=raw as Catalog;
const pants=catalog.articles.find(a=>a.id==='pants')!;
const item:Item={id:'pants',name:'徒步长裤',body:'legs',system:'穿着',groups:['行进时穿'],priority:'基础建议',reasons:['行进覆盖']};
it('shows practical subtype comparisons before collapsed legacy reading',async()=>{
 const html=await renderToString(createSSRApp(GearDetail,{article:pants,articles:catalog.articles,subtype:'softshell',returnLabel:'返回行进裤装'}));
 expect(html).toContain('软壳裤');expect(html).toContain('偏凉、有风');expect(html).toContain('局限');
 expect(html.indexOf('软壳裤')).toBeLessThan(html.indexOf('进一步了解'));
 expect(html).toContain('type-pants-softshell');expect(html).not.toContain('type-permalink');
 expect(html).not.toContain('reading-index');
});
it('renders explicit unselected and persisted selected type, with no choice for complementary-only supplies',async()=>{
 let html=await renderToString(createSSRApp(KitItem,{item,article:pants,checked:false}));
 expect(html).toContain('待选类型');expect(html).toContain('软壳裤');
 html=await renderToString(createSSRApp(KitItem,{item,article:pants,checked:true,choice:{id:'softshell',name:'软壳裤'}}));
 expect(html).toContain('软壳裤');expect(html).toContain('取消选择');
 const water=catalog.articles.find(a=>a.id==='water')!;
 html=await renderToString(createSSRApp(KitItem,{item:{...item,id:'water'},article:water,checked:false}));
 expect(html).not.toContain('class="type-picker"');expect(html).toContain('class="availability-picker"');expect(html).toContain('饮水容器');
});
it('removes repeated instructions from the explorer while keeping search and body controls',async()=>{
 const html=await renderToString(createSSRApp(EquipmentExplorer,{articles:catalog.articles,selected:'legs',search:'软壳裤',system:'全部'}));
 expect(html).not.toContain('从头到脚，也照顾');expect(html).not.toContain('装备没有唯一答案');
 expect(html).toContain('#/gear/pants?type=softshell');
});
