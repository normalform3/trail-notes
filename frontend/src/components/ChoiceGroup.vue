<script setup lang="ts">
type Value=string|number|boolean;
defineProps<{modelValue:Value;name:string;legend:string;options:{value:Value;label:string;description?:string}[]}>();
const emit=defineEmits<{ 'update:modelValue':[Value] }>();
</script>
<template><fieldset class="choice-group"><legend>{{legend}}</legend><div class="choice-options"><label v-for="option in options" :key="String(option.value)" class="choice-card" :class="{selected:modelValue===option.value}"><input type="radio" :name="name" :value="String(option.value)" :checked="modelValue===option.value" @change="emit('update:modelValue',option.value)"/><span><strong>{{option.label}}</strong><small v-if="option.description">{{option.description}}</small></span></label></div></fieldset></template>
