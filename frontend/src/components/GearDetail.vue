<script setup lang="ts">
import {computed} from 'vue';
import GearIcon from './GearIcon.vue';
import SubtypeComparison from './SubtypeComparison.vue';
import TripGearAdvice from './TripGearAdvice.vue';
import {textBlocks,publicSubtypes} from '../encyclopedia';
import {findDetail,gearDestination} from '../browse';
import type {Article,TripGearContext} from '../types';
const props=defineProps<{article:Article;articles:Article[];subtype?:string;tripContext?:TripGearContext}>();
const emit=defineEmits<{navigate:[string]}>();
const detail=computed(()=>findDetail(props.articles,props.article.id,props.subtype));
const selected=computed(()=>detail.value?.item.subtype||publicSubtypes(props.article).find(t=>t.id===props.subtype));
const name=computed(()=>selected.value?.name||detail.value?.item.name||props.article.name);
const summary=computed(()=>selected.value?.suitable||props.article.intro);
const sections=[{key:'usage',label:'使用时机'},{key:'types',label:'款式补充'},{key:'selection',label:'选择与检查'},{key:'pairing',label:'搭配与替代'},{key:'mistakes',label:'常见误区'}] as const;
const related=computed(()=>(props.article.compareWith||[]).map(id=>props.articles.find(a=>a.id===id&&a.published&&a.id!==props.article.id)).filter((a):a is Article=>!!a).map(a=>({name:findDetail(props.articles,a.id)?.item.name||a.name,href:gearDestination(props.articles,a.id)})));
function follow(event:MouseEvent,href:string){
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
 event.preventDefault();emit('navigate',href);
}
const sources=computed(()=>[...new Set([props.article.source,...(selected.value?[selected.value]:publicSubtypes(props.article)).map(t=>t.source)])].filter(s=>s.startsWith('https://')));
function sourceLabel(source:string){try{return new URL(source).hostname.replace(/^www\./,'')}catch{return '参考资料'}}
</script>
<template>
 <div class="reading-page selection-guide">
  <header class="reading-heading"><div><h2 id="gear-dialog-title" tabindex="-1">{{name}}</h2><p class="reading-intro">{{summary}}</p></div><GearIcon :id="article.id" class="reading-icon"/></header>
  <TripGearAdvice v-if="tripContext?.item.id===article.id" :context="tripContext" :article="article" :subtype="selected"/>
  <section v-if="selected" :id="'type-'+article.id+'-'+selected.id" class="garment-selection" tabindex="-1" aria-label="选购信息"><dl class="gear-facts"><div><dt>优势</dt><dd>{{selected.advantages}}</dd></div><div><dt>局限</dt><dd>{{selected.limitations}}</dd></div><div><dt>选购要点</dt><dd>{{selected.selection}}</dd></div></dl></section>
  <section v-else-if="publicSubtypes(article).length" class="type-section" aria-label="款式差异"><h2>款式怎么选</h2><SubtypeComparison :article="article"/></section>
  <section v-if="article.components?.length" class="supply-components" aria-label="配套准备"><h2>{{publicSubtypes(article).length?'配套准备':'选购与准备'}}</h2><dl><div v-for="component in article.components" :key="component.name"><dt>{{component.name}}</dt><dd>{{component.detail}}</dd></div></dl></section>
  <details class="further-reading"><summary>进一步了解</summary><article class="reading-content"><section v-for="s in sections" :key="s.key"><h2>{{s.label}}</h2><template v-for="(block,index) in textBlocks(article[s.key])" :key="index"><p v-if="block.kind==='paragraph'">{{block.text}}</p><ul v-else><li v-for="(item,i) in block.items" :key="i">{{item}}</li></ul></template></section><section v-if="related.length" class="related-guides"><h2>相关装备</h2><ul><li v-for="link in related" :key="link.href"><a :href="link.href" @click="event=>follow(event,link.href)">{{link.name}}</a></li></ul></section></article></details>
  <details class="guide-sources"><summary>参考资料 · {{article.updated}}</summary><ul><li v-for="source in sources" :key="source"><a :href="source" target="_blank" rel="noopener noreferrer">{{sourceLabel(source)}} · {{source.split('/').filter(Boolean).pop()?.replace('.html','').replaceAll('-',' ')}} ↗</a></li></ul><p>选型参考，需结合实际路线与使用条件。</p></details>
 </div>
</template>
