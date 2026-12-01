import {createSSRApp} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {expect,it} from 'vitest';
import BodyMap from './components/BodyMap.vue';

// Probe the rendered SVG geometry using points chosen from the actual figure,
// away from its marker dots and text. This catches missing and overlapping targets.
function inside(points:number[][],x:number,y:number){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [xi,yi]=points[i]!,[xj,yj]=points[j]!;
    if((yi!>y)!==(yj!>y)&&x<(xj!-xi!)*(y-yi!)/(yj!-yi!)+xi!)hit=!hit;
  }
  return hit;
}
async function renderedTargets(model:"male"|"female"="female"){
  const html=await renderToString(createSSRApp(BodyMap,{selected:'torso',model}));
  return [...html.matchAll(/<g\b([^>]*aria-label="([^"]+)"[^>]*)>([\s\S]*?)<\/g>/g)].map(match=>({
    label:match[2],
    shapes:[...match[3]!.matchAll(/<polygon\b[^>]*class="figure-hit-area"[^>]*points="([^"]+)"/g)].map(p=>p[1]!.trim().split(/\s+/).map(pair=>pair.split(',').map(Number)))
  }));
}
it('selects the figure itself on both sides of the body, without overlapping neighbours',async()=>{
  const targets=await renderedTargets();
  const probes:[string,number,number][]=[['头部',170,15],['面部',176,48],['上身',170,170],['手部',104,270],['手部',210,270],['腿部',122,375],['腿部',198,400],['足部',112,468],['足部',190,481],['背负',238,140]];
  for(const [label,x,y] of probes){
    expect(targets.filter(t=>t.shapes.some(p=>inside(p,x,y))).map(t=>t.label),`${label} at ${x},${y}`).toEqual(['查看'+label+'装备']);
  }
  expect(targets.filter(t=>t.shapes.some(p=>inside(p,30,350)))).toEqual([]);
});

it('both models have separate face and head targets',async()=>{
 for(const model of ['male','female'] as const){
  const targets=await renderedTargets(model);
  expect(targets.filter(t=>t.shapes.some(p=>inside(p,176,48)))).toHaveLength(1);
  expect(targets.find(t=>t.label==='查看面部装备')).toBeTruthy();
 }
});
it('expands annotation hit targets for long names',async()=>{
 const html=await renderToString(createSSRApp(BodyMap,{selected:'torso',model:'male',annotations:{torso:['用于测试完整可读性与点击范围的长装备名称'.repeat(3)]}}));
 const height=Number(html.match(/class="figure-label-hit"[^>]*height="([^"]+)"/)?.[1]);
 expect(height).toBeGreaterThan(150);
});
it('uses the same upper-body wording as category navigation',async()=>{
 for(const model of ['male','female'] as const){
  const html=await renderToString(createSSRApp(BodyMap,{selected:'torso',model}));
  expect(html).toContain('查看上身装备');expect(html).not.toContain('查看躯干装备');
 }
});
