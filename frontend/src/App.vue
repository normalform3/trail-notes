<script setup lang="ts">
import {ref,computed,onMounted,onUnmounted,watch,nextTick} from 'vue';
import PresetGallery from './components/PresetGallery.vue';
import PresetDetail from './components/PresetDetail.vue';
import {outfitPresets,presetTrip,resolvePreset} from './outfits';
import EquipmentExplorer from './components/EquipmentExplorer.vue';
import GearDetail from './components/GearDetail.vue';
import CategoryPanel from './components/CategoryPanel.vue';
import GuideDialog from './components/GuideDialog.vue';
import HomePage from './components/HomePage.vue';
import KitPanel from './components/KitPanel.vue';
import SettingsPage from './components/SettingsPage.vue';
import {defaultSettings,readSettings,saveSettings} from './settings';
import ChoiceGroup from './components/ChoiceGroup.vue';
import {reconcile,isSavedKit} from './storage';
import {parseRoute,routeHref} from './navigation';
import {normalizeEncyclopediaRoute,publicSubtypes} from './encyclopedia';
import {browseCategories,findDetail,gearDestination,bodyHref} from './browse';
import {resolveGuideView,modalDestination,newOverlayContext,readOverlayContext} from './guideOverlay';
import {readTypeChoices,saveTypeChange,reconcileTypes} from './selection';
import {createKitStorage,KIT_STORAGE_KEY} from './kitStorage';
import {readAvailability,reconcileAvailability,saveAvailabilityChange} from './preparation';
import {api} from './api';
import {refreshCatalog} from './catalog';
import type {Availability,Catalog,GearAvailability,Trip,Result,TypeChoices} from './types';

const settings=ref(defaultSettings());
const preparedPreset=ref('');
const kitConflict=ref(false);
let kitStorage:ReturnType<typeof createKitStorage>|null=null;
let hydratingKit=true;
const route=ref(parseRoute(location.hash));
const entryState=ref(history.state||{});
const catalog=ref<Catalog|null>(null),catalogLoading=ref(true),step=ref(0),loading=ref(false),error=ref(''),notice=ref('');
const result=ref<Result|null>(null),checked=ref<string[]>([]),changes=ref({added:[] as string[],removed:[] as string[]});
const selectedTypes=ref<TypeChoices>({});
const availability=ref<GearAvailability>({});
const kitEditing=ref(false);
const outfit=computed(()=>backgroundRoute.value.name==='outfits'?outfitPresets.find(p=>p.id===backgroundRoute.value.id):undefined);
const browse=computed(()=>browseCategories(catalog.value?.articles||[]));
const category=computed(()=>browse.value.find(c=>c.id===route.value.id));
const detail=computed(()=>findDetail(catalog.value?.articles||[],route.value.id,route.value.subtype));
const detailTitle=computed(()=>detail.value?(publicSubtypes(detail.value.article).find(t=>t.id===route.value.subtype)?.name||detail.value.item.name):undefined);
const guideView=computed(()=>resolveGuideView(route.value,entryState.value,catalog.value?.articles||[]));
const backgroundRoute=computed(()=>guideView.value.background);
const page=computed(()=>backgroundRoute.value.name==='checklist'?'result':backgroundRoute.value.name);
const detailTripContext=computed(()=>{
 if(backgroundRoute.value.name!=='checklist'||result.value?.status!=='supported')return undefined;
 const item=result.value.items.find(item=>item.id===detail.value?.article.id);
 return item?{trip:result.value.trip,item}:undefined;
});
const dialogClosing=ref(false);
const modalBack=computed(()=>guideView.value.context?.chooserHref&&route.value.name==='gear'?'返回类型列表':'');
const token=ref(''),editor=ref(''),adminVersion=ref('');
const trip=ref<Trip>({days:1,stay:'none',low:10,high:22,scene:'mountain',surface:'earth',wind:'light',rain:'none',sun:'normal',effort:'normal',comfort:'normal',cook:false});
const encyclopediaHref=ref(route.value.name==='encyclopedia'?routeHref(route.value):'#/encyclopedia');
const activeGroup=computed({get:()=>backgroundRoute.value.group,set:(group:string)=>updateQuery({group})});
watch(settings,value=>{
  document.documentElement.dataset.fontSize=value.fontSize;
  document.documentElement.dataset.reduceMotion=String(value.reduceMotion);
},{deep:true,immediate:true});
function updateSettings(value:typeof settings.value){
 settings.value=value;
 try{if(!saveSettings(localStorage,value))notice.value='浏览器未允许保存设置，当前会话仍可使用。'}catch{notice.value='浏览器未允许保存设置，当前会话仍可使用。'}
}
function resetSettings(){updateSettings(defaultSettings())}
async function clearKit(){
 const status=await kitStorage?.remove()||'unavailable';
 if(status==='conflict'){kitConflict.value=true;return}
 if(status==='unavailable'){notice.value='浏览器未允许清除已保存清单，请检查站点存储权限后重试。';return}
 result.value=null;checked.value=[];selectedTypes.value={};availability.value={};changes.value={added:[],removed:[]};
 notice.value='已清除清单与准备状态。显示偏好已保留。';
}

