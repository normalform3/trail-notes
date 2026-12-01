import type {Article} from './types';
import {parts,type Route} from './navigation';
export function filterArticles(articles:Article[],part:string,system:string,query:string):Article[] {
  const q=query.trim().toLocaleLowerCase();
  return articles.filter(a=>a.published&&(system==='全部'||a.system===system)&&(q?
    [a.name,a.intro,a.usage,a.types,a.selection,a.pairing,a.mistakes,a.system,...(a.components||[]).flatMap(c=>[c.name,c.detail]),...publicSubtypes(a).flatMap(t=>[t.name,...t.aliases,t.suitable,t.advantages,t.limitations,t.selection]),parts.find(p=>p[0]===a.body)?.[1]||''].join(' ').toLocaleLowerCase().includes(q):a.body===part));
}
export function articleFilters(articles:Article[],part:string,system:string,query:string){
 const base=filterArticles(articles,part,'全部',query);
 const systems=[...new Set(base.map(a=>a.system))];
 const selected=systems.length>1&&systems.includes(system)?system:'全部';
 return {systems,system:selected,items:selected==='全部'?base:base.filter(a=>a.system===selected)};
}
export function normalizeEncyclopediaRoute(route:Route,articles:Article[]|null):Route {
 if(route.name!=='encyclopedia'||articles===null)return route;
 const {system}=articleFilters(articles,route.part,route.system,route.q);
 return system===route.system?route:{...route,system};
}
export function findArticle(articles:Article[],id:string){return articles.find(a=>a.id===id&&a.published)}
export function relatedArticles(articles:Article[],current:Article):Article[] {
  return articles.filter(a=>a.published&&a.id!==current.id&&(a.body===current.body||a.system===current.system))
    .sort((a,b)=>Number(b.body===current.body)-Number(a.body===current.body)).slice(0,3);
}
export type TextBlock = {kind:'paragraph';text:string}|{kind:'list';items:string[]};
export function textBlocks(text:string):TextBlock[] {
  const blocks:TextBlock[]=[];
  for(const paragraph of text.trim().split(/\n\s*\n/).filter(Boolean)) {
    let continuing=false;
    for(const line of paragraph.split('\n')) {
      const value=line.trim();
      if(!value)continue;
      const last=blocks[blocks.length-1];
      if(/^[•·-]\s+/.test(value)) {
        const item=value.replace(/^[•·-]\s+/,'');
        if(last?.kind==='list')last.items.push(item);else blocks.push({kind:'list',items:[item]});
      } else if(last?.kind==='paragraph'&&continuing)last.text+='\n'+value;
      else blocks.push({kind:'paragraph',text:value});
      continuing=!/^[•·-]\s+/.test(value);
    }
  }
  return blocks;
}

export function publicSubtypes(article:Article){return (article.subtypes||[]).filter(t=>t.published)}
export function matchingSubtype(article:Article,query:string){
 const q=query.trim().toLocaleLowerCase();
 if(!q)return undefined;
 const types=publicSubtypes(article);
 return types.find(t=>[t.name,...t.aliases].some(name=>name.toLocaleLowerCase()===q))
  ||types.find(t=>[t.name,...t.aliases,t.suitable,t.advantages,t.limitations,t.selection].join(' ').toLocaleLowerCase().includes(q));
}
export function gearHref(article:Article,query=''){
 const subtype=matchingSubtype(article,query);
 return '#/gear/'+article.id+(subtype?'?type='+encodeURIComponent(subtype.id):'');
}
