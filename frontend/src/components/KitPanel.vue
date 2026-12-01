<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue';
import OutfitChecklist from './OutfitChecklist.vue';
import KitItem from './KitItem.vue';
import {groups} from '../navigation';
import {preparationCounts,type PreparationView} from '../preparation';
import type {Article,Availability,GearAvailability,ModelGender,Result,TypeChoices} from '../types';

const props=defineProps<{result:Result;checked:string[];availability:GearAvailability;selectedTypes:TypeChoices;articles?:Article[];model:ModelGender;activeGroup:string;blocked:boolean}>();
const emit=defineEmits<{'update:activeGroup':[string];choose:[string,string];availability:[string,Availability|'unconfirmed'];toggle:[string];open:[string,string?]}>();
const view=ref<PreparationView>('all');
const root=ref<HTMLElement|null>(null);
let pendingFocus:{id:string;index:number;element:HTMLElement}|null=null;
const views=[{id:'all',name:'全部装备'},{id:'owned',name:'已有可用'},{id:'missing',name:'待补齐'},{id:'unconfirmed',name:'待确认'}] as const;
const counts=computed(()=>preparationCounts(props.result.items.map(item=>item.id),props.availability));
const visibleGroup=computed(()=>props.result.items.filter(item=>item.groups.includes(props.activeGroup)));
const filtered=computed(()=>props.result.items.filter(item=>view.value==='unconfirmed'?!props.availability[item.id]:props.availability[item.id]===view.value));
const preparedCount=computed(()=>props.result.items.filter(item=>props.checked.includes(item.id)).length);
const emptyMessage=computed(()=>view.value==='missing'?'当前没有标记为待补齐的装备。请继续确认已有情况，未确认不代表需要购买。':view.value==='owned'?'还没有确认已有可用的装备。可先检查家中的物品，再选择已有情况。':'每件装备的已有情况都已确认。');
function rememberFocus(id:string){
 const active=document.activeElement;
 if(view.value!=='all'&&active instanceof HTMLElement&&[ 'available-'+id,'pick-'+id ].includes(active.id))pendingFocus={id,index:filtered.value.findIndex(item=>item.id===id),element:active};
}
function choose(id:string,type:string){rememberFocus(id);emit('choose',id,type)}
function changeAvailability(id:string,status:Availability|'unconfirmed'){rememberFocus(id);emit('availability',id,status)}
watch(filtered,async items=>{
 const pending=pendingFocus;pendingFocus=null;
 if(!pending||items.some(item=>item.id===pending.id))return;
 await nextTick();
 // The selected row can disappear from a filtered list after the locked save.
 // Preserve keyboard continuity without stealing focus from a newer action.
 if(document.activeElement!==document.body&&document.activeElement!==pending.element)return;
 const next=items[Math.min(Math.max(0,pending.index),items.length-1)];
 const target=next?root.value?.querySelector<HTMLElement>('#available-'+next.id):root.value?.querySelector<HTMLElement>('.preparation-empty button');
 target?.focus({preventScroll:true});
});
async function moveGroup(group:string,direction:number){
 const next=groups[(groups.indexOf(group)+direction+groups.length)%groups.length]!;
 emit('update:activeGroup',next);
 await nextTick();document.getElementById('tab-'+groups.indexOf(next))?.focus();
}
</script>

<template>
 <section ref="root" class="kit-panel" aria-label="行程装备准备">
  <div class="preparation-heading"><div><h2>先看看，手边有什么。</h2><p>已有可用的先用，待补齐的再考虑购买或借用。</p></div><p class="preparation-distinction">确认已有情况后，出发前再逐项勾选装包。</p></div>
  <div class="preparation-views" role="group" aria-label="按装备已有情况查看">
   <button v-for="option in views" :key="option.id" :aria-pressed="view===option.id" :class="{chosen:view===option.id}" @click="view=option.id">{{option.name}} <span>{{counts[option.id]}}</span></button>
  </div>
  <div class="kit-progress"><strong>装包进度 {{preparedCount}} / {{result.items.length}}</strong><progress :value="preparedCount" :max="result.items.length" aria-label="装包进度"/></div>
  <template v-if="view==='all'">
   <div class="kit-tabs" role="tablist" aria-label="穿搭与物资">
    <button v-for="group in groups" :key="group" role="tab" :tabindex="activeGroup===group?0:-1" :aria-selected="activeGroup===group" :id="'tab-'+groups.indexOf(group)" aria-controls="kit-content" :class="{chosen:activeGroup===group}" @click="emit('update:activeGroup',group)" @keydown.right.prevent="moveGroup(group,1)" @keydown.left.prevent="moveGroup(group,-1)">{{group}} <small>{{result.items.filter(item=>item.groups.includes(group)).length}}</small></button>
   </div>
   <div id="kit-content" role="tabpanel" :aria-labelledby="'tab-'+groups.indexOf(activeGroup)">
    <OutfitChecklist :items="visibleGroup" :group="activeGroup" :model="model" :checked="checked" :articles="articles" :selected-types="selectedTypes" :availability="availability" :trip="result.trip" :blocked="blocked" @choose="(id,type)=>emit('choose',id,type)" @availability="(id,status)=>emit('availability',id,status)" @toggle="id=>emit('toggle',id)" @open="(id,type)=>emit('open',id,type)"/>
   </div>
  </template>
  <section v-else class="preparation-list" aria-live="polite" aria-label="按已有情况筛选的全部装备">
   <header><h3>{{views.find(option=>option.id===view)?.name}}</h3><p>包含本次清单所有穿搭与物资分组，同件装备只列一次。</p></header>
   <KitItem v-for="item in filtered" :key="item.id" :item="item" :article="articles?.find(article=>article.id===item.id&&article.published)" :choice="selectedTypes[item.id]" :availability="availability[item.id]" :trip="result.trip" :checked="checked.includes(item.id)" :blocked="blocked" @choose="choose" @availability="changeAvailability" @toggle="id=>emit('toggle',id)" @open="(id,type)=>emit('open',id,type)"/>
   <div v-if="!filtered.length" class="preparation-empty"><p>{{emptyMessage}}</p><button class="outline" @click="view=view==='missing'&&counts.unconfirmed?'unconfirmed':'all'">{{view==='missing'&&counts.unconfirmed?'确认其余装备':'查看全部装备'}}</button></div>
  </section>
 </section>
</template>
