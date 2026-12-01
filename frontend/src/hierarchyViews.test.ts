import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {expect,it} from 'vitest';
import EquipmentExplorer from './components/EquipmentExplorer.vue';
import CategoryPanel from './components/CategoryPanel.vue';
import GearDetail from './components/GearDetail.vue';
import KitItem from './components/KitItem.vue';
import {browseCategories} from './browse';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Catalog,Item} from './types';
const articles=(raw as Catalog).articles;
it('shows purposes on the body overview without leaking the next level',async()=>{
 const html=await renderToString(createSSRApp(EquipmentExplorer,{articles,selected:'torso',search:'',system:'全部'}));
 expect(html).toContain('保暖层');expect(html).toContain('#/category/insulation');
 expect(html).not.toContain('羽绒保暖衣');expect(html).not.toContain('card-types');expect(html).not.toContain('抓绒保暖层');
});
it('shows concrete garments with real detail destinations on the category page',async()=>{
 const category=browseCategories(articles).find(c=>c.id==='insulation')!;
 const html=await renderToString(createSSRApp(CategoryPanel,{category}));
 for(const name of ['抓绒衣','羽绒保暖衣','化纤填充保暖衣'])expect(html).toContain(name);
 expect(html).toContain('#/gear/insulated-jacket?type=down');expect(html).toContain('返回上身装备');
 expect(html).not.toContain('查看此类别');expect(html).not.toContain('选购要点');
});
it('renders only the chosen garment with no self-link or sibling comparison wall',async()=>{
 const article=articles.find(a=>a.id==='insulated-jacket')!;
 const html=await renderToString(createSSRApp(GearDetail,{article,articles,subtype:'down',}));
 expect(html).toContain('<h2 id="gear-dialog-title" tabindex="-1">羽绒保暖衣</h2>');
 expect(html).toContain('优势');expect(html).toContain('选购要点');
 expect(html).not.toContain('查看此类型');expect(html).not.toContain('type-permalink');
 expect(html).not.toContain('purpose-comparison');expect(html).not.toContain('reading-index');
});
it('keeps checklist selection but takes the full explanation to the shared dialog',async()=>{
 const article=articles.find(a=>a.id==='pants')!;
 const item:Item={id:article.id,name:article.name,body:article.body,system:article.system,groups:['行进时穿'],priority:'基础建议',reasons:['覆盖']};
 const html=await renderToString(createSSRApp(KitItem,{item,article,checked:false}));
 expect(html).toContain('待选类型');expect(html).toContain('了解类型差异');
 expect(html).not.toContain('type-comparison');expect(html).not.toContain('查看此类型');
});
it('keeps published editorial references as useful links within further reading',async()=>{
 const article=articles.find(a=>a.id==='fleece')!;
 const html=await renderToString(createSSRApp(GearDetail,{article,articles,}));
 const further=html.slice(html.indexOf('class="further-reading"'));
 expect(further).toContain('related-guides');expect(further).toContain('href="#/category/insulation"');
 const hidden=articles.map(a=>a.id==='insulated-jacket'?{...a,published:false}:a);
 const safe=await renderToString(createSSRApp(GearDetail,{article,articles:hidden,}));
 expect(safe.slice(safe.indexOf('class="further-reading"'))).not.toContain('停步保暖衣');
});
it('keeps a legacy active filter visible and removable instead of silently hiding gear',async()=>{
 const html=await renderToString(createSSRApp(EquipmentExplorer,{articles,selected:'none',search:'',system:'饮食饮水'}));
 expect(html).toContain('清除饮食饮水筛选');
});
