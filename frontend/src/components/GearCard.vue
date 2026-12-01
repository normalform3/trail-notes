<script setup lang="ts">
import GearIcon from './GearIcon.vue';
const props=defineProps<{name:string;summary:string;iconId:string;href:string;path?:string}>();
const emit=defineEmits<{navigate:[string]}>();
function open(event:MouseEvent){if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();emit('navigate',props.href)}
</script>
<template><a class="article-card" :href="href" @click="open"><GearIcon :id="iconId" class="card-gear"/><div class="card-copy"><span v-if="path" class="card-meta">{{path}}</span><h3>{{name}}</h3><p>{{summary}}</p></div><svg class="card-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a></template>
