import test from 'node:test';
import assert from 'node:assert/strict';
import {TASTE_KEY,emptyTaste,readTaste,signal,preferences,recommend,safeSong} from '../recommendations.js';
const song=(id,artist='Artist',genre='Pop')=>({id:`audius:${id}`,title:`Song ${id}`,artist,genre});
test('new listeners get diverse trending tracks without invented personalization',()=>{
 const candidates=[song('a'),song('b'),song('c'),song('d'),song('e','Other')];
 const mix=recommend(candidates,emptyTaste());assert.equal(mix.length,4);assert.ok(mix.every(track=>track.reason==='Trending on Audius'));
 assert.equal(mix.filter(track=>track.artist==='Artist').length,3);
});
test('likes and playlist saves outweigh a passing play and affect artist/genre ranking',()=>{
 let taste=signal(emptyTaste(),song('a','First','House'),'play');
 taste=signal(taste,song('b','Favorite','Pop'),'like');taste=signal(taste,song('b','Favorite','Pop'),'save');
 assert.equal(preferences(taste).artists[0][0],'Favorite');
 const mix=recommend([song('c','Other','House'),song('d','Favorite','Pop'),song('e','Another','Pop')],taste);
 assert.equal(mix[0].artist,'Favorite');assert.match(mix[0].reason,/Favorite/);assert.match(mix[1].reason,/Pop/);
 taste=signal(taste,song('b','Favorite','Pop'),'like');assert.equal(taste.songs[0].liked,false);assert.equal(taste.songs[0].saved,true);
});
test('signals deduplicate songs, cap repeat plays and bound device history',()=>{
 let taste=emptyTaste();for(let n=0;n<20;n++)taste=signal(taste,song('a'),'play');
 assert.equal(taste.songs.length,1);assert.equal(taste.songs[0].plays,10);
 for(let n=0;n<220;n++)taste=signal(taste,song('b'+n),'save');assert.equal(taste.songs.length,200);
 const mix=recommend([song('a'),song('a')],taste);assert.equal(mix.length,1);
});
test('catalog saves remain metadata-only; persisted preferences revalidate sources',()=>{
 const track={id:'catalog:123',title:'Example',artist:'Artist',url:'https://evil.test/stream',source:'javascript:alert(1)'};
 const taste=signal(emptyTaste(),track,'save');assert.equal(taste.songs[0].song.url,undefined);assert.equal(taste.songs[0].song.source,'');
 const loaded=readTaste({getItem:key=>{assert.equal(key,TASTE_KEY);return JSON.stringify(taste);}});assert.equal(loaded.songs[0].saved,true);
 assert.deepEqual(readTaste({getItem:()=>'{bad'}),emptyTaste());assert.deepEqual(readTaste({getItem(){throw Error();}}),emptyTaste());
 assert.equal(safeSong({...song('a'),id:'audius:../bad'}),null);
 assert.match(safeSong({...song('a'),url:'https://evil.test'}).url,/api.audius.co/);
});
