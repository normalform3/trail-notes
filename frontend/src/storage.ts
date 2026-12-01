export function reconcile(previous:string[],next:string[],checked:string[]){return {checked:checked.filter(id=>previous.includes(id)&&next.includes(id)),added:next.filter(id=>!previous.includes(id)),removed:previous.filter(id=>!next.includes(id))}}

export function isSavedKit(value:unknown):value is {result:import('./types').Result;trip:import('./types').Trip;checked:string[];selectedTypes?:unknown;availability?:unknown} {
 if(!value||typeof value!=='object')return false;
 const v=value as Record<string,any>,r=v.result,t=v.trip;
 return !!(r&&t&&r.trip&&typeof r.version==='string'&&typeof r.message==='string'&&['supported','unsupported'].includes(r.status)&&Array.isArray(r.items)&&Array.isArray(v.checked)&&v.checked.every((x:unknown)=>typeof x==='string')&&[1,2,3].includes(t.days)&&Number.isFinite(t.low)&&Number.isFinite(t.high)&&[1,2,3].includes(r.trip.days)&&Number.isFinite(r.trip.low)&&Number.isFinite(r.trip.high)&&r.items.every((i:any)=>i&&typeof i.id==='string'&&typeof i.name==='string'&&typeof i.body==='string'&&typeof i.system==='string'&&typeof i.priority==='string'&&Array.isArray(i.groups)&&i.groups.every((x:unknown)=>typeof x==='string')&&Array.isArray(i.reasons)&&i.reasons.every((x:unknown)=>typeof x==='string')));
}

export function clearSavedKit(storage:Pick<Storage,'removeItem'>):boolean {
 try{storage.removeItem('trail-kit-v1');return true}catch{return false}
}
