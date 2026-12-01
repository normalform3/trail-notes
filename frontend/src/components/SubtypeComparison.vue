<script setup lang="ts">
import {publicSubtypes} from '../encyclopedia';
import type {Article} from '../types';
defineProps<{article:Article}>();
</script>
<template>
 <div class="type-comparison">
  <section v-for="type in publicSubtypes(article)" :key="type.id" :id="'type-'+article.id+'-'+type.id" class="type-column" tabindex="-1">
   <h3>{{type.name}}</h3><dl><div><dt>适合</dt><dd>{{type.suitable}}</dd></div><div><dt>优势</dt><dd>{{type.advantages}}</dd></div><div><dt>局限</dt><dd>{{type.limitations}}</dd></div><div><dt>选购要点</dt><dd>{{type.selection}}</dd></div></dl>
  </section>
 </div>
</template>
