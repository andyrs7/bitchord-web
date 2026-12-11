import test from 'node:test';
import assert from 'node:assert/strict';
import {mountTaste} from '../taste-ui.js';
import {TASTE_KEY} from '../recommendations.js';
test('likes and saved mix persist across mounting, reset clears them without deleting other data',()=>{
 const elements=new Map(),buttons=[];
 class Element{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.textContent='';}append(...els){this.children.push(...els);}replaceChildren(...els){this.children=els;}setAttribute(k,v){this.attributes[k]=v;}}
 const get=id=>{if(!elements.has(id))elements.set(id,new Element('div'));return elements.get(id);};
 globalThis.document={querySelector:get,querySelectorAll:()=>buttons,createElement:tag=>{const e=new Element(tag);if(tag==='button')buttons.push(e);return e;}};
 const data=new Map([['bitchord-playlist-links','keep']]);globalThis.localStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 const track={id:'audius:abc',title:'Example',artist:'Favorite',genre:'Pop'};
 let taste;const mount=()=>mountTaste({playTrack(){},onSearch(){},audioCard:t=>{const card=new Element('article');card.append(taste.buttons(t));return card;}});
 taste=mount();taste.start();const actions=taste.buttons(track);actions.children[0].onclick();actions.children[1].onclick();
 assert.equal(JSON.parse(data.get(TASTE_KEY)).songs[0].liked,true);assert.equal(get('#my-mix-section').hidden,false);
 // A fresh UI controller paints persisted selections before any new interaction.
 get('#reset-taste').onclick(); // also cancel the first controller's pending request
 data.set(TASTE_KEY,JSON.stringify({version:1,songs:[{song:track,plays:1,liked:true,saved:true}]}));
 taste=mount();taste.start();const restored=taste.buttons(track);assert.equal(restored.children[0].attributes['aria-pressed'],'true');assert.equal(restored.children[1].textContent,'Saved to My mix');
 get('#reset-taste').onclick();assert.equal(JSON.parse(data.get(TASTE_KEY)).songs.length,0);assert.equal(get('#my-mix-section').hidden,true);assert.equal(data.get('bitchord-playlist-links'),'keep');
 delete globalThis.document;delete globalThis.localStorage;
});
