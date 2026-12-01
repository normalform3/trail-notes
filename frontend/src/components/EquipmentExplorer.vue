<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue';
import BodyMap from './BodyMap.vue';
import CategoryPanel from './CategoryPanel.vue';
import GearCard from './GearCard.vue';
import {articleFilters} from '../encyclopedia';
import {browseCategories,categoryHref,searchEquipment,partName} from '../browse';
import {parts} from '../navigation';
import type {Article} from '../types';
const props=defineProps<{articles:Article[];selected:string;search:string;system:string;model?:'male'|'female';categoryId?:string;loading?:boolean;loadError?:string}>();
defineEmits<{'update:selected':[string];'update:search':[string];'update:system':[string];navigate:[string];back:[];retry:[]}>();
const filters=computed(()=>articleFilters(props.articles,props.selected,props.system,props.search));
const categories=computed(()=>browseCategories(props.articles).filter(c=>c.body===props.selected).map(c=>({...c,items:c.items.filter(i=>filters.value.system==='全部'||i.article.system===filters.value.system)})).filter(c=>c.items.length));
const root=ref<HTMLElement|null>(null);
const activeCategory=computed(()=>browseCategories(props.articles).find(c=>c.id===props.categoryId));
watch(()=>props.categoryId,async id=>{if(id){await nextTick();root.value?.querySelector<HTMLElement>('#category-panel-title')?.focus({preventScroll:true})}});
const searching=computed(()=>!!props.search.trim());
const results=computed(()=>searchEquipment(props.articles,props.search,props.system));
const count=computed(()=>searching.value?results.value.length:categories.value.length);
</script>
<template>
 <section ref="root" class="equipment-explorer" aria-label="人体装备百科">
  <div class="figure-panel"><BodyMap :model="model" :selected="selected" @select="value=>$emit('update:selected',value)"/></div>
  <div class="explorer-browser">
   <div class="part-buttons" role="group" aria-label="身体部位"><button v-for="part in parts" :key="part[0]" :aria-pressed="selected===part[0]" :class="{chosen:selected===part[0]}" @click="$emit('update:selected',part[0])">{{part[1]}}</button></div>
   <div v-if="!categoryId" class="explorer-heading"><h2 tabindex="-1">{{searching?'搜索结果':partName(selected)==='其他物资'?'携带物资':partName(selected)+'装备'}}</h2><span class="result-count" role="status">{{count}} {{searching?'项':'类'}}</span></div>
   <label class="search-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input :value="search" type="search" placeholder="搜索装备，如抓绒衣、软壳裤" aria-label="搜索全部装备" @input="$emit('update:search',($event.target as HTMLInputElement).value)"/><button v-if="search" class="clear-search" aria-label="清空搜索" @click="$emit('update:search','')">×</button></label>
   <button v-if="system!=='全部'" class="active-filter" :aria-label="'清除'+system+'筛选'" @click="$emit('update:system','全部')">{{system}} <span aria-hidden="true">×</span></button>
   <CategoryPanel v-if="activeCategory" :category="activeCategory" @back="$emit('back')" @navigate="href=>$emit('navigate',href)"/>
   <div v-else-if="categoryId" class="panel-state" :aria-busy="loading"><button class="text-button panel-back" @click="$emit('back')">← 返回{{partName(selected)}}装备</button><h2 id="category-panel-title" tabindex="-1">{{loading?'正在加载分类…':loadError?'分类暂时无法加载':'这个分类暂时没有可用装备'}}</h2><p v-if="loadError" role="alert">{{loadError}}</p><button v-if="loadError" class="outline" @click="$emit('retry')">重新加载</button></div>
   <div v-else-if="loading||loadError" class="panel-state" :aria-busy="loading"><p>{{loading?'正在加载装备…':loadError}}</p><button v-if="loadError" class="outline" @click="$emit('retry')">重新加载</button></div>
   <div v-else class="explorer-cards">
    <template v-if="searching"><GearCard v-for="item in results" :key="item.id" :name="item.name" :summary="item.summary" :icon-id="item.article.id" :href="item.href" :path="partName(item.body)+' / '+item.categoryName" @navigate="href=>$emit('navigate',href)"/></template>
    <template v-else><GearCard v-for="category in categories" :key="category.id" :name="category.name" :summary="category.summary" :icon-id="category.iconId" :href="categoryHref(category)" @navigate="href=>$emit('navigate',href)"/></template>
   </div>
   <div v-if="!categoryId&&!loading&&!loadError&&!count" class="empty"><h3>{{searching?'没有找到相关装备':'这个部位暂时没有装备内容'}}</h3><p v-if="searching">换个关键词，或返回部位浏览。</p><button v-if="searching||system!=='全部'" class="outline" @click="$emit('update:search','');$emit('update:system','全部')">清除搜索与筛选</button></div>
  </div>
 </section>
</template>
