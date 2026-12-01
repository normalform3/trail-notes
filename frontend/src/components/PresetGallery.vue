<script setup lang="ts">
import {outfitPresets,resolvePreset} from '../outfits';
import PresetThumbnail from './PresetThumbnail.vue';
import type {Catalog,ModelGender} from '../types';
defineProps<{catalog:Catalog|null;model:ModelGender}>();
const emit=defineEmits<{open:[string]}>();
function open(event:MouseEvent,id:string){if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();emit('open',id)}
</script>
<template>
<section id="outfit-presets" class="preset-gallery" aria-labelledby="preset-gallery-title">
 <header class="preset-gallery-heading"><div><h1 id="preset-gallery-title" tabindex="-1">场景装备</h1></div><p class="preset-editorial">6 套搭配示例</p></header>
 <div class="preset-grid">
  <a v-for="preset in outfitPresets" :key="preset.id" class="preset-card" :href="'#/outfits/'+preset.id" @click="event=>open(event,preset.id)">
   <PresetThumbnail :src="preset.models[model].src" :alt="preset.models[model].alt"/>
   <div class="preset-card-copy"><p class="preset-temperature">{{preset.trip.low}}–{{preset.trip.high}}<span> ℃ · 示例气温</span></p><h3>{{preset.title}}</h3><p class="preset-weather">{{preset.weather}}</p><p class="preset-scene">{{preset.sceneLabel}}</p><p class="preset-focus">{{preset.focus}}</p><span class="preset-card-action">{{catalog&&!resolvePreset(preset,catalog).available?'方案暂不可完整使用':'查看整套搭配'}} <span aria-hidden="true">↗</span></span></div>
  </a>
 </div>
 <p class="preset-gallery-note">气温仅用于描述示例场景，不是舒适或安全保证。请结合路线、风雨、活动强度和个人体感判断。</p>
</section>
</template>
