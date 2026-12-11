import test from 'node:test';
import assert from 'node:assert/strict';
import {parseShareLink,readSavedLinks,addSavedLink,writeSavedLinks,PLAYLIST_KEY} from '../playlist-links.js';
const spotify='https://open.spotify.com/playlist/0123456789ABCDEFGHIJKL';
test('pasted share text and tracking variants resolve to one canonical playlist',()=>{
  const item=parseShareLink(`Listen to this: ${spotify}?si=example&utm_source=copy-link`);
  assert.equal(item.url,spotify);assert.equal(item.embedded,true);
  const first=addSavedLink([],item,'Road trip');
  const second=addSavedLink(first.items,parseShareLink(spotify+'?si=different'));
  assert.equal(second.items.length,1);assert.equal(second.duplicate,true);assert.equal(second.items[0].name,'Road trip');
});
test('YouTube Music playlists preserve list identity and remove video/tracking context',()=>{
  const item=parseShareLink('https://music.youtube.com/watch?v=kPa7bsKwL-c&list=PL0123456789abcdef&si=test');
  assert.equal(item.kind,'playlist');assert.equal(item.url,'https://www.youtube.com/playlist?list=PL0123456789abcdef');
  assert.equal(item.embedded,true);
});
test('Pandora, other music services and short links are explicitly external-only',()=>{
  for(const [url,provider] of [
    ['https://www.pandora.com/playlist/PL:123456','Pandora'],
    ['https://pandora.app.link/VPg2eHuxqZb','Pandora'],
    ['https://spotify.link/AbCd123','Spotify'],
    ['https://music.apple.com/us/playlist/study/pl.12345','Apple Music'],
    ['https://soundcloud.com/artist/sets/playlist','SoundCloud'],
    ['https://www.deezer.com/playlist/12345','Deezer'],
    ['https://tidal.com/browse/playlist/example','TIDAL'],
    ['https://music.amazon.com/playlists/example','Amazon Music']]) {
    const item=parseShareLink(url);assert.equal(item.provider,provider);assert.equal(item.embedded,false);
  }
});
test('rejects phishing domains, unsafe protocols, credentials and account URLs',()=>{
  for(const value of ['javascript:alert(1)','http://www.pandora.com/playlist/123',
    'https://pandora.com.evil.example/playlist/123','https://user:password@www.pandora.com/playlist/123',
    'https://music.apple.com/login','https://www.pandora.com/account/settings',
    spotify+'?access_token=private',spotify+' https://youtu.be/kPa7bsKwL-c',
    'https://example.com/playlist/123'])assert.throws(()=>parseShareLink(value),value);
});
test('saved links survive reload with names, and tampered storage is revalidated',()=>{
  const map=new Map(),storage={getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)};
  const added=addSavedLink([],parseShareLink(spotify),'Favorites');writeSavedLinks(storage,added.items);
  assert.equal(readSavedLinks(storage)[0].name,'Favorites');
  map.set(PLAYLIST_KEY,JSON.stringify([{url:'javascript:alert(1)',name:'bad'},...added.items,...added.items]));
  const saved=readSavedLinks(storage);assert.equal(saved.length,1);assert.equal(saved[0].provider,'Spotify');
});
test('storage failures and shelf capacity are surfaced instead of claiming persistence',()=>{
  assert.throws(()=>writeSavedLinks({setItem(){throw new Error('quota');}},[]),/quota/);
  assert.throws(()=>readSavedLinks({getItem(){return '{bad json';}}));
  assert.throws(()=>addSavedLink(Array.from({length:100},(_,n)=>({url:'https://example.org/'+n})),parseShareLink(spotify)),/100 saved links/);
});
