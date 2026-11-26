import {expect,it} from 'vitest';
import {gearPaths} from './gearIcons';
import catalog from '../../backend/src/main/resources/catalog.json';
it('every published gear category has its own icon',()=>{const ids=catalog.articles.map(a=>a.id);expect(ids).toHaveLength(22);for(const id of ids)expect(gearPaths[id]).toBeTruthy();expect(new Set(ids.map(id=>gearPaths[id])).size).toBe(22)});
