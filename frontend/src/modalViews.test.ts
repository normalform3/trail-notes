import {createSSRApp} from 'vue';
import {renderToString,type SSRContext} from 'vue/server-renderer';
import {expect,it} from 'vitest';
import EquipmentExplorer from './components/EquipmentExplorer.vue';
import CategoryPanel from './components/CategoryPanel.vue';
import GearDetail from './components/GearDetail.vue';
import GuideDialog from './components/GuideDialog.vue';
import {browseCategories} from './browse';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Catalog} from './types';
const articles=(raw as Catalog).articles;
it('keeps the body explorer and category introduction together in one surface',async()=>{
 const html=await renderToString(createSSRApp(EquipmentExplorer,{articles,selected:'torso',categoryId:'insulation',search:'',system:'全部'}));
 expect(html).toContain('身体部位装备入口');expect(html).toContain('保暖层');expect(html).toContain('羽绒保暖衣');
 expect(html).toContain('返回上身装备');expect(html).not.toContain('category-page');
});
it('offers a subtype even in a one-item category without automatic detail opening',async()=>{
 const category=browseCategories(articles).find(c=>c.id==='outer-layer')!;
 const html=await renderToString(createSSRApp(CategoryPanel,{category}));
 expect(html).toContain('防护外层');expect(html).toContain('防水冲锋衣');expect(html).toContain('#/gear/shell');
});
it('renders reusable detail content without page navigation or a footer back button',async()=>{
 const article=articles.find(a=>a.id==='insulated-jacket')!;
 const html=await renderToString(createSSRApp(GearDetail,{article,articles,subtype:'down'}));
 expect(html).toContain('id="gear-dialog-title"');expect(html).toContain('羽绒保暖衣');expect(html).toContain('选购要点');
 expect(html).not.toContain('browse-breadcrumbs');expect(html).not.toContain('guide-return');expect(html).not.toContain('<h1');
});
it('uses one accessible native dialog with a persistent close control',async()=>{
 const context:SSRContext={};
 await renderToString(createSSRApp(GuideDialog,{open:true,viewKey:'down'}),context);
 const html=context.teleports?.body||'';
 expect(html).toContain('<dialog');expect(html).toContain('aria-labelledby="gear-dialog-title"');
 expect(html).toContain('关闭装备详情');expect(html).toContain('dialog-scroll');
});
it('honors an explicit published subtype even when the browse entry represents the whole article',async()=>{
 const article=articles.find(a=>a.id==='pad')!;
 const html=await renderToString(createSSRApp(GearDetail,{article,articles,subtype:'self-inflating'}));
 expect(html).toContain('<h2 id="gear-dialog-title" tabindex="-1">自充气睡垫</h2>');
 expect(html).not.toContain('type-comparison');
});
