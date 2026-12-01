import {expect,it} from 'vitest';
import {clearSavedKit} from './storage';
it('clears only the kit and preserves display preferences',()=>{
 const data=new Map([['trail-kit-v1','kit'],['trail-settings-v1','female']]);
 expect(clearSavedKit({removeItem:key=>{data.delete(key)}})).toBe(true);
 expect(data.has('trail-kit-v1')).toBe(false);
 expect(data.get('trail-settings-v1')).toBe('female');
});
it('reports a failed removal so current kit can be kept for retry',()=>{
 expect(clearSavedKit({removeItem:()=>{throw Error('blocked')}})).toBe(false);
});
