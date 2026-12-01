<script setup lang="ts">
import {computed,ref,watch} from 'vue';
import type {FigureAsset} from '../types';
const props=withDefaults(defineProps<{selected:string;model?:'male'|'female';annotations?:Record<string,string[]>;asset?:FigureAsset}>(),{model:'female'});
const emit=defineEmits<{select:[string]}>();

// Coordinates share the image's 350 × 500 fitted canvas. Regions meet at
// clothing boundaries; the two hands/feet belong to one semantic button each.
const points=[
  {id:'head',x:183,y:18,lx:280,ly:14,label:'头部',regions:[
    '136,24 148,6 178,1 201,12 211,30 198,35 191,29 158,30 149,42 136,48 131,40'
  ]},
  {id:'face',x:187,y:48,lx:280,ly:72,label:'面部',regions:['149,32 191,29 202,42 196,60 179,70 157,63 145,48']},
  {id:'torso',x:146,y:140,lx:30,ly:133,label:'上身',regions:[
    '139,74 159,86 179,67 207,77 221,99 227,139 233,179 230,225 223,244 201,239 201,226 127,229 116,244 96,237 109,193 112,144 119,109'
  ]},
  {id:'hands',x:106,y:260,lx:28,ly:275,label:'手部',regions:[
    '96,237 116,244 119,263 114,281 105,289 91,280 84,264',
    '201,239 223,244 229,260 225,279 210,289 196,281 191,264'
  ]},
  {id:'legs',x:193,y:360,lx:283,ly:370,label:'腿部',regions:[
    '127,229 201,226 201,239 191,264 196,281 210,289 215,337 219,375 214,414 211,453 178,453 179,417 175,373 161,301 146,364 143,410 137,445 103,443 104,409 108,368 111,337 119,283 123,260 116,244'
  ]},
  {id:'feet',x:127,y:465,lx:30,ly:462,label:'足部',regions:[
    '103,443 137,445 139,465 133,483 107,490 82,486 80,474 93,458',
    '178,453 211,453 212,476 204,495 181,499 167,491 169,475'
  ]},
  {id:'back',x:235,y:150,lx:288,ly:160,label:'背负',regions:[
    '207,77 229,87 247,103 251,126 247,149 250,174 240,200 233,207 233,179 227,139 221,99'
  ]}
];
// The male asset shares the fitted canvas; its broader jacket and jaw need
// independent boundary adjustments. Keep neighbouring regions on the same seams.
const maleRegions:Record<string,string[]>={
 head:['136,24 148,6 178,1 201,12 211,30 198,35 189,28 155,29 145,40 136,45 131,40'],
 face:['145,40 155,29 189,28 198,35 202,42 195,63 179,72 155,63 143,49'],
 torso:['136,74 156,86 179,72 207,77 221,99 227,139 233,179 230,225 223,244 201,239 201,226 127,229 116,244 96,237 103,193 106,144 113,109']
};
function annotationHeight(names:string[]=[]){return 36+names.reduce((height,name)=>height+Math.ceil(name.length/7)*17+4,0)}
const imageFailed=ref(false);
const imageSrc=computed(()=>props.asset?.src||(props.model==='male'?'/images/hiker-male.png':'/images/hiker-sketch.png'));
watch(imageSrc,()=>{imageFailed.value=false});
const visiblePoints=computed(()=>(props.asset?.points||points).filter(p=>!props.annotations||props.annotations[p.id]?.length).map(p=>({...p,regions:!props.asset&&props.model==='male'?(maleRegions[p.id]||p.regions):p.regions})));
</script>
<template>
  <div class="body-map sketch-figure">
    <img v-if="!imageFailed" :src="imageSrc" @error="imageFailed=true" width="1024" height="1536" :alt="asset?.alt||(model==='male'?'男性':'女性')+'徒步者全身素描，穿搭仅作示意'"/>
    <div v-else class="figure-unavailable" role="status"><p>穿搭图暂时无法加载，仍可阅读下方装备说明。</p><button class="outline" @click="imageFailed=false">重试图片</button></div>
    <svg v-if="!imageFailed" viewBox="0 0 350 500" class="figure-overlay" aria-label="身体部位装备入口">
      <g v-for="p in visiblePoints" :key="p.id" class="figure-marker" :class="{'is-selected':selected===p.id}" role="button" tabindex="0" :aria-label="'查看'+p.label+'装备'" :aria-pressed="selected===p.id" @click="emit('select',p.id)" @keydown.enter.prevent="emit('select',p.id)" @keydown.space.prevent="emit('select',p.id)">
        <polygon v-for="(region,i) in p.regions" :key="'hit-'+i" class="figure-hit-area" :points="region"/>
        <polygon v-for="(region,i) in p.regions" :key="'shade-'+i" class="figure-selection" :points="region" aria-hidden="true"/>
        <path class="figure-leader" :d="`M${p.x} ${p.y} L${p.lx} ${p.ly-5}`"/>
        <circle class="figure-dot" :cx="p.x" :cy="p.y" r="5"/>
        <rect class="figure-label-hit" :x="p.lx-42" :y="p.ly-16" width="84" :height="annotations?annotationHeight(annotations[p.id]):44" rx="4"/>
        <text :x="p.lx" :y="p.ly+10" text-anchor="middle">{{p.label}}</text>
        <foreignObject v-if="annotations" :x="p.lx-42" :y="p.ly+16" width="84" :height="annotationHeight(annotations[p.id])-32" class="figure-annotation" aria-hidden="true"><div xmlns="http://www.w3.org/1999/xhtml" class="figure-equipment-names"><span v-for="name in annotations[p.id]" :key="name">{{name}}</span></div></foreignObject>
      </g>
    </svg>
  </div>
</template>
