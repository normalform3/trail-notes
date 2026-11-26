<script setup lang="ts">import {gearPaths} from '../gearIcons';defineProps<{id:string}>();</script>
<template><svg class="gear-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="gearPaths[id]||'M14 15H50V55H14ZM24 15V8H40V15M22 34H42M22 42H37'"/></svg></template>
