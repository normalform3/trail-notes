import type {Availability,GearAvailability} from './types';
import type {WriteStatus} from './kitStorage';

export type PreparationView='all'|'owned'|'missing'|'unconfirmed';

export function readAvailability(value:unknown,itemIds:string[]):GearAvailability {
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const allowed=new Set(itemIds);
 return Object.fromEntries(Object.entries(value).filter(([id,status])=>allowed.has(id)&&(status==='owned'||status==='missing')));
}

export function reconcileAvailability(availability:GearAvailability,itemIds:string[],invalidIds:string[]=[]):GearAvailability {
 return readAvailability(availability,itemIds.filter(id=>!invalidIds.includes(id)));
}

export function preparationCounts(itemIds:string[],availability:GearAvailability){
 const ids=[...new Set(itemIds)];
 const owned=ids.filter(id=>availability[id]==='owned').length;
 const missing=ids.filter(id=>availability[id]==='missing').length;
 return {all:ids.length,owned,missing,unconfirmed:ids.length-owned-missing};
}

export function changeAvailability(availability:GearAvailability,checked:string[],id:string,status:Availability|'unconfirmed'){
 if((availability[id]||'unconfirmed')===status)return {availability,checked};
 const next={...availability};
 if(status==='unconfirmed')delete next[id];else next[id]=status;
 return {availability:next,checked:status==='owned'?checked:checked.filter(gear=>gear!==id)};
}

// Use the same locked snapshot as packing and subtype choices; a stale tab
// must not publish a local change that the persisted record rejected.
export async function saveAvailabilityChange(availability:GearAvailability,checked:string[],id:string,status:Availability|'unconfirmed',persist:(next:{availability:GearAvailability;checked:string[]})=>Promise<WriteStatus>){
 const next=changeAvailability(availability,checked,id,status);
 const saved=await persist(next);
 return {status:saved,...(saved==='conflict'?{availability,checked}:next)};
}
