import {expect,it} from 'vitest';
import {refreshCatalog} from './catalog';
import {outfitPresets,resolvePreset} from './outfits';
import rawCatalog from '../../backend/src/main/resources/catalog.json';
import type {Catalog} from './types';
it('invalidates a previously valid catalog immediately and keeps it unavailable after a failed refresh',async()=>{
 const current={value:null as Catalog|null};const catalog=rawCatalog as unknown as Catalog;
 await refreshCatalog(current,async()=>catalog);
 expect(resolvePreset(outfitPresets[0]!,current.value).available).toBe(true);
 let fail!:(error:Error)=>void;
 const pending=refreshCatalog(current,()=>new Promise<Catalog>((_,reject)=>{fail=reject}));
 expect(current.value).toBeNull();
 fail(new Error('offline'));await expect(pending).rejects.toThrow('offline');
 expect(resolvePreset(outfitPresets[0]!,current.value).available).toBe(false);
});
