<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue';
import BodyMap from './BodyMap.vue';
import KitItem from './KitItem.vue';
import GearIcon from './GearIcon.vue';
import type {Item,Article,Availability,GearAvailability,Trip,TypeChoices} from '../types';
import {parts} from '../navigation';
const props=defineProps<{items:Item[];group:string;model:'male'|'female';checked:string[];articles?:Article[];selectedTypes?:TypeChoices;blocked?:boolean;availability?:GearAvailability;trip?:Trip}>();
defineEmits<{toggle:[string];open:[string,string?];choose:[string,string];availability:[string,Availability|'unconfirmed']}>();
const selected=ref('');
const root=ref<HTMLElement|null>(null);
const annotations=computed(()=>{
 const labels:Record<string,string[]>={};
 for(const item of props.items){if(item.body!=='none'&&parts.some(p=>p[0]===item.body))(labels[item.body]??=[]).push(item.name)}
 return labels;
});
const sections=computed(()=>props.group==='携带物资'?[...new Set(props.items.map(i=>i.system))]:[props.group]);
const guidance=computed(()=>props.group==='备用衣物'?'携带备用，不表示现在穿在身上。保持干燥，按需要替换。':props.group==='休息加穿'?'停下休息时按体感增减，不必把所有衣物同时穿上。':'对照身体部位查看穿搭，随天气、活动和体感调整。');
watch(()=>props.group,()=>{selected.value=''});
async function selectPart(part:string){
 selected.value=part;
 await nextTick();
 const item=root.value?.querySelector<HTMLElement>('.kit-item.is-highlighted');
 item?.scrollIntoView({block:'nearest',behavior:'instant'});
 item?.focus({preventScroll:true});
}
</script>
<template>
<div ref="root" class="outfit-layout" :class="{'supplies-layout':group==='携带物资'}">
 <aside v-if="group!=='携带物资'" class="outfit-figure">
  <p class="outfit-guidance">{{guidance}}</p>
  <div class="outfit-stage">
   <BodyMap :model="model" :selected="selected" :annotations="annotations" @select="selectPart"/>
   <div class="outfit-part-links" role="group" aria-label="按部位查看推荐装备"><button v-for="(names,part) in annotations" :key="part" :aria-pressed="selected===part" :class="{chosen:selected===part}" @click="selectPart(String(part))"><strong>{{parts.find(p=>p[0]===part)?.[1]||part}}</strong></button></div>
  </div>
  <a class="figure-settings" href="#/settings">显示设置</a>
 </aside>
 <aside v-else class="packing-guide"><GearIcon id="pack"/><h2>装进背包</h2><p>按用途逐项检查。</p></aside>
 <div class="outfit-items">
  <section v-for="section in sections" :key="section" class="kit-group">
   <h2>{{section}}<span v-if="group==='备用衣物'" class="section-hint">携带备用</span></h2>
   <KitItem v-for="item in items.filter(i=>group!=='携带物资'||i.system===section)" :id="'kit-item-'+item.id" :key="item.id" :item="item" :article="articles?.find(a=>a.id===item.id&&a.published)" :choice="selectedTypes?.[item.id]" :availability="availability?.[item.id]" :trip="trip" :blocked="blocked" :checked="checked.includes(item.id)" :highlighted="!!selected&&item.body===selected" @toggle="id=>$emit('toggle',id)" @open="(id,type)=>$emit('open',id,type)" @choose="(id,type)=>$emit('choose',id,type)" @availability="(id,status)=>$emit('availability',id,status)"/>
  </section>
  <p v-if="!items.length" class="empty">当前条件下，此分组暂无额外建议。</p>
 </div>
</div>
</template>
