import {describe, expect, it} from 'vitest';
import {parseRoute, routeHref} from './navigation';

describe('shareable navigation', () => {
  it('opens home by default while preserving explicit encyclopedia links', () => {
    expect(parseRoute('').name).toBe('home');
    expect(parseRoute('#/').name).toBe('home');
    expect(parseRoute('#/home').name).toBe('home');
    expect(parseRoute('#/encyclopedia').name).toBe('encyclopedia');
    expect(routeHref(parseRoute(''))).toBe('#/home');
    expect(parseRoute('#/missing').name).toBe('not-found');
    expect(parseRoute('#/gear/%E0%A4%A').name).toBe('not-found');
  });
  it('keeps encyclopedia filters through a URL round trip', () => {
    const route = parseRoute('#/encyclopedia?part=feet&system=%E7%A9%BF%E7%9D%80&q=%E8%A2%9C');
    expect(route).toMatchObject({name:'encyclopedia', part:'feet', system:'穿着', q:'袜'});
    expect(parseRoute(routeHref(route))).toEqual(route);
  });
  it('supports gear deep links and normalizes invalid part and checklist group', () => {
    expect(parseRoute('#/gear/sleeping-bag')).toMatchObject({name:'gear', id:'sleeping-bag'});
    expect(parseRoute('#/encyclopedia?part=invalid').part).toBe('torso');
    expect(parseRoute('#/checklist?group=invalid').group).toBe('行进时穿');
    expect(parseRoute('#/checklist?group=备用衣物').group).toBe('备用衣物');
  });
});
it('supports a standalone outfit gallery and subtype deep links',()=>{
 expect(parseRoute('#/outfits').name).toBe('outfits');
 const route=parseRoute('#/gear/pants?type=softshell');
 expect(route).toMatchObject({id:'pants',subtype:'softshell'});
 expect(parseRoute(routeHref(route))).toEqual(route);
 expect(parseRoute('#/gear/pants?type=bad%2Fid').subtype).toBe('');
});
it('round-trips purpose category links and rejects malformed category paths',()=>{
 const route=parseRoute('#/category/insulation');
 expect(route).toMatchObject({name:'category',id:'insulation'});
 expect(parseRoute(routeHref(route))).toEqual(route);
 for(const href of ['#/category','#/category/a/b','#/category/%3Cbad%3E'])expect(parseRoute(href).name).toBe('not-found');
});
