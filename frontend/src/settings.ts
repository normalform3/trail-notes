export interface Settings {model:'male'|'female';fontSize:'standard'|'large';reduceMotion:boolean}
export const SETTINGS_KEY='trail-settings-v1';
export function defaultSettings():Settings{return {model:'female',fontSize:'standard',reduceMotion:false}}
export function readSettings(storage:Pick<Storage,'getItem'>):{settings:Settings;error:boolean}{
 const defaults=defaultSettings();
 try {
  const value:unknown=JSON.parse(storage.getItem(SETTINGS_KEY)||'null');
  if(!value||typeof value!=='object')return {settings:defaults,error:false};
  const v=value as Record<string,unknown>;
  return {settings:{model:v.model==='male'||v.model==='female'?v.model:defaults.model,fontSize:v.fontSize==='large'?'large':'standard',reduceMotion:typeof v.reduceMotion==='boolean'?v.reduceMotion:false},error:false};
 }catch{return {settings:defaults,error:true}}
}
export function saveSettings(storage:Pick<Storage,'setItem'>,settings:Settings):boolean{
 try{storage.setItem(SETTINGS_KEY,JSON.stringify(settings));return true}catch{return false}
}
