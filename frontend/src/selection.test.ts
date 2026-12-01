import {expect,it} from 'vitest';
import {readTypeChoices,changeType,reconcileTypes} from './selection';
import catalog from '../../backend/src/main/resources/catalog.json';
import type {Catalog} from './types';
const c=catalog as Catalog;
const selected={pants:{id:'softshell',name:'软壳裤'}};
it('loads legacy storage and ignores malformed choices without losing valid ones',()=>{
 expect(readTypeChoices(undefined)).toEqual({});
 expect(readTypeChoices({...selected,broken:{id:4},wrong:null})).toEqual(selected);
});
it('changing or cancelling a choice clears only that gear preparation, unchanged choices preserve it',()=>{
 expect(changeType(selected,['pants','lamp'],'pants',{id:'quick-dry',name:'速干长裤'})).toEqual({selectedTypes:{pants:{id:'quick-dry',name:'速干长裤'}},checked:['lamp']});
 expect(changeType(selected,['pants'],'pants',null)).toEqual({selectedTypes:{},checked:[]});
 expect(changeType(selected,['pants'],'pants',selected.pants).checked).toEqual(['pants']);
});
it('preserves snapshots on catalog failure and retains valid choices on regeneration',()=>{
 expect(reconcileTypes(selected,['pants'],null)).toEqual({selectedTypes:selected,invalid:[]});
 expect(reconcileTypes(selected,['pants'],c)).toEqual({selectedTypes:selected,invalid:[]});
 expect(reconcileTypes(selected,['lamp'],c)).toEqual({selectedTypes:{},invalid:[]});
});
it('invalidates removed, unpublished or renamed-to-another-id types after a successful load',()=>{
 const stale={...selected,lamp:{id:'deleted',name:'旧头灯'}};
 expect(reconcileTypes(stale,['pants','lamp'],c)).toEqual({selectedTypes:selected,invalid:['lamp']});
 const draft={...c,articles:c.articles.map(a=>a.id==='pants'?{...a,subtypes:a.subtypes?.map(t=>({...t,published:false}))}:a)};
 expect(reconcileTypes(selected,['pants'],draft).invalid).toEqual(['pants']);
});
it('does not coerce numeric IDs or array choices into a saved selection',()=>{
 expect(readTypeChoices({pants:{id:123,name:'bad'},lamp:[]})).toEqual({});
});
it('keeps the displayed selection and checks when the locked write rejects a stale change',async()=>{
 const {saveTypeChange}=await import('./selection');
 const {createKitStorage}=await import('./kitStorage');
 let stored='before';
 const guard=createKitStorage({getItem:()=>stored,setItem:(_key,value)=>{stored=value},removeItem:()=>{stored=''}},async action=>action());
 stored='other-tab';
 const next=await saveTypeChange(selected,['pants'],'pants',{id:'quick-dry',name:'速干长裤'},state=>guard.write(JSON.stringify(state)));
 expect(next).toEqual({status:'conflict',selectedTypes:selected,checked:['pants']});
 expect(stored).toBe('other-tab');
});
it('keeps session-only type changes when persistent storage is unavailable',async()=>{
 const {saveTypeChange}=await import('./selection');
 const next=await saveTypeChange(selected,['pants'],'pants',null,async()=> 'unavailable');
 expect(next).toEqual({status:'unavailable',selectedTypes:{},checked:[]});
});
