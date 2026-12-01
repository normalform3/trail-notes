import {expect,it} from 'vitest';
import {defaultSettings,readSettings,saveSettings} from './settings';
import {parseRoute,routeHref} from './navigation';
it('defaults to a female model and validates preferences independently',()=>{
 expect(readSettings({getItem:()=>null}).settings).toEqual({model:'female',fontSize:'standard',reduceMotion:false});
 expect(readSettings({getItem:()=>JSON.stringify({model:'female',fontSize:'bad',reduceMotion:true})}).settings).toEqual({model:'female',fontSize:'standard',reduceMotion:true});
 expect(readSettings({getItem:()=>'{'}).settings).toEqual(defaultSettings());
});
it('reports inaccessible storage and failed writes without breaking the session',()=>{
 expect(readSettings({getItem:()=>{throw Error('blocked')}}).error).toBeTruthy();
 expect(saveSettings({setItem:()=>{throw Error('full')}},defaultSettings())).toBe(false);
 const entries=new Map<string,string>();
 expect(saveSettings({setItem:(k,v)=>{entries.set(k,v)}},{model:'female',fontSize:'large',reduceMotion:true})).toBe(true);
 expect(readSettings({getItem:k=>entries.get(k)||null}).settings.model).toBe('female');
});
it('supports direct settings links and a face encyclopedia filter',()=>{
 expect(parseRoute('#/settings').name).toBe('settings');
 expect(routeHref(parseRoute('#/settings'))).toBe('#/settings');
 expect(parseRoute('#/encyclopedia?part=face').part).toBe('face');
});

it('preserves an explicit male model and falls back to female for invalid preferences',()=>{
 expect(readSettings({getItem:()=>JSON.stringify({model:'male'})}).settings.model).toBe('male');
 expect(readSettings({getItem:()=>JSON.stringify({model:'unknown'})}).settings.model).toBe('female');
});
