import test from 'node:test';
import assert from 'node:assert/strict';
import {safeHTTPS,normalizeAudius,parseProviderLink,embedURL,featured,catalogTracks} from '../catalog.js';
test('only public streamable ungated Audius tracks enter playback',()=>{
  const item={id:'ABC123',title:'Track',is_streamable:true,user:{name:'Artist'},artwork:{'480x480':'javascript:bad'},permalink:'/artist/song'};
  const track=normalizeAudius(item);assert.equal(track.artwork,'');assert.equal(track.artist,'Artist');
  assert.equal(track.source,'https://audius.co/artist/song');assert.match(track.url,/tracks\/ABC123\/stream/);
  assert.equal(track.transient,true);
  for(const override of [{is_streamable:false},{is_stream_gated:true},{is_available:false},{is_delete:true},{access:{stream:false}},{id:'../private'}])assert.equal(normalizeAudius({...item,...override}),null);
});
test('external resources require HTTPS without embedded credentials',()=>{
  for(const url of ['javascript:alert(1)','http://example.org','https://a:b@example.org','file:///tmp/test'])assert.equal(safeHTTPS(url),'');
  assert.equal(safeHTTPS('https://example.org/art'),'https://example.org/art');
});
test('provider links parse only exact official hosts and valid IDs',()=>{
  assert.equal(parseProviderLink('https://music.youtube.com/watch?v=kPa7bsKwL-c').id,'kPa7bsKwL-c');
  assert.equal(parseProviderLink('https://youtu.be/e-fA-gBCkj0?t=2').kind,'video');
  assert.equal(parseProviderLink('https://www.youtube.com/playlist?list=PL0123456789abcdef').kind,'playlist');
  assert.equal(parseProviderLink('https://open.spotify.com/playlist/0123456789ABCDEFGHIJKL?si=example').provider,'Spotify');
  for(const value of ['https://youtube.com.example.org/watch?v=kPa7bsKwL-c','http://youtu.be/kPa7bsKwL-c','https://open.spotify.com/playlist/../bad','https://user:pass@youtube.com/watch?v=kPa7bsKwL-c'])assert.throws(()=>parseProviderLink(value));
});
test('YouTube embeds retain visible native controls, inline playback and origin',()=>{
  for(const item of featured) {
    const url=new URL(embedURL({provider:'YouTube',kind:'video',id:item.id},'https://example.github.io'));
    assert.equal(url.hostname,'www.youtube.com');assert.equal(url.searchParams.get('playsinline'),'1');
    assert.equal(url.searchParams.get('origin'),'https://example.github.io');assert.equal(url.searchParams.has('controls'),false);
    assert.equal(url.searchParams.has('autoplay'),false);
  }
  assert.throws(()=>embedURL({provider:'YouTube',kind:'video',id:'bad'},'https://example.org'));
});
test('catalog queries are encoded and provider errors are surfaced',async()=>{
  const original=globalThis.fetch;let requested;
  try {
    globalThis.fetch=async url=>{requested=new URL(url);return {ok:true,json:async()=>({data:[{id:'abc',title:'test',is_streamable:true}]})};};
    const result=await catalogTracks({query:'a&b / test',genre:'Pop'});assert.equal(result.length,1);
    assert.equal(requested.searchParams.get('query'),'a&b / test');assert.equal(requested.searchParams.get('genre'),'Pop');
    globalThis.fetch=async()=>({ok:false,status:429});await assert.rejects(catalogTracks(),/busy/);
    globalThis.fetch=async()=>({ok:true,json:async()=>({bad:[]})});await assert.rejects(catalogTracks(),/unexpected/);
  }finally{globalThis.fetch=original;}
});
