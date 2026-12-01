<script setup lang="ts">
import {ref} from 'vue';
import ChoiceGroup from './ChoiceGroup.vue';
import type {Settings} from '../settings';
defineProps<{settings:Settings;hasKit:boolean}>();
const emit=defineEmits<{'update:settings':[Settings];reset:[];clear:[]}>();
const confirming=ref(false);
</script>
<template>
<section class="settings-page">
 <header class="page-heading"><h1 tabindex="-1">把指南调成你的习惯。</h1><p>选择你喜欢的展示方式。设置即时生效，仅保存在当前浏览器。</p></header>
 <section class="settings-section"><h2>人体模特</h2><p>装备百科和清单共用此选择，仅改变展示，不影响推荐。</p>
  <ChoiceGroup :model-value="settings.model" name="model" legend="模特形象" :options="[{value:'male',label:'男性'},{value:'female',label:'女性'}]" @update:model-value="value=>emit('update:settings',{...settings,model:value as Settings['model']})"/>
 </section>
 <section class="settings-section"><h2>阅读与显示</h2>
  <ChoiceGroup :model-value="settings.fontSize" name="font-size" legend="文字大小" :options="[{value:'standard',label:'标准'},{value:'large',label:'大字号'}]" @update:model-value="value=>emit('update:settings',{...settings,fontSize:value as Settings['fontSize']})"/>
  <label class="setting-toggle"><input type="checkbox" :checked="settings.reduceMotion" @change="emit('update:settings',{...settings,reduceMotion:($event.target as HTMLInputElement).checked})"/><span>减少动画<small>系统已开启减少动态效果时，网站也会遵从。</small></span></label>
  <button class="outline" @click="emit('reset')">恢复显示默认值</button>
 </section>
 <section class="settings-section"><h2>本地清单</h2><p>清单仅保存在此浏览器，不支持跨设备同步；清除网站数据后无法恢复。多人共用同一浏览器配置时会共用清单。单独清除清单会保留显示偏好。</p>
  <button v-if="!confirming" class="outline" @click="confirming=true">清除已保存清单</button>
  <p v-if="!hasKit" class="caption">当前没有可展示的清单；仍可清除浏览器中的历史记录。</p>
  <div v-if="confirming" class="clear-confirm" role="group" aria-label="确认清除清单"><p>确定清除清单、已有情况和所有装包勾选吗？此操作无法撤销。</p><div class="form-actions"><button class="outline" @click="confirming=false">取消</button><button class="primary" @click="emit('clear');confirming=false">确认清除清单</button></div></div>
 </section>
</section>
</template>
