import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMusicResult,rankMusicResults,searchURL} from '../music-search.js';
import {rememberTrack,readRecent} from '../listening-history.js';
const song={trackId:12,trackName:'Example',artistName:'Artist',trackViewUrl:'https://music.apple.com/us/song/example/12',previewUrl:'https://example.com/preview',artworkUrl100:'https://example.com/art',trackTimeMillis:200000};
test('mainstream discovery exposes catalog links, never preview streams or artwork',()=>{
 const item=normalizeMusicResult(song);assert.equal(item.playable,false);assert.equal(item.duration,200);
 assert.equal(item.url,undefined);assert.equal(item.previewUrl,undefined);assert.equal(item.artwork,undefined);
 assert.match(item.spotify,/open.spotify.com\/search\/Example%20Artist/);
 for(const trackViewUrl of ['javascript:alert(1)','https://music.apple.com.evil.test/12','https://user@music.apple.com/12'])assert.equal(normalizeMusicResult({...song,trackViewUrl}),null);
});
test('artist and album entities normalize their own IDs and titles',()=>{
 assert.equal(normalizeMusicResult({artistId:2,artistName:'Artist',artistLinkUrl:'https://music.apple.com/us/artist/2'},'artists').title,'Artist');
 assert.equal(normalizeMusicResult({collectionId:3,collectionName:'Album',collectionViewUrl:'https://music.apple.com/us/album/3'},'albums').id,'3');
 const url=searchURL('a & b','albums','bitchordSearch_123');assert.equal(url.searchParams.get('term'),'a & b');assert.equal(url.searchParams.get('entity'),'album');
 assert.throws(()=>searchURL('test','songs','alert(1)'));assert.throws(()=>searchURL('test','videos'));
});
test('exact artist matches rank ahead of incidental title matches, without duplicates',()=>{
 const other={id:'1',type:'songs',title:'Bruno Mars tribute',artist:'Other'};
 const exact={id:'2',type:'songs',title:'Song',artist:'Bruno Mars'};
 assert.deepEqual(rankMusicResults([other,exact,exact],'Bruno Mars'),[exact,other]);
});
test('recent listening reconstructs official streams and limits deduplicated history',()=>{
 let recent=[];for(let i=0;i<15;i++)recent=rememberTrack(recent,{id:`audius:a${i}`,title:`Song ${i}`,url:'https://untrusted.test',artwork:'javascript:alert(1)'});
 assert.equal(recent.length,12);assert.equal(recent[0].artwork,'');assert.match(recent[0].url,/^https:\/\/api.audius.co\/v1\/tracks\/a14\/stream/);
 recent=rememberTrack(recent,recent[3]);assert.equal(new Set(recent.map(t=>t.id)).size,12);
 assert.deepEqual(readRecent({getItem:()=>'{bad'}),[]);assert.deepEqual(readRecent({getItem:()=>JSON.stringify([{id:'audius:../../evil'}])}),[]);
});