function focusMain(){document.getElementById('main-content')?.focus()}
function savePosition(){history.replaceState({...history.state,trailY:window.scrollY},'',location.href)}
async function settlePage(scroll=0,focus=true){
 await nextTick();
 if(guideView.value.modal)return;
 await new Promise<void>(resolve=>requestAnimationFrame(()=>{
  window.scrollTo({top:scroll,behavior:'instant'});
  if(focus)document.querySelector<HTMLElement>('main h1')?.focus({preventScroll:true});
  resolve();
 }));
}
function navigate(hash:string,extra:Record<string,unknown>={}) {
  savePosition();
  history.pushState({trailEntry:true,trailY:0,...extra},'',hash);
  entryState.value=history.state||{};
  route.value=parseRoute(hash);error.value='';notice.value='';
  if(route.value.name==='encyclopedia')encyclopediaHref.value=routeHref(route.value);
  return settlePage();
}
function applyRoute(hash:string,state:Record<string,unknown>,replace=false){
 history[replace?'replaceState':'pushState'](state,'',hash);
 entryState.value=history.state||{};route.value=parseRoute(hash);
 if(route.value.name==='encyclopedia')encyclopediaHref.value=routeHref(route.value);
}
function updateQuery(patch:Partial<typeof route.value>){
 const next={...backgroundRoute.value,...patch,name:backgroundRoute.value.name};
 if(patch.part!==undefined){next.name='encyclopedia';next.system='全部';}
 const normalized=normalizeEncyclopediaRoute(next,catalog.value?.articles??null);
 const state={...history.state,guideOverlay:undefined,panelBase:undefined,panelFrom:undefined};
 applyRoute(routeHref(normalized),state,patch.part===undefined);
}
let lastHandledHref=location.href;
function syncLocation(event?:Event){
 if(event?.type==='hashchange'&&lastHandledHref===location.href)return;
 lastHandledHref=location.href;
 const wasModal=guideView.value.modal;
 entryState.value=history.state||{};route.value=parseRoute(location.hash);
 if(route.value.name==='encyclopedia')encyclopediaHref.value=routeHref(route.value);
 if(guideView.value.modal){if(!catalogLoading.value)ensureModalEntry();return}
 dialogClosing.value=false;
 if(!wasModal){
  const href=location.href,focusTarget=history.state?.focusTarget;
  settlePage(history.state?.trailY||0,false).then(()=>{if(location.href===href&&!guideView.value.modal)restoreExplorerFocus(focusTarget)});
 }
}
function go(p:string){navigate(p==='encyclopedia'?encyclopediaHref.value:p==='result'?'#/checklist':'#/'+p)}
function start(){preparedPreset.value='';step.value=0;go('plan')}
function openPreset(id:string){navigate('#/outfits/'+id,{outfitReturn:location.hash||'#/outfits'})}
async function returnFromPreset(){
 const target=history.state?.outfitReturn;
 if(typeof target==='string'&&['encyclopedia','outfits'].includes(parseRoute(target).name)&&history.state?.trailEntry){history.back();return}
 await navigate('#/outfits');
}
function prepareOutfit(){
 const preset=outfit.value;
 if(kitConflict.value||catalogLoading.value||!preset||!resolvePreset(preset,catalog.value).available)return;
 trip.value=presetTrip(preset);preparedPreset.value=preset.title;step.value=0;go('plan');
}
function focusSelector(){
 const el=document.activeElement instanceof HTMLElement?document.activeElement:null;
 const trigger=el?.closest<HTMLElement>('[data-guide-trigger]');
 if(trigger)return '[data-guide-trigger='+JSON.stringify(trigger.dataset.guideTrigger)+']';
 const link=el?.closest<HTMLAnchorElement>('a[href]');
 return link?'a[href='+JSON.stringify(link.getAttribute('href'))+']':undefined;
}
function openGuide(href:string){
 const target=parseRoute(href);
 if(!['gear','category'].includes(target.name))return;
 const inDialog=guideView.value.modal;
 if(inDialog||target.name==='gear'||page.value!=='encyclopedia'){
  const normalized=modalDestination(catalog.value?.articles||[],href);
  const context=inDialog?(guideView.value.context||newOverlayContext(guideView.value.fallbackHref,0,{})):
   newOverlayContext(location.hash||'#/encyclopedia',window.scrollY,{panelBase:history.state?.panelBase,focusSelector:focusSelector()});
  if(parseRoute(normalized).name==='category')context.chooserHref=normalized;
  else if(inDialog&&route.value.name==='category')context.chooserHref=routeHref(route.value);
  if(!inDialog)savePosition();
  applyRoute(normalized,{trailEntry:true,guideOverlay:context},inDialog);
  return;
 }
 const base=typeof history.state?.panelBase==='string'?history.state.panelBase:routeHref(backgroundRoute.value);
 savePosition();
 history.replaceState({...history.state,focusTarget:focusSelector()},'',location.href);
 applyRoute(href,{trailEntry:true,trailY:window.scrollY,panelBase:base,panelFrom:location.hash||'#/encyclopedia'});
}
function open(id:string,subtype=''){
 return openGuide(gearDestination(catalog.value?.articles||[],id,subtype));
}
async function restoreExplorerFocus(selector?:unknown){
 await nextTick();
 let target:HTMLElement|null=null;
 if(typeof selector==='string'){try{target=document.querySelector<HTMLElement>(selector)}catch{/* Stale saved selector: focus the visible panel heading. */}}
 (target||document.querySelector<HTMLElement>('#category-panel-title, .explorer-heading h2, main h1'))?.focus({preventScroll:true});
}
function backCategory(){
 const base=typeof history.state?.panelBase==='string'?history.state.panelBase:bodyHref(backgroundRoute.value.part);
 if(history.state?.panelFrom===base){history.back();return}
 applyRoute(base,{trailEntry:true,trailY:window.scrollY},true);
 restoreExplorerFocus();
}
function ensureModalEntry(){
 if(!guideView.value.modal)return;
 const target=modalDestination(catalog.value?.articles||[],routeHref(route.value));
 let context=readOverlayContext(history.state?.guideOverlay);
 if(!context&&!catalog.value)return;
 if(!context){
  context=newOverlayContext(guideView.value.fallbackHref,0,{});
  history.replaceState({trailEntry:true,trailY:0},'',context.backgroundHref);
  history.pushState({trailEntry:true,guideOverlay:context},'',target);
 }else if(target!==location.hash)history.replaceState({...history.state,guideOverlay:context},'',target);
 if(entryState.value!==history.state)entryState.value=history.state||{};
 if(routeHref(route.value)!==target)route.value=parseRoute(target);
}
function closeDialog(){
 if(dialogClosing.value)return;
 const context=guideView.value.context;
 if(context?.ownsEntry){dialogClosing.value=true;history.back();return}
 applyRoute(guideView.value.fallbackHref,{trailEntry:true,trailY:0},true);
}
function backDialog(){const href=guideView.value.context?.chooserHref;if(href)openGuide(href)}
async function load(){catalogLoading.value=true;error.value='';try{await refreshCatalog(catalog,()=>api('/catalog'))}catch(e){error.value=(e as Error).message}finally{catalogLoading.value=false;if(guideView.value.modal)ensureModalEntry()}}
onMounted(async()=>{
  try{const loaded=readSettings(localStorage);settings.value=loaded.settings;if(loaded.error)notice.value='本地显示设置无法读取，已恢复默认值。'}catch{notice.value='浏览器未允许读取设置，当前使用默认显示。'}
  history.scrollRestoration='manual';
  window.addEventListener('popstate',syncLocation);window.addEventListener('hashchange',syncLocation);
  try{const locks=navigator.locks;kitStorage=createKitStorage(localStorage,locks?action=>locks.request(KIT_STORAGE_KEY,action):null);if(!locks)notice.value='此浏览器不支持跨页面安全保存，清单暂仅在本页使用。';const saved=JSON.parse(kitStorage.initialValue||'null');if(isSavedKit(saved)){result.value=saved.result;trip.value=saved.trip;selectedTypes.value=readTypeChoices(saved.selectedTypes);availability.value=readAvailability(saved.availability,saved.result.items.map(item=>item.id));checked.value=Array.isArray(saved.checked)?saved.checked.filter((id:string)=>saved.result.items.some((i:{id:string})=>i.id===id)&&availability.value[id]!=='missing'):[]}}catch{notice.value='本地记录无法读取，已使用新的出行表单。'}
  window.addEventListener('storage',onKitStorage);
  await nextTick();hydratingKit=false;
  await load();ensureModalEntry();settlePage(history.state?.trailY||0,false);
});
onUnmounted(()=>{window.removeEventListener('storage',onKitStorage);window.removeEventListener('popstate',syncLocation);window.removeEventListener('hashchange',syncLocation);history.scrollRestoration='auto'});
watch(()=>route.value.name,()=>{if(route.value.name!=='admin'){token.value='';editor.value='';adminVersion.value=''}});
function onKitStorage(event:StorageEvent){
 try{if(event.storageArea===localStorage&&kitStorage)kitConflict.value=kitStorage.observe(event.key,event.newValue)}catch{notice.value='浏览器未允许读取本地记录。'}
}
function reloadKit(){window.location.reload()}
watch([result,checked,selectedTypes,availability],async()=>{
 if(hydratingKit||kitConflict.value||!result.value)return;
 const status=await kitStorage?.write(JSON.stringify({trip:result.value.trip,result:result.value,checked:checked.value,selectedTypes:selectedTypes.value,availability:availability.value}))||'unavailable';
 if(status==='conflict')kitConflict.value=true;
 else if(status==='unavailable')notice.value='浏览器不支持或未允许保存，当前清单仍可使用。';
},{deep:true});
watch([route,catalog],()=>{
 if(!catalogLoading.value&&guideView.value.modal)ensureModalEntry();
 if(route.value.name==='encyclopedia'){
  const normalized=normalizeEncyclopediaRoute(route.value,catalog.value?.articles??null);
  if(normalized!==route.value)updateQuery({system:normalized.system});
 }
});
watch(()=>trip.value.days,d=>{trip.value.stay=d===1?'none':trip.value.stay==='none'?'lodge':trip.value.stay;if(d===1)trip.value.cook=false});
watch(()=>trip.value.stay,s=>{if(s!=='camp')trip.value.cook=false});
watch([page,detailTitle,category,outfit,guideView],()=>{document.title=(guideView.value.modal?(detailTitle.value||category.value?.name||'装备详情'):(outfit.value?.title||(page.value==='home'?'准备好，再出发':page.value==='encyclopedia'?'装备百科':page.value==='outfits'?'场景装备':page.value==='plan'?'生成装备清单':page.value==='result'?'我的清单':page.value==='settings'?'设置':page.value==='admin'?'内容维护':'页面未找到')))+' · 山行指南'},{immediate:true});
function next(){error.value='';if(step.value===1&&(trip.value.low===null||trip.value.high===null||trip.value.low>trip.value.high)){error.value='请填写有效温度，最低温度不能高于最高温度。';return}step.value++;nextTick(()=>document.querySelector<HTMLElement>('.wizard h2')?.focus({preventScroll:true}))}
async function generate(){
 if(kitConflict.value||kitEditing.value)return;
 loading.value=true;error.value='';
 try{
  const nextResult:Result=await api('/recommendations',{method:'POST',body:JSON.stringify(trip.value)});
  if(kitConflict.value)return;
  const reconciled=reconcile(result.value?.items.map(i=>i.id)||[],nextResult.items.map(i=>i.id),checked.value);
  const types=reconcileTypes(selectedTypes.value,nextResult.items.map(i=>i.id),catalog.value);
  const nextChecked=reconciled.checked.filter(id=>!types.invalid.includes(id));
  const nextAvailability=reconcileAvailability(availability.value,nextResult.items.map(item=>item.id),types.invalid);
  const status=await kitStorage?.write(JSON.stringify({trip:nextResult.trip,result:nextResult,checked:nextChecked,selectedTypes:types.selectedTypes,availability:nextAvailability}))||'unavailable';
  if(status==='conflict'){kitConflict.value=true;return}
  if(kitConflict.value)return;
  changes.value=reconciled;result.value=nextResult;selectedTypes.value=types.selectedTypes;checked.value=nextChecked;availability.value=nextAvailability;
  await go('result');
  if(status==='unavailable')notice.value='浏览器未允许保存，清单暂仅在本页使用。';
 }catch(e){error.value=(e as Error).message}finally{loading.value=false}
}
function validateTypeChoices(){
 if(!result.value||!catalog.value||kitConflict.value)return;
 const next=reconcileTypes(selectedTypes.value,result.value.items.map(i=>i.id),catalog.value);
 if(JSON.stringify(next.selectedTypes)!==JSON.stringify(selectedTypes.value))selectedTypes.value=next.selectedTypes;
 if(next.invalid.length){checked.value=checked.value.filter(id=>!next.invalid.includes(id));availability.value=reconcileAvailability(availability.value,result.value.items.map(item=>item.id),next.invalid);notice.value='部分装备类型已下架或调整，请重新选择并确认已有情况与装包状态。'}
}
watch(catalog,validateTypeChoices);
async function chooseType(id:string,type:string){
 if(kitConflict.value||kitEditing.value||!catalog.value||!result.value?.items.some(i=>i.id===id))return;
 const article=catalog.value.articles.find(a=>a.id===id&&a.published);
 const choice=article&&publicSubtypes(article).find(t=>t.id===type);
 if(type&&!choice)return;
 kitEditing.value=true;
 try{
  const nextAvailability={...availability.value};
  if(selectedTypes.value[id]?.id!==choice?.id)delete nextAvailability[id];
  const next=await saveTypeChange(selectedTypes.value,checked.value,id,choice?{id:choice.id,name:choice.name}:null,
   state=>kitStorage?.write(JSON.stringify({trip:result.value!.trip,result:result.value,...state,availability:nextAvailability}))||Promise.resolve('unavailable'));
  if(next.status==='conflict'){kitConflict.value=true;return}
  if(kitConflict.value)return;
  selectedTypes.value=next.selectedTypes;checked.value=next.checked;availability.value=nextAvailability;
  if(next.status==='unavailable')notice.value='浏览器未允许保存，选型暂仅在本页使用。';
 }finally{kitEditing.value=false}
}
async function setAvailability(id:string,status:Availability|'unconfirmed'){
 if(kitConflict.value||kitEditing.value||!result.value?.items.some(item=>item.id===id))return;
 kitEditing.value=true;
 try{
  const next=await saveAvailabilityChange(availability.value,checked.value,id,status,
   state=>kitStorage?.write(JSON.stringify({trip:result.value!.trip,result:result.value,selectedTypes:selectedTypes.value,...state}))||Promise.resolve('unavailable'));
  if(next.status==='conflict'){kitConflict.value=true;return}
  if(kitConflict.value)return;
  availability.value=next.availability;checked.value=next.checked;
  if(next.status==='unavailable')notice.value='浏览器未允许保存，已有情况暂仅在本页使用。';
 }finally{kitEditing.value=false}
}
function toggle(id:string){if(kitConflict.value||kitEditing.value||availability.value[id]==='missing'||!result.value?.items.some(item=>item.id===id))return;checked.value=checked.value.includes(id)?checked.value.filter(x=>x!==id):[...checked.value,id]}
async function adminLoad(){error.value='';try{const c=await api('/admin/catalog',{headers:{Authorization:'Bearer '+token.value}});editor.value=JSON.stringify(c,null,2);adminVersion.value=c.version}catch(e){error.value=(e as Error).message}}
async function save(){error.value='';try{const c=JSON.parse(editor.value);await api('/admin/catalog',{method:'PUT',headers:{Authorization:'Bearer '+token.value,'If-Match':adminVersion.value},body:JSON.stringify(c)});adminVersion.value=c.version;await load();notice.value='内容已保存。请保留版本号用于追溯。'}catch(e){error.value=(e as Error).message}}
</script>
<template>
<a class="skip-link" href="#main-content" @click.prevent="focusMain()">跳到主要内容</a>
<header class="site-header">
  <a class="brand" href="#/home" @click.prevent="go('home')">
