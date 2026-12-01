<script setup lang="ts">
import {computed} from 'vue';
import GearIcon from './GearIcon.vue';
import {publicSubtypes} from '../encyclopedia';
import {selectionChecks} from '../tripAdvice';
import type {Item,Article,Availability,Trip,TypeChoice} from '../types';
const props=defineProps<{item:Item;checked:boolean;highlighted?:boolean;readOnly?:boolean;article?:Article;choice?:TypeChoice;blocked?:boolean;availability?:Availability;trip?:Trip}>();
const emit=defineEmits<{toggle:[string];open:[string,string?];choose:[string,string];availability:[string,Availability|'unconfirmed']}>();
const variants=computed(()=>props.article?publicSubtypes(props.article):[]);
const tripCheck=computed(()=>props.trip&&props.article?selectionChecks(props.item.id,props.trip,props.article)[0]:undefined);
</script>
<template>
 <article class="kit-item" :class="{prepared:checked,'is-highlighted':highlighted}" tabindex="-1">
  <input v-if="!readOnly" type="checkbox" :disabled="blocked||availability==='missing'" :checked="checked" :aria-label="item.name+'已装包'" :title="availability==='missing'?'待补齐后，再确认装包':'确认已检查并装包'" @change="emit('toggle',item.id)"/>
  <GearIcon :id="item.id"/>
  <div class="kit-copy"><span class="tag">{{item.priority}}</span><button class="item-title" :data-guide-trigger="'title-'+item.id" @click="emit('open',item.id,choice?.id)">{{choice?.name||item.name}} ↗</button><span v-if="choice" class="chosen-purpose">{{item.name}}</span><p>{{item.reasons[0]}}</p>
   <div v-if="!readOnly" class="availability-picker"><label :for="'available-'+item.id">已有情况<span class="sr-only">：{{item.name}}</span></label><select :id="'available-'+item.id" :value="availability||'unconfirmed'" :disabled="blocked" @change="emit('availability',item.id,($event.target as HTMLSelectElement).value as Availability|'unconfirmed')"><option value="unconfirmed">待确认</option><option value="owned">已有可用</option><option value="missing">待补齐</option></select><span v-if="availability==='missing'" class="availability-hint">可购买或借用，补齐后再确认装包。</span></div>
   <p v-if="tripCheck" class="trip-selection-note"><span>本次选购提醒</span>{{tripCheck}}</p>
   <div v-if="variants.length&&!readOnly" class="type-picker"><label :for="'pick-'+item.id">{{choice?'更换类型':'选择类型'}}</label><select :id="'pick-'+item.id" :value="choice?.id||''" :disabled="blocked" @change="emit('choose',item.id,($event.target as HTMLSelectElement).value)"><option value="">{{choice?'取消选择':'待选类型'}}</option><option v-for="type in variants" :key="type.id" :value="type.id">{{type.name}}</option></select></div>
   <p v-else-if="choice&&!article" class="choice-offline">选型已保存在本地，目录恢复后可更换。</p>
   <button v-if="variants.length" class="text-button learn-types" :data-guide-trigger="'learn-'+item.id" @click="emit('open',item.id)">了解类型差异 →</button>
   <details v-if="article?.components?.length" class="kit-comparison"><summary>配套准备</summary><dl class="kit-components"><div v-for="component in article.components" :key="component.name"><dt>{{component.name}}</dt><dd>{{component.detail}}</dd></div></dl></details>
   <details v-if="item.reasons.length>1"><summary>更多推荐理由</summary><p v-for="r in item.reasons.slice(1)" :key="r">{{r}}</p></details>
  </div><span v-if="checked&&!readOnly" class="prepared-label">✓ 已装包</span>
 </article>
</template>
