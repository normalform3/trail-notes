<script setup lang="ts">
import {partName,type BrowseCategory} from '../browse';
import GearCard from './GearCard.vue';
defineProps<{category:BrowseCategory;inDialog?:boolean}>();
defineEmits<{back:[];navigate:[string]}>();
</script>
<template>
 <section class="category-panel">
  <button v-if="!inDialog" class="text-button panel-back" @click="$emit('back')">← 返回{{partName(category.body)}}装备</button>
  <header class="category-heading"><h2 :id="inDialog?'gear-dialog-title':'category-panel-title'" tabindex="-1">{{category.name}}</h2><p>{{category.summary}}</p></header>
  <div class="category-items"><GearCard v-for="item in category.items" :key="item.id" :name="item.name" :summary="item.summary" :icon-id="item.article.id" :href="item.href" @navigate="href=>$emit('navigate',href)"/></div>
 </section>
</template>
