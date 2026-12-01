import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {expect,it} from 'vitest';
import PresetGallery from './components/PresetGallery.vue';
import PresetDetail from './components/PresetDetail.vue';
import {outfitPresets} from './outfits';
import rawCatalog from '../../backend/src/main/resources/catalog.json';
import type {Catalog} from './types';
const catalog=rawCatalog as unknown as Catalog;
it('renders six independent cards and follows the model preference',async()=>{
 const html=await renderToString(createSSRApp(PresetGallery,{catalog,model:'female'}));
 expect((html.match(/class="preset-card"/g)||[]).length).toBe(6);
 for(const preset of outfitPresets){expect(html).toContain('#/outfits/'+preset.id);expect(html).toContain(preset.models.female.src)}
 expect(html).toContain('loading="lazy"');
});
it('renders a complete read-only outfit with a deliberate prefill action',async()=>{
 const html=await renderToString(createSSRApp(PresetDetail,{preset:outfitPresets[0],catalog,model:'male',loading:false,blocked:false}));
 expect(html).toContain('行进穿搭');expect(html).toContain('携带物资');
 expect(html).toContain('按此场景准备');expect(html).not.toContain('type="checkbox"');
 expect(html).toContain('sunny-country-male.png');
 expect(html).toContain('可能与此编辑示例不同');
});
it('does not present a partial full outfit or allow preparing it if gear is missing',async()=>{
 const html=await renderToString(createSSRApp(PresetDetail,{preset:outfitPresets[0],catalog:{...catalog,articles:[]},model:'female',loading:false,blocked:false}));
 expect(html).toContain('暂不可完整使用');expect(html).not.toContain('class="preset-equipment"');
 expect(html).not.toContain('按此场景准备');
});
it('offers retry when the catalog cannot be loaded',async()=>{
 const html=await renderToString(createSSRApp(PresetDetail,{preset:outfitPresets[0],catalog:null,model:'female',loading:false,blocked:false}));
 expect(html).toContain('重新加载');expect(html).not.toContain('class="preset-equipment"');
});
it('renders body sections with all usage explanations visible and each gear only once',async()=>{
 const preset={...outfitPresets[0]!,groups:outfitPresets[0]!.groups.map(g=>({...g,entries:[...g.entries]}))};
 preset.groups[0]!.entries.push({gear:'shell',style:'行进外层',reason:'行进测试理由',priority:'条件携带'});
 const html=await renderToString(createSSRApp(PresetDetail,{preset,catalog,model:'female',loading:false,blocked:false}));
 expect((html.match(/id="preset-gear-shell"/g)||[])).toHaveLength(1);
 expect(html).toContain('行进测试理由');expect(html).toContain('携带备用');
 const headers=[...html.matchAll(/<h2>(.*?)<\/h2>/g)].map(m=>m[1]);
 expect(headers.indexOf('头部')).toBeLessThan(headers.indexOf('上身'));
 expect(headers.indexOf('上身')).toBeLessThan(headers.indexOf('鞋袜'));
 expect(headers.indexOf('鞋袜')).toBeLessThan(headers.indexOf('其他物资'));
 expect(html).not.toContain('更多推荐理由');
});
