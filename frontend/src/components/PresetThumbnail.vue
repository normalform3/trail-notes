<script setup lang="ts">
import {ref,watch} from 'vue';
const props=defineProps<{src:string;alt:string}>();
const failed=ref(false);
watch(()=>props.src,()=>{failed.value=false});
</script>
<template><div class="preset-thumbnail"><img v-if="!failed" :src="src" :alt="alt" width="1024" height="1536" loading="lazy" decoding="async" @error="failed=true"/><span v-else>穿搭图暂不可用<br/>点击阅读方案</span></div></template>
