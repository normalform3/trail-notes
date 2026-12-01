import type {Catalog} from './types';

// A previous catalog must not authorize a complete preset while a refresh is
// pending or after it fails (for example after gear was unpublished).
export async function refreshCatalog(target:{value:Catalog|null},request:()=>Promise<Catalog>){
 target.value=null;
 target.value=await request();
}