<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
<path d="M3 29 15 7 21 18 25 12 34 29H3Z M11 29 21 18M13 12 17 15" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
</svg>
<span>山行指南</span>
</a>
  <nav aria-label="主导航">
<a href="#/home" :aria-current="page==='home'?'page':undefined" @click.prevent="go('home')">首页</a>
<a :href="encyclopediaHref" :aria-current="page==='encyclopedia'?'page':undefined" @click.prevent="go('encyclopedia')">装备百科</a>
<a href="#/plan" :aria-current="page==='plan'?'page':undefined" @click.prevent="start">生成装备清单</a>
<a href="#/outfits" :aria-current="page==='outfits'?'page':undefined" @click.prevent="go('outfits')">场景装备</a>
</nav>
  <a class="outline checklist-entry" href="#/checklist" :aria-current="page==='result'?'page':undefined" @click.prevent="go('result')">我的清单 <span v-if="result" class="saved-dot" aria-label="已有保存的清单">
</span>
<span aria-hidden="true">↗</span>
</a>
</header>
<main id="main-content" tabindex="-1" :class="{'home-main':page==='home'}">
  <div v-if="error" class="alert" role="alert">{{error}} <button v-if="!catalog" class="text-button" @click="load">重新连接</button>
</div>
  <div v-if="notice" class="notice" role="status">{{notice}}</div>
  <div v-if="kitConflict" class="notice kit-conflict" role="status"><p>其他页面已更新清单，当前页已暂停保存。请刷新查看最新记录。</p><button class="outline" @click="reloadKit">刷新清单</button></div>
  <HomePage v-if="page==='home'" :model="settings.model" :has-kit="!!result" @prepare="start" @navigate="go"/>
  <template v-else-if="page==='encyclopedia'">
    <section class="library-title"><h1 tabindex="-1">装备百科</h1></section>
    <EquipmentExplorer :model="settings.model" :selected="backgroundRoute.part" :search="backgroundRoute.q" :system="backgroundRoute.system" :category-id="guideView.categoryId" :articles="catalog?.articles||[]" :loading="catalogLoading" :load-error="!catalog&&!catalogLoading?error||'装备内容暂时无法加载':''" @update:selected="part=>updateQuery({part})" @update:search="q=>updateQuery({q})" @update:system="system=>updateQuery({system})" @navigate="openGuide" @back="backCategory" @retry="load"/>
  </template>
  <template v-else-if="page==='outfits'">
    <PresetGallery v-if="!backgroundRoute.id" :catalog="catalog" :model="settings.model" @open="openPreset"/>
    <PresetDetail v-else-if="outfit" :preset="outfit" :catalog="catalog" :model="settings.model" :loading="catalogLoading" :blocked="kitConflict||catalogLoading" @back="returnFromPreset" @open="open" @prepare="prepareOutfit" @retry="load"/>
    <section v-else class="empty"><h1 tabindex="-1">没有找到这套装备预设</h1><p>方案可能已调整，请回到百科查看现有场景。</p><button class="outline" @click="returnFromPreset">查看整套装备预设</button></section>
  </template>
