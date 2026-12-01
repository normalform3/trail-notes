import type {Catalog,TypeChoice,TypeChoices} from './types';
import {publicSubtypes} from './encyclopedia';

export function readTypeChoices(value:unknown):TypeChoices {
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const entries=Object.entries(value).filter(([gear,choice])=>/^[a-z0-9-]{1,60}$/.test(gear)&&choice&&typeof choice==='object'&&!Array.isArray(choice)&&typeof choice.id==='string'&&/^[a-z0-9-]{1,60}$/.test(choice.id)&&typeof choice.name==='string'&&choice.name.trim().length>0&&choice.name.length<=200);
 return Object.fromEntries(entries.map(([gear,choice])=>[gear,{id:choice.id,name:choice.name}]));
}
export function changeType(selectedTypes:TypeChoices,checked:string[],gear:string,choice:TypeChoice|null){
 if(selectedTypes[gear]?.id===choice?.id)return {selectedTypes,checked};
 const next={...selectedTypes};
 if(choice)next[gear]={id:choice.id,name:choice.name};else delete next[gear];
 return {selectedTypes:next,checked:checked.filter(id=>id!==gear)};
}
export function reconcileTypes(selectedTypes:TypeChoices,itemIds:string[],catalog:Catalog|null){
 const next:TypeChoices={},invalid:string[]=[];
 for(const [id,choice] of Object.entries(selectedTypes)){
  if(!itemIds.includes(id))continue;
  if(catalog===null){next[id]=choice;continue}
  const article=catalog.articles.find(a=>a.id===id&&a.published);
  const subtype=article&&publicSubtypes(article).find(t=>t.id===choice.id);
  if(subtype)next[id]={id:subtype.id,name:subtype.name};else invalid.push(id);
 }
 return {selectedTypes:next,invalid};
}

// Publish the selected state only after the existing cross-tab lock accepted it.
export async function saveTypeChange(selectedTypes:TypeChoices,checked:string[],gear:string,choice:TypeChoice|null,persist:(next:{selectedTypes:TypeChoices;checked:string[]})=>Promise<import('./kitStorage').WriteStatus>){
 const next=changeType(selectedTypes,checked,gear,choice);
 const status=await persist(next);
 return {status,...(status==='conflict'?{selectedTypes,checked}:next)};
}
