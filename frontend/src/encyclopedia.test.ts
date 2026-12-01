import {expect, it} from 'vitest';
import {filterArticles, findArticle, textBlocks, relatedArticles, articleFilters, normalizeEncyclopediaRoute} from './encyclopedia';
import {parseRoute} from './navigation';
import type {Article} from './types';
const article = (id:string, body:string, name:string, system='穿着', published=true):Article => ({id,body,name,system,published,intro:'用途',usage:'检查摩擦',types:'',selection:'',pairing:'',mistakes:'',source:'https://example.com',updated:'2026-11-26'});
const articles = [article('shell','torso','外层'), article('socks','feet','徒步袜'), article('hidden','feet','袜草稿','穿着',false), article('lamp','head','头灯','照明')];
it('searches all parts while preserving the part filter when search is cleared', () => {
  expect(filterArticles(articles,'torso','全部','袜').map(a=>a.id)).toEqual(['socks']);
  expect(filterArticles(articles,'torso','全部','').map(a=>a.id)).toEqual(['shell']);
  expect(filterArticles(articles,'torso','照明','袜')).toEqual([]);
  expect(filterArticles(articles,'feet','全部','  检查摩擦 ').map(a=>a.id)).toEqual(['shell','socks','lamp']);
});
it('does not expose missing or unpublished gear or related entries', () => {
  expect(findArticle(articles,'missing')).toBeUndefined();
  expect(findArticle(articles,'hidden')).toBeUndefined();
  expect(relatedArticles(articles,articles[1]!).map(a=>a.id)).toEqual(['shell']);
});
it('separates paragraphs and list items without interpreting HTML', () => {
  expect(textBlocks('  第一段\n第二行\n\n• 检查一\n• <script>bad</script>\n\n最后一段 ')).toEqual([
    {kind:'paragraph',text:'第一段\n第二行'},
    {kind:'list',items:['检查一','<script>bad</script>']},
    {kind:'paragraph',text:'最后一段'}
  ]);
  expect(textBlocks('')).toEqual([]);
});

it('offers only populated contextual categories independent of the selected category',()=>{
 const all=[...articles,article('water','none','饮水','饮食'),article('tent','none','帐篷','庇护')];
 expect(articleFilters(all,'feet','照明','').systems).toEqual(['穿着']);
 expect(articleFilters(all,'feet','照明','').system).toBe('全部');
 expect(articleFilters(all,'feet','照明','').items.map(a=>a.id)).toEqual(['socks']);
 const filtered=articleFilters(all,'none','饮食','');
 expect(filtered.systems).toEqual(['饮食','庇护']);
 expect(filtered.items.map(a=>a.id)).toEqual(['water']);
 const search=articleFilters(all,'feet','照明','检查摩擦');
 expect(search.systems).toEqual(['穿着','照明','饮食','庇护']);
 expect(search.items.map(a=>a.id)).toEqual(['lamp']);
 expect(articleFilters(all,'feet','照明','does-not-exist')).toMatchObject({systems:[],system:'全部',items:[]});
});
it('normalizes old filters only for encyclopedia routes with a loaded catalog',()=>{
 const old=parseRoute('#/encyclopedia?part=feet&system=照明');
 expect(normalizeEncyclopediaRoute(old,null)).toEqual(old);
 expect(normalizeEncyclopediaRoute(old,articles).system).toBe('全部');
 const gear=parseRoute('#/gear/socks');
 expect(normalizeEncyclopediaRoute(gear,articles)).toEqual(gear);
});
it('searches subtype names and aliases without exposing draft subtype text',()=>{
 const a={...article('pants','legs','徒步长裤'),subtypes:[{id:'softshell',name:'软壳裤',aliases:['弹力裤'],suitable:'凉天',advantages:'弹性',limitations:'不防雨',selection:'检查腰头',source:'https://example.com',published:true},{id:'hidden-type',name:'秘密款',aliases:[],suitable:'',advantages:'',limitations:'',selection:'',source:'https://example.com',published:false}]};
 expect(filterArticles([a],'torso','全部','弹力裤')).toEqual([a]);
 expect(filterArticles([a],'torso','全部','腰头')).toEqual([a]);
 expect(filterArticles([a],'torso','全部','秘密款')).toEqual([]);
});
it('prefers exact subtype names and aliases over earlier substring matches',async()=>{
 const {matchingSubtype}=await import('./encyclopedia');
 const catalog=(await import('../../backend/src/main/resources/catalog.json')).default;
 const glasses=catalog.articles.find(a=>a.id==='sunglasses')! as Article;
 expect(matchingSubtype(glasses,'偏光太阳镜')?.id).toBe('polarized');
 expect(matchingSubtype(glasses,'偏光镜')?.id).toBe('polarized');
});
