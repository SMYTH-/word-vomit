import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const schema=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const origin='https://wordvomit.co.uk/';

test('homepage canonical, site and browser game structured data',()=>{
 const html=read('index.html');assert.match(html,/<link rel="canonical" href="https:\/\/wordvomit\.co\.uk\/">/);
 assert.match(html,/<meta name="google-adsense-account" content="ca-pub-5849109170099503">/);
 const graph=schema(html)['@graph'];const site=graph.find(n=>n['@type']==='WebSite');const game=graph.find(n=>Array.isArray(n['@type']));
 assert.equal(site.name,'Word Vomit!');assert.equal(site.url,origin);
 assert.deepEqual(game['@type'],['WebApplication','VideoGame']);assert.equal(game.offers.price,0);
 assert.equal(game.numberOfPlayers.minValue,2);assert.equal(game.numberOfPlayers.maxValue,12);
 assert.equal(game.aggregateRating,undefined);assert.equal(game.review,undefined);
});
test('public page metadata and schema match canonical sitemap; utility noindex unchanged',()=>{
 const sitemap=read('public/sitemap.xml');
 for(const [file,path,index] of [['about','about.html',true],['how-to-play','how-to-play',true],['faq','faq.html',true],['contact','contact.html',false],['privacy','privacy.html',false]]){
  const html=read('public/'+file+'.html');const url=origin+path;
  assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)[1],url);
  assert.equal(schema(html).url,url);
  assert.equal(html.match(/<meta property="og:url" content="([^"]+)"/)[1],url);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  assert.equal(html.includes('content="noindex"'),!index);
  assert.equal(sitemap.includes('<loc>'+url+'</loc>'),index);
 }
});
test('FAQ schema contains only the questions and answers visible on the page',()=>{
 const html=read('public/faq.html');
 const visible=[...html.matchAll(/<h2>(.*?)<\/h2><p>(.*?)<\/p>/gs)].map(([,q,a])=>[q,a.replace(/<[^>]+>/g,'')]);
 const marked=schema(html).mainEntity.map(q=>[q.name,q.acceptedAnswer.text]);
 assert.equal(visible.length,11);assert.deepEqual(marked,visible);
});
