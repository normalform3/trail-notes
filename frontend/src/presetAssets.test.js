import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import {outfitPresets} from './outfits';
it('ships twelve distinct full-size RGBA PNGs referenced by the presets',()=>{
 const hashes=new Set();
 for(const preset of outfitPresets)for(const model of ['female','male']){
  const file=new URL('../public'+preset.models[model].src,import.meta.url);
  const bytes=readFileSync(file);
  expect(bytes.subarray(1,4).toString()).toBe('PNG');
  expect(bytes.readUInt32BE(16)).toBe(1024);expect(bytes.readUInt32BE(20)).toBe(1536);
  expect(bytes[25]).toBe(6); // PNG color type RGBA, retaining generated transparency.
  hashes.add(createHash('sha256').update(bytes).digest('hex'));
 }
 expect(hashes.size).toBe(12);
});
