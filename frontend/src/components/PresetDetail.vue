<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue';
import BodyMap from './BodyMap.vue';
import PresetGearItem from './PresetGearItem.vue';
import {presetSections} from '../presetSections';
import {resolvePreset} from '../outfits';
import {parts} from '../navigation';
import type {OutfitPreset,Catalog,ModelGender} from '../types';
const props=defineProps<{preset:OutfitPreset;catalog:Catalog|null;model:ModelGender;loading:boolean;blocked:boolean}>();
defineEmits<{back:[];open:[string];prepare:[];retry:[]}>();
const selected=ref(''),root=ref<HTMLElement|null>(null);
const resolved=computed(()=>resolvePreset(props.preset,props.loading?null:props.catalog));
const sections=computed(()=>presetSections(resolved.value.groups));
const annotations=computed(()=>{
 const labels:Record<string,string[]>=Object.create(null);
 for(const item of resolved.value.groups[0]?.items||[])if(parts.some(p=>p[0]===item.body)&&item.body!=='none')(labels[item.body]??=[]).push(item.name);
 return labels;
});
watch(()=>[props.preset.id,props.model],()=>{selected.value=''});
async function selectPart(part:string){
 selected.value=part;await nextTick();
 const item=root.value?.querySelector<HTMLElement>('.kit-item.is-highlighted');
 item?.scrollIntoView({block:'nearest',behavior:'instant'});item?.focus({preventScroll:true});
}
</script>
<template>
<article ref="root" class="preset-detail">
 <button class="text-button back-link" @click="$emit('back')">← 返回整套装备预设</button>
 <header class="preset-detail-heading"><div><h1 tabindex="-1">{{preset.title}}</h1><p class="preset-summary">{{preset.summary}}</p><p class="preset-conditions">{{preset.trip.low}}–{{preset.trip.high}} ℃ · {{preset.weather}} · {{preset.sceneLabel}}</p></div><div v-if="resolved.available" class="preset-prepare"><button class="primary" :disabled="blocked" @click="$emit('prepare')">按此场景准备</button><p>先核对出行条件，再生成个人清单。<br/>按当前规则计算的清单可能与此编辑示例不同。</p></div></header>
 <p class="preset-boundary">这是一套编辑参考示例，气温不代表装备性能、舒适或安全保证。图示只展示行进阶段，其余衣物与物资分组列出。</p>
 <div v-if="!resolved.available" class="empty" :aria-busy="loading"><h2>{{loading?'正在核对方案内容…':!catalog?'暂时无法读取方案内容':'这套方案暂不可完整使用'}}</h2><p>{{loading?'正在加载关联的装备百科。':!catalog?'装备目录加载失败，请重新连接后查看。':'引用装备可能已调整或下架，或示例条件超出当前内容范围。请查看百科或使用出行表单重新准备。'}}</p><button v-if="!loading" class="outline" @click="$emit('retry')">重新加载</button></div>
 <div v-else class="preset-detail-layout">
  <aside class="outfit-figure preset-detail-figure"><h2>行进时，这样穿。</h2><div class="outfit-stage"><BodyMap :model="model" :asset="preset.models[model]" :annotations="annotations" :selected="selected" @select="selectPart"/><div class="outfit-part-links" role="group" aria-label="按部位查看预设装备"><button v-for="(names,part) in annotations" :key="part" :aria-pressed="selected===part" :class="{chosen:selected===part}" @click="selectPart(String(part))"><strong>{{parts.find(p=>p[0]===part)?.[1]||part}}</strong><span>{{names.join('、')}}</span></button></div></div><p class="figure-caption">{{model==='female'?'女性':'男性'}}模特 · 行进穿搭示意 <a href="#/settings">更换模特</a></p><p class="preset-figure-note">休息、备用与携带物资见装备分组；不表示全部同时穿戴。</p></aside>
  <div class="preset-equipment"><p class="preset-reading-note">从头到脚查看装备；每件装备分别注明使用时机。休息加穿与携带备用不表示同时穿戴。</p><section v-for="section in sections" :key="section.name" class="preset-gear-group"><h2>{{section.name}}</h2><template v-if="section.systems.length"><section v-for="system in section.systems" :key="system.name" class="preset-supply-system"><h3>{{system.name}}</h3><PresetGearItem v-for="item in system.items" :key="item.id" :item="item" @open="id=>$emit('open',id)"/></section></template><template v-else><PresetGearItem v-for="item in section.items" :key="item.id" :item="item" :highlighted="!!selected&&item.body===selected&&item.uses.some(u=>u.role==='行进穿搭')" @open="id=>$emit('open',id)"/></template></section></div>
 </div>
 <footer class="preset-sources"><h2>这套示例如何整理</h2><p>按衣层分工与基础出行准备原则组合，由本站编辑整理；来源不代表对本套温度或组合的背书。具体装备的选型与限制见各百科条目。</p><ul><li v-for="source in preset.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener noreferrer">{{source.title}} ↗</a></li></ul><p>整理于 {{preset.updated}} · 示例条件不包含技术攀登、冰雪活动、强风或大雨。</p></footer>
</article>
</template>
