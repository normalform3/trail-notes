import {expect,it} from 'vitest';
import {readAvailability,reconcileAvailability,changeAvailability,preparationCounts,saveAvailabilityChange} from './preparation';
import {createKitStorage} from './kitStorage';

it('keeps old checklists unconfirmed instead of inventing ownership or purchases',()=>{
 expect(readAvailability(undefined,['pants','lamp'])).toEqual({});
 expect(preparationCounts(['pants','lamp'],{})).toEqual({all:2,owned:0,missing:0,unconfirmed:2});
});
it('reads only valid current gear states and deduplicates shared equipment',()=>{
 const state=readAvailability({pants:'owned',lamp:'missing',other:'owned',bad:true},['pants','lamp','bad']);
 expect(state).toEqual({pants:'owned',lamp:'missing'});
 expect(readAvailability(['owned'],['pants'])).toEqual({});
 expect(preparationCounts(['pants','lamp','pants','water'],state)).toEqual({all:3,owned:1,missing:1,unconfirmed:1});
});
it('retains common gear on regeneration and resets invalidated types',()=>{
 expect(reconcileAvailability({pants:'owned',lamp:'missing'},['pants','water'])).toEqual({pants:'owned'});
 expect(reconcileAvailability({pants:'owned',lamp:'missing'},['pants','lamp'],['pants'])).toEqual({lamp:'missing'});
});
it('keeps availability independent from packing and removes contradictory packed states',()=>{
 expect(changeAvailability({},['lamp'],'pants','owned')).toEqual({availability:{pants:'owned'},checked:['lamp']});
 expect(changeAvailability({pants:'owned'},['pants','lamp'],'pants','missing')).toEqual({availability:{pants:'missing'},checked:['lamp']});
 expect(changeAvailability({pants:'owned'},['pants','lamp'],'pants','unconfirmed')).toEqual({availability:{},checked:['lamp']});
 expect(changeAvailability({pants:'owned'},['pants'],'pants','owned').checked).toEqual(['pants']);
});
it('does not publish availability or packing changes rejected by another tab',async()=>{
 let stored='before';
 const guard=createKitStorage({getItem:()=>stored,setItem:(_key,value)=>{stored=value},removeItem:()=>{stored=''}},async action=>action());
 stored='another-tab';
 const next=await saveAvailabilityChange({pants:'owned'},['pants'],'pants','missing',state=>guard.write(JSON.stringify(state)));
 expect(next).toEqual({status:'conflict',availability:{pants:'owned'},checked:['pants']});
 expect(stored).toBe('another-tab');
});
it('allows explicit session-only updates when storage is unavailable',async()=>{
 expect(await saveAvailabilityChange({},[],'pants','owned',async()=> 'unavailable')).toEqual({status:'unavailable',availability:{pants:'owned'},checked:[]});
});
