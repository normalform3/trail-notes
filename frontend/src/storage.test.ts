import {expect,it} from 'vitest';import {reconcile,isSavedKit} from './storage';
it('keeps prepared identities, reports added and removed gear',()=>{expect(reconcile(['tent','water'],['water','hat'],['water','tent'])).toEqual({checked:['water'],added:['hat'],removed:['tent']})});
it('never carries unchecked or unrelated ids',()=>{expect(reconcile(['water'],['water'],['bad'])).toEqual({checked:[],added:[],removed:[]})});

it('rejects malformed saved data',()=>{expect(isSavedKit({result:{items:[{}]},trip:{}})).toBe(false);expect(isSavedKit(null)).toBe(false)});
