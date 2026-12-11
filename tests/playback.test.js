// App-level state tests with media/DOM/storage doubles. These do not claim Safari playback.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { audioURL, buildQueue, formatTime } from '../player-state.js';
class Element {
  constructor() { this.children=[]; this.attributes={}; this.listeners={}; this.value=''; this.textContent=''; this.dataset={}; }
  append(...items) {this.children.push(...items);}
  replaceChildren(...items) {this.children=[...items]; this.textContent='';}
  setAttribute(key,value) {this.attributes[key]=value;}
  removeAttribute(key) {delete this.attributes[key];}
  addEventListener(name,fn) {(this.listeners[name] ||= []).push(fn);}
  emit(name) {for(const fn of this.listeners[name] || []) fn();}
  querySelector() {return this.image ||= new Element();}
  focus() {} reset() {} click() {this.onclick?.();}
}
async function boot({saved=[],session={},storage=true,failDelete=false}={}) {
  const elements = new Map();
  const get = key => {if(!elements.has(key)) elements.set(key,new Element()); return elements.get(key);};
  const audio=get('#audio'); Object.assign(audio,{paused:true,ended:false,currentTime:0,duration:120,playbackRate:1});
  audio.pause=()=>{audio.paused=true;audio.emit('pause');};
  audio.play=()=>{audio.paused=false;audio.ended=false;audio.emit('play');return Promise.resolve();};
  audio.load=()=>{audio.currentTime=0;audio.duration=NaN;};
  const data = new Map(saved.map(t=>[t.id,t]));
  const local = new Map([['bitchord-session',JSON.stringify(session)]]);
  const handlers={}, revoked=[];
  const buttons=['toggle','toggle','previous','next','next','repeat','shuffle'].map(action=>{
    const element=new Element();element.dataset.action=action;return element;
  });
  for(const button of buttons) if(!elements.has(`[data-action=${button.dataset.action}]`)) elements.set(`[data-action=${button.dataset.action}]`,button);
  const document={createElement:()=>new Element(),addEventListener(){},querySelector:get,
    querySelectorAll:selector=>selector==='[data-action]'?buttons:selector==='[data-tab]'?[]:
      selector==='.play-icon'?[new Element(),new Element()]:buttons.filter(b=>`[data-action=${b.dataset.action}]`===selector)};
  const db={close(){},transaction(){
    const tx={error:new Error('delete failed')};
    tx.objectStore=()=>({getAll:()=>({result:[...data.values()]}),
      put:track=>{data.set(track.id,track);return {};},delete:id=>{if(!failDelete)data.delete(id);return {};}});
    queueMicrotask(()=>{if(failDelete && tx.mode==='readwrite') tx.onerror?.();else tx.oncomplete?.();});
    return tx;
  }};
  if(failDelete) { const original=db.transaction;db.transaction=(name,mode)=>{const tx=original();tx.mode=mode;return tx;}; }
  const indexedDB={open(){if(!storage)throw new Error('storage denied');const request={result:db};queueMicrotask(()=>request.onsuccess());return request;}};
  class ObjectURL extends URL {static createObjectURL(){return 'blob:fixture-'+Math.random();}static revokeObjectURL(url){revoked.push(url);}}
  const navigator={audioSession:{},mediaSession:{setActionHandler:(name,fn)=>handlers[name]=fn,setPositionState(){}}};
  let discoveryActions;
  const context=vm.createContext({document,navigator,indexedDB,URL:ObjectURL,location:{href:'https://example.github.io/bitchord-web/'},
    localStorage:{getItem:key=>local.get(key),setItem:(key,value)=>local.set(key,value)},
    MediaMetadata:class{constructor(value){Object.assign(this,value);}},audioURL,buildQueue,formatTime,
    console,queueMicrotask,mountDiscovery:options=>{discoveryActions=options;return {closeEmbed(){},show(){},record(){}};}});
  context.window=context;context.addEventListener=()=>{};
  const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
  vm.runInContext(source+'\nglobalThis.api={select,next,previous,removeTrack,add,seekTo,actions,saveSession,state:()=>({tracks,currentId,queue,history,repeat,shuffle,ready})};',context);
  await new Promise(resolve=>setImmediate(resolve));
  return {api:context.api,audio,get,navigator,handlers,revoked,data,local,discoveryActions};
}
const tracks=['a','b','c'].map(id=>({id,title:`Track ${id}`,url:`https://example.org/${id}.mp3`,created:id.charCodeAt(0)}));
test('discovery play stays in browsing and queue shortcuts preserve next-song order',async()=>{
 const h=await boot({saved:tracks});h.discoveryActions.playTrack(tracks[0],tracks);
 assert.equal(h.api.state().currentId,'a');assert.equal(h.audio.paused,false);
 assert.notEqual(h.get('#library').hidden,true);
 const extra={id:'audius:extra',title:'Extra',url:'https://example.org/extra.mp3'};
 h.discoveryActions.enqueue(extra,true);assert.equal(h.api.state().queue[0],extra.id);
 h.api.next();assert.equal(h.api.state().currentId,extra.id);
 h.discoveryActions.enqueue(tracks[0],false);assert.equal(h.api.state().queue.at(-1),'a');
});
test('startup loads saved library without autoplay and restores position on metadata',async()=>{
  const h=await boot({saved:tracks,session:{currentId:'b',position:42,repeat:'all'}});
  assert.equal(h.api.state().currentId,'b');assert.equal(h.audio.paused,true);
  h.audio.emit('loadedmetadata');assert.equal(h.audio.currentTime,42);
  assert.equal(h.navigator.mediaSession.metadata.title,'Track b');
});
test('queue progression, previous history and repeat modes',async()=>{
  const h=await boot({saved:tracks});h.api.select('a');h.api.next();assert.equal(h.api.state().currentId,'b');
  h.audio.currentTime=0;h.api.previous();assert.equal(h.api.state().currentId,'a');
  h.api.select('c');h.audio.ended=true;h.audio.emit('ended');assert.equal(h.api.state().currentId,'c');
  h.api.actions.repeat();h.audio.emit('ended');assert.equal(h.api.state().currentId,'a');
  h.api.actions.repeat();h.audio.currentTime=120;h.audio.emit('ended');
  assert.equal(h.api.state().currentId,'a');assert.equal(h.audio.currentTime,0);
});
test('OS controls update the same player, including bounded seek and pause',async()=>{
  const h=await boot({saved:tracks});h.api.select('b');h.handlers.seekto({seekTime:999});assert.equal(h.audio.currentTime,120);
  h.handlers.seekbackward({seekOffset:20});assert.equal(h.audio.currentTime,100);
  h.handlers.pause();assert.equal(h.audio.paused,true);assert.equal(h.navigator.mediaSession.playbackState,'paused');
  h.handlers.play();assert.equal(h.audio.paused,false);h.handlers.nexttrack();assert.equal(h.api.state().currentId,'c');
});
test('switching imported tracks releases old blob URLs, removing current clears session',async()=>{
  const h=await boot({saved:tracks.map(t=>({...t,file:{size:10}}))});h.api.select('a');h.api.select('b');
  assert.equal(h.revoked.length,1);await h.api.removeTrack('b');assert.equal(h.revoked.length,2);
  assert.equal(h.api.state().currentId,null);assert.equal(h.navigator.mediaSession.metadata,null);assert.equal(h.data.has('b'),false);
});
test('stale play rejection cannot overwrite the new track notice',async()=>{
  const h=await boot({saved:tracks});let reject;
  h.audio.play=()=>new Promise((_,r)=>{reject=r;});h.api.select('a');
  h.audio.play=()=>Promise.resolve();h.api.select('b');reject(new Error('old request failed'));
  await Promise.resolve();assert.equal(h.get('#notice').textContent,'');
});
test('session-only mode still imports and plays, rejects empty/non-audio files',async()=>{
  const h=await boot({storage:false});const target={files:[{name:'music.wav',type:'audio/wav',size:100},{name:'bad.txt',type:'text/plain',size:10},{name:'empty.mp3',type:'audio/mpeg',size:0}],value:'x'};
  await h.get('#files').onchange({target});assert.equal(h.api.state().tracks.length,1);
  assert.match(h.get('#notice').textContent,/2 empty or non-audio/);h.api.actions.toggle();assert.equal(h.audio.paused,false);
});
test('failed persistent deletion leaves the saved and visible library consistent',async()=>{
  const h=await boot({saved:tracks,failDelete:true});await h.api.removeTrack('b');
  assert.equal(h.api.state().tracks.length,3);assert.equal(h.data.has('b'),true);assert.match(h.get('#notice').textContent,/Could not remove/);
});