<template v-if="page==='plan'">
<section class="page-heading">
<h1 tabindex="-1">生成装备清单</h1>
<p>填写行程与天气，生成准备清单。</p>
<p v-if="preparedPreset" class="preset-prefill-note">已带入「{{preparedPreset}}」的示例条件，请逐步核对。最终清单按当前规则生成，可能与编辑示例不同；生成前不会替换已保存清单。</p>
</section>
<div class="wizard">
<aside>
<div v-for="(label,i) in ['行程与场景','天气与温度','活动与体感']" :key="i" :class="{current:step===i}" class="step">
<span>0{{i+1}}</span>{{label}}</div>
<p>本工具面向普通步道。技术攀登、冰雪活动、极端天气暂不覆盖。</p>
</aside>
<form @submit.prevent="step<2?next():generate()">
<template v-if="step===0">
<h2 tabindex="-1">行程与场景</h2>
<ChoiceGroup v-model="trip.days" name="days" legend="行程天数" :options="[{value:1,label:'单日往返'},{value:2,label:'2 日徒步'},{value:3,label:'3 日徒步'}]"/>
<ChoiceGroup v-if="trip.days>1" v-model="trip.stay" name="stay" legend="过夜方式" :options="[{value:'lodge',label:'民宿 / 山屋住宿'},{value:'camp',label:'自行露营'}]"/>
<ChoiceGroup v-if="trip.stay==='camp'" v-model="trip.cook" name="cook" legend="露营用餐" :options="[{value:false,label:'不做饭',description:'携带可直接食用的食物'},{value:true,label:'自行做饭',description:'需确认当地允许用火'}]"/>
<ChoiceGroup v-model="trip.scene" name="scene" legend="徒步场景" :options="[{value:'country',label:'郊野步道'},{value:'mountain',label:'普通山地步道'}]"/>
<ChoiceGroup v-model="trip.surface" name="surface" legend="主要路面" :options="[{value:'paved',label:'铺装路面'},{value:'earth',label:'土路与林间小径'},{value:'rock',label:'碎石路面'}]"/>
</template>
<template v-if="step===1">
<h2 tabindex="-1">天气与温度</h2>
<p>填写活动区域气温；露营请包含夜间低温，不要直接使用出发城市气温。</p>
<div class="two-col">
<label>最低气温 ℃<input type="number" step="0.1" required v-model.number="trip.low"/>
</label>
<label>最高气温 ℃<input type="number" step="0.1" required v-model.number="trip.high"/>
</label>
</div>
<ChoiceGroup v-model="trip.wind" name="wind" legend="风" :options="[{value:'none',label:'无明显风'},{value:'light',label:'有风'},{value:'strong',label:'强风（暂未覆盖）'}]"/>
<ChoiceGroup v-model="trip.rain" name="rain" legend="降雨" :options="[{value:'none',label:'预计无雨'},{value:'light',label:'可能有雨'},{value:'heavy',label:'大雨 / 极端降雨（暂未覆盖）'}]"/>
<ChoiceGroup v-model="trip.sun" name="sun" legend="日晒" :options="[{value:'normal',label:'一般'},{value:'strong',label:'明显日晒 / 开阔路段'}]"/>
<p class="caption">当前示例内容覆盖 {{catalog?.minTemp}}–{{catalog?.maxTemp}} ℃。这是内容范围，并非安全温度判定。</p>
</template>
<template v-if="step===2">
<h2 tabindex="-1">活动与体感</h2>
<ChoiceGroup v-model="trip.effort" name="effort" legend="活动强度" :options="[{value:'easy',label:'轻松：慢走，经常停留'},{value:'normal',label:'一般：持续行走，适度爬升'},{value:'hard',label:'较高：快走或连续爬升'}]"/>
<ChoiceGroup v-model="trip.comfort" name="comfort" legend="平时的体感" :options="[{value:'cold',label:'比较怕冷'},{value:'normal',label:'一般'},{value:'hot',label:'容易热'}]"/>
<div class="notice">穿搭需要随环境与体感调整。结果区分行进、休息和备用层，不代表所有衣物同时穿着。</div>
</template>
<div class="form-actions">
<button v-if="step>0" type="button" class="outline" @click="step--">上一步</button>
<button class="primary" :disabled="loading||kitConflict">{{loading?'正在整理…':step<2?'下一步 →':'生成我的参考方案 ↗'}}</button>
</div>
</form>
</div>
</template>
<template v-if="page==='result'">
<section class="page-heading">
<h1 tabindex="-1">我的清单</h1>
<p v-if="result">{{result.trip.days}} 日徒步 · {{result.trip.low}}–{{result.trip.high}} ℃ · {{result.trip.stay==='camp'?'自行露营':result.trip.stay==='lodge'?'民宿 / 山屋':'单日往返'}}</p>
<button class="outline" @click="start">修改出行条件 ↗</button>
</section>
<template v-if="result">
<div class="notice">{{result.message}}<br>
<small>保存在此浏览器 · 清除站点数据会丢失</small>
<p v-if="catalog&&result.version!==catalog.version">内容已有更新，建议重新生成方案。</p>
</div>
<p v-if="changes.added.length||changes.removed.length">本次新增 {{changes.added.length}} 项，移除 {{changes.removed.length}} 项；保留仍适用物品的准备状态。</p>
<KitPanel v-if="result.status==='supported'" :result="result" :checked="checked" :availability="availability" :selected-types="selectedTypes" :articles="catalog?.articles" :model="settings.model" :active-group="activeGroup" :blocked="kitConflict||kitEditing" @update:active-group="group=>activeGroup=group" @choose="chooseType" @availability="setAvailability" @toggle="toggle" @open="open"/>
<div v-else class="empty">
<h2>这组条件暂未覆盖</h2>
<p>请调整条件或查看科普内容；本站不生成完整出行方案。</p>
<button class="primary" @click="go('encyclopedia')">浏览装备百科 →</button>
</div>
</template>
<div v-else class="empty">
<p>还没有保存的方案。</p>
<button class="primary" @click="start">开始准备 →</button>
</div>
</template>
<SettingsPage v-if="page==='settings'" :settings="settings" :has-kit="!!result" @update:settings="updateSettings" @reset="resetSettings" @clear="clearKit"/>
<template v-if="page==='admin'">
<section class="page-heading">
<h1 tabindex="-1">内容维护</h1>
<p>令牌仅用于当前页面请求，不保存。编辑完整内容 JSON；预设规则字段见开发文档。</p>
</section>
<label>管理令牌<input type="password" v-model="token" autocomplete="off"/>
</label>
<button class="primary" @click="adminLoad">认证并读取内容</button>
<template v-if="editor">
<p>编辑后更新 version。已发布规则只能引用已发布的装备。</p>
<textarea v-model="editor" rows="30" aria-label="内容目录 JSON" spellcheck="false"/>
<button class="primary" @click="save">校验并保存</button>
</template>
</template>
  <section v-if="page==='not-found'" class="empty">
