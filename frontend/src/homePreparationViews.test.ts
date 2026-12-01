import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {expect,it} from 'vitest';
import HomePage from './components/HomePage.vue';
import KitPanel from './components/KitPanel.vue';
import GearDetail from './components/GearDetail.vue';
import raw from '../../backend/src/main/resources/catalog.json';
import type {Catalog,Item,Result,Trip} from './types';
const articles=(raw as Catalog).articles;
const trip:Trip={days:1,stay:'none',low:10,high:22,scene:'mountain',surface:'rock',wind:'light',rain:'none',sun:'normal',effort:'normal',comfort:'normal',cook:false};
const item:Item={id:'shoes',name:'徒步鞋',body:'feet',system:'穿着',groups:['行进时穿'],priority:'基础建议',reasons:['保留后端返回的推荐理由']};
const result:Result={status:'supported',version:'test',message:'参考',trip,items:[item,{...item,id:'pants',name:'裤子',body:'legs'}]};
it('offers real home destinations and a saved-kit continuation only when available',async()=>{
 const html=await renderToString(createSSRApp(HomePage,{model:'female',hasKit:false}));
 expect(html).toContain('把装备准备好');
 for(const href of ['#/plan','#/encyclopedia','#/outfits'])expect(html).toContain('href="'+href+'"');
 expect(html).not.toContain('继续准备清单');
 const saved=await renderToString(createSSRApp(HomePage,{model:'male',hasKit:true}));
 expect(saved).toContain('继续准备清单');expect(saved).toContain('href="#/checklist"');
});
it('distinguishes ownership and missing equipment from packing without preselecting purchases',async()=>{
 const html=await renderToString(createSSRApp(KitPanel,{result,checked:[],availability:{shoes:'owned'},selectedTypes:{},articles,model:'female',activeGroup:'行进时穿',blocked:false}));
 expect(html).toContain('已有可用');expect(html).toContain('待补齐');expect(html).toContain('待确认');
 expect(html).toContain('装包进度');expect(html).toContain('购买或借用');
 expect(html.replace(/<[^>]+>/g,'')).toContain('已有情况：徒步鞋');
});
it('relates detail advice to the saved trip only when the recommendation matches that article',async()=>{
 const article=articles.find(a=>a.id==='shoes')!;
 const plain=await renderToString(createSSRApp(GearDetail,{article,articles,subtype:'low-hiking'}));
 expect(plain).not.toContain('为什么列入本次清单');
 const contextual=await renderToString(createSSRApp(GearDetail,{article,articles,subtype:'low-hiking',tripContext:{trip,item}}));
 expect(contextual).toContain('为什么列入本次清单');expect(contextual).toContain('碎石路面');
 expect(contextual).toContain(item.reasons[0]);expect(contextual).toContain('先检查已有装备');
 const mismatch=await renderToString(createSSRApp(GearDetail,{article,articles,tripContext:{trip,item:{...item,id:'pants'}}}));
 expect(mismatch).not.toContain('为什么列入本次清单');
});
