<script setup lang="ts">
import {ref,watch} from 'vue';
import type {ModelGender} from '../types';

const props=defineProps<{model:ModelGender;hasKit:boolean}>();
const emit=defineEmits<{prepare:[];navigate:[string]}>();
const imageFailed=ref(false);
watch(()=>props.model,()=>{imageFailed.value=false});
function follow(event:MouseEvent,page:string){
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
 event.preventDefault();
 if(page==='plan')emit('prepare');else emit('navigate',page);
}
</script>

<template>
 <section class="home-page" aria-labelledby="home-title">
  <div class="home-hero">
   <div class="home-copy">
    <h1 id="home-title" tabindex="-1">把装备准备好，<br/><span>再出发。</span></h1>
    <p class="home-description">了解这次该带什么。<br/>用好已有的，补齐缺少的。</p>
    <div class="home-actions">
     <a class="primary" href="#/plan" @click="event=>follow(event,'plan')">准备这次徒步</a>
     <a v-if="hasKit" class="home-continue" href="#/checklist" @click="event=>follow(event,'result')">继续准备清单</a>
    </div>
    <p class="home-boundary">普通步道装备参考 · 单日及 2–3 日行程</p>
   </div>
   <figure class="home-figure">
    <img v-if="!imageFailed" :src="model==='male'?'/images/hiker-male.png':'/images/hiker-sketch.png'" width="1024" height="1536" fetchpriority="high" decoding="async" alt="徒步者全身素描，穿搭仅作装备示意" @error="imageFailed=true"/>
    <div v-else class="home-image-fallback"><p>从了解装备，开始准备这次徒步。</p></div>
    <figcaption>行进穿搭示意，按天气与体感调整。</figcaption>
   </figure>
  </div>
  <nav class="home-paths" aria-label="探索山行指南">
   <a href="#/encyclopedia" @click="event=>follow(event,'encyclopedia')"><div><h2>认识每一件装备</h2><p>从头到脚，了解用途与选购差异。</p></div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>
   <a href="#/outfits" @click="event=>follow(event,'outfits')"><div><h2>看看整套怎么搭</h2><p>参考常见场景，再按自己的行程调整。</p></div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>
  </nav>
 </section>
</template>
