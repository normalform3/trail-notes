<script setup lang="ts">
import GearIcon from './GearIcon.vue';
import type {PresetDisplayItem} from '../presetSections';
defineProps<{item:PresetDisplayItem;highlighted?:boolean}>();
defineEmits<{open:[string]}>();
</script>
<template><article :id="'preset-gear-'+item.id" class="kit-item preset-gear-item" :class="{'is-highlighted':highlighted}" tabindex="-1"><GearIcon :id="item.id"/><div class="kit-copy"><span class="tag">{{item.priority}}</span><button class="item-title" :data-guide-trigger="'preset-'+item.id" @click="$emit('open',item.id)">{{item.name}} ↗</button><div v-for="use in item.uses" :key="use.role" class="preset-gear-use"><strong>{{use.role}}</strong><p v-for="reason in use.reasons" :key="reason">{{reason}}</p></div></div></article></template>
