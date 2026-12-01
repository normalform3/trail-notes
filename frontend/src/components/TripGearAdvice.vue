<script setup lang="ts">
import {computed} from 'vue';
import {getTripAdvice} from '../tripAdvice';
import type {Article,Subtype,TripGearContext} from '../types';
const props=defineProps<{context:TripGearContext;article:Article;subtype?:Subtype}>();
const advice=computed(()=>getTripAdvice(props.context.trip,props.context.item,props.article,props.subtype));
</script>

<template>
 <section class="trip-gear-advice" aria-label="本次行程选购参考">
  <header><h3>结合这次行程选择</h3><p>{{advice.summary}}</p></header>
  <details class="trip-condition-details"><summary>查看本次出行条件</summary><ul><li v-for="condition in advice.conditions" :key="condition">{{condition}}</li></ul><p>使用这份清单生成时的条件；修改行程后，请重新生成。</p></details>
  <div class="trip-advice-section"><h3>为什么列入本次清单</h3><ul><li v-for="reason in advice.reasons" :key="reason">{{reason}}</li></ul></div>
  <div class="trip-advice-section"><h3>这次选购重点看</h3><ul><li v-for="check in advice.checks" :key="check">{{check}}</li></ul></div>
  <div class="trip-reuse"><h3>先检查已有装备</h3><p>{{advice.reuse}}</p></div>
 </section>
</template>