<h1 tabindex="-1">这条小路暂时走不通</h1>
<p>没有找到这个页面，回到装备百科继续探索吧。</p>
<a href="#/encyclopedia" class="outline" @click.prevent="go('encyclopedia')">返回装备百科</a>
</section>
</main>
<GuideDialog :open="guideView.modal" :view-key="routeHref(route)+(catalogLoading?'|loading':catalog?'|ready':'|error')" :restore-focus="guideView.context?.focusSelector" :background-y="guideView.context?.backgroundY" :back-label="modalBack" @close="closeDialog" @back="backDialog">
 <CategoryPanel v-if="route.name==='category'&&category&&catalog" :key="routeHref(route)" :category="category" in-dialog @navigate="openGuide"/>
 <GearDetail v-else-if="route.name==='gear'&&detail&&catalog" :key="routeHref(route)" :article="detail.article" :articles="catalog.articles" :subtype="route.subtype" :trip-context="detailTripContext" @navigate="openGuide"/>
 <section v-else class="dialog-state" :aria-busy="catalogLoading"><h2 id="gear-dialog-title" tabindex="-1">{{catalogLoading?'正在加载装备…':!catalog?'装备内容暂时无法加载':route.name==='category'?'这个分类暂时没有可用装备':'这件装备暂时不在目录中'}}</h2><p>{{catalogLoading?'请稍候。':!catalog?error:'内容可能已调整或下架，可以关闭后继续浏览。'}}</p><button v-if="!catalog&&!catalogLoading" class="outline" @click="load">重新加载</button></section>
</GuideDialog>
<footer class="site-footer">
<a class="brand" href="#/home" @click.prevent="go('home')">山行指南</a>
<p>普通步道装备参考</p>
<a href="#/settings" @click.prevent="go('settings')">设置</a>
<a href="#/admin" class="text-button" @click.prevent="go('admin')">内容维护 ↗</a>
</footer>
</template>
