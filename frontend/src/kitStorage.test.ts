import {expect,it} from 'vitest';
import {createKitStorage as createGuard,KIT_STORAGE_KEY} from './kitStorage';
const createKitStorage=(storage:Parameters<typeof createGuard>[0],lock=(action:()=> 'saved'|'conflict'|'unavailable')=>Promise.resolve(action()))=>createGuard(storage,lock);
function memory(initial:string|null=null){
 const values=new Map<string,string>();if(initial!==null)values.set(KIT_STORAGE_KEY,initial);
 return {getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v)},removeItem:(k:string)=>{values.delete(k)}};
}
it('keeps independent browser stores isolated and restores existing data without rewriting',async()=>{
 const a=memory('existing'),b=memory();const first=createKitStorage(a),second=createKitStorage(b);
 expect(first.initialValue).toBe('existing');expect(await first.write('updated')).toBe('saved');
 expect(second.initialValue).toBeNull();expect(b.getItem(KIT_STORAGE_KEY)).toBeNull();
});
it('ignores settings changes but permanently pauses after a foreign kit change',async()=>{
 const storage=memory('old'),guard=createKitStorage(storage);
 expect(guard.observe('trail-settings-v1','settings')).toBe(false);
 storage.setItem(KIT_STORAGE_KEY,'new');
 expect(guard.observe(KIT_STORAGE_KEY,'new')).toBe(true);
 expect(await guard.write('stale')).toBe('conflict');expect(await guard.remove()).toBe('conflict');
 expect(storage.getItem(KIT_STORAGE_KEY)).toBe('new');
});
it('compares live storage before writing even when the storage event has not arrived',async()=>{
 const storage=memory('old'),a=createKitStorage(storage),b=createKitStorage(storage);
 expect(await b.write('new')).toBe('saved');expect(await a.write('stale')).toBe('conflict');
 expect(await a.remove()).toBe('conflict');expect(storage.getItem(KIT_STORAGE_KEY)).toBe('new');
});
it('handles deletion and storage.clear, and permits saves again after reload',async()=>{
 const storage=memory('old'),guard=createKitStorage(storage);storage.removeItem(KIT_STORAGE_KEY);
 expect(guard.observe(null,null)).toBe(true);expect(await guard.write('old')).toBe('conflict');
 const reloaded=createKitStorage(storage);expect(reloaded.initialValue).toBeNull();
 expect(await reloaded.write('new')).toBe('saved');expect(await reloaded.remove()).toBe('saved');
});
it('reports blocked storage without pretending a save succeeded',async()=>{
 const storage=memory();const guard=createKitStorage({...storage,setItem:()=>{throw Error('full')},removeItem:()=>{throw Error('blocked')}});
 expect(await guard.write('new')).toBe('unavailable');expect(await guard.remove()).toBe('unavailable');
});

it('runs every mutation inside the shared browser lock and checks storage after acquiring it',async()=>{
 const storage=memory('old');
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});
 const guard=createKitStorage(storage,async action=>{await gate;return action()});
 const pending=guard.write('stale');
 expect(storage.getItem(KIT_STORAGE_KEY)).toBe('old');
 storage.setItem(KIT_STORAGE_KEY,'other-tab');release();
 expect(await pending).toBe('conflict');
 expect(storage.getItem(KIT_STORAGE_KEY)).toBe('other-tab');
});
it('does not persist without an available browser lock',async()=>{
 const storage=memory('old');const guard=createGuard(storage,null);
 expect(await guard.write('new')).toBe('unavailable');
 expect(await guard.remove()).toBe('unavailable');
 expect(storage.getItem(KIT_STORAGE_KEY)).toBe('old');
});
