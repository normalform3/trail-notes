export const KIT_STORAGE_KEY='trail-kit-v1';
type KitStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export type WriteStatus='saved'|'conflict'|'unavailable';

// Compare with the last value this tab read/wrote, including before a storage
// event arrives. A conflict stays latched until the page is reloaded.
export function createKitStorage(storage:KitStorage,withLock:((action:()=>WriteStatus)=>Promise<WriteStatus>)|null){
 const initialValue=storage.getItem(KIT_STORAGE_KEY);
 let lastValue=initialValue,conflicted=false;
 async function commit(value:string|null):Promise<WriteStatus> {
  if(!withLock)return 'unavailable';
  try{return await withLock(()=>commitLocked(value))}catch{return 'unavailable'}
 }
 function commitLocked(value:string|null):WriteStatus {
  if(conflicted)return 'conflict';
  try{
   if(storage.getItem(KIT_STORAGE_KEY)!==lastValue){conflicted=true;return 'conflict'}
   if(value===null)storage.removeItem(KIT_STORAGE_KEY);
   else if(value!==lastValue)storage.setItem(KIT_STORAGE_KEY,value);
   lastValue=value;
   return 'saved';
  }catch{return 'unavailable'}
 }
 return {
  initialValue,
  observe(key:string|null,value:string|null){
   if((key===KIT_STORAGE_KEY||key===null)&&value!==lastValue)conflicted=true;
   return conflicted;
  },
  write:(value:string)=>commit(value),
  remove:()=>commit(null)
 };
}
