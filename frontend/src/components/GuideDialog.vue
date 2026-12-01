<script setup lang="ts">
import {ref,watch,nextTick,onMounted,onBeforeUnmount} from 'vue';
const props=defineProps<{open:boolean;viewKey:string;restoreFocus?:string;backLabel?:string;backgroundY?:number}>();
const emit=defineEmits<{close:[];back:[]}>();
const dialog=ref<HTMLDialogElement|null>(null),scroller=ref<HTMLElement|null>(null);
let unlock:(()=>void)|null=null;
let trigger:HTMLElement|null=null;
let backdropDown=false;
let restoreSelector='';
function lockScroll(){
 const body=document.body,y=props.backgroundY??window.scrollY;
 const keys=['position','top','left','right','width','overflow','paddingRight'] as const;
 const before=keys.map(key=>[key,body.style[key]] as const);
 const gap=window.innerWidth-document.documentElement.clientWidth;
 const padding=parseFloat(getComputedStyle(body).paddingRight)||0;
 Object.assign(body.style,{position:'fixed',top:-y+'px',left:'0',right:'0',width:'100%',overflow:'hidden',paddingRight:padding+gap+'px'});
 return ()=>{for(const [key,value] of before)body.style[key]=value;window.scrollTo({top:y,behavior:'instant'})};
}
function focusContent(){dialog.value?.querySelector<HTMLElement>('#gear-dialog-title')?.focus({preventScroll:true})}
function restore(){
 unlock?.();unlock=null;
 let target=trigger?.isConnected?trigger:null;
 if(!target&&restoreSelector){try{target=document.querySelector<HTMLElement>(restoreSelector)}catch{/* Invalid stale history selector: use the visible heading. */}}
 (target||document.querySelector<HTMLElement>('#category-panel-title, .explorer-heading h2, main h1'))?.focus({preventScroll:true});
 trigger=null;
}
async function sync(){
 await nextTick();
 if(props.open&&!dialog.value?.open&&dialog.value){
  trigger=document.activeElement instanceof HTMLElement&&document.activeElement!==document.body?document.activeElement:null;
  restoreSelector=props.restoreFocus||'';
  unlock=lockScroll();dialog.value.showModal();focusContent();
 }else if(!props.open){if(dialog.value?.open)dialog.value.close();if(unlock)restore()}
}
function outside(event:MouseEvent|PointerEvent){const r=dialog.value?.getBoundingClientRect();return r&& (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)}
function pointerDown(event:PointerEvent){backdropDown=event.target===dialog.value&&!!outside(event)}
function backdropClick(event:MouseEvent){if(backdropDown&&event.target===dialog.value&&outside(event))emit('close');backdropDown=false}
watch(()=>props.open,sync,{flush:'post'});
watch(()=>props.viewKey,async()=>{await nextTick();if(scroller.value)scroller.value.scrollTop=0;if(props.open)focusContent()},{flush:'post'});
onMounted(sync);
onBeforeUnmount(()=>{if(dialog.value?.open)dialog.value.close();if(unlock)restore()});
</script>
<template>
 <Teleport to="body">
  <dialog ref="dialog" class="gear-dialog" aria-labelledby="gear-dialog-title" aria-modal="true" @cancel.prevent="emit('close')" @close="open&&!dialog?.open&&emit('close')" @pointerdown="pointerDown" @click="backdropClick">
   <div class="dialog-toolbar"><button v-if="backLabel" class="text-button dialog-back" @click="emit('back')">← {{backLabel}}</button><button class="dialog-close" aria-label="关闭装备详情" @click="emit('close')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
   <div ref="scroller" class="dialog-scroll"><slot/></div>
  </dialog>
 </Teleport>
</template>
