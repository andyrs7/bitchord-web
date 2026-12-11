import {TASTE_KEY,readTaste,signal,preferences,recommend} from './recommendations.js?v=9';
import {catalogTracks} from './catalog.js?v=9';
const $=selector=>document.querySelector(selector);
const node=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
export function mountTaste({playTrack,audioCard,onSearch}){
 let taste;try{taste=readTaste(localStorage);}catch{taste={version:1,songs:[]};}
 let pool=[],generation=0,controller=null,debounce,mix=[],statusMessage='';
 function persist(){try{localStorage.setItem(TASTE_KEY,JSON.stringify(taste));statusMessage='';}catch{statusMessage='Preferences are available for this session only; browser storage is unavailable.';}}
 function buttons(track){
  const group=node('div');group.className='taste-actions';
  for(const [action,label] of [['like','Like'],['save','Save to My mix']]){
   const b=node('button',label);b.dataset.tasteAction=action;b.dataset.songId=track.id;b.setAttribute('aria-label',`${label}: ${track.title}`);
   const row=taste.songs.find(row=>row.song.id===track.id),active=Boolean(row?.[action==='like'?'liked':'saved']);b.setAttribute('aria-pressed',String(active));if(active)b.textContent=action==='like'?'Liked':'Saved to My mix';
   b.onclick=()=>{taste=signal(taste,track,action);persist();render();schedule();};group.append(b);
  }return group;
 }
 function paintButtons(){document.querySelectorAll('[data-taste-action]').forEach(b=>{
  const row=taste.songs.find(row=>row.song.id===b.dataset.songId),active=Boolean(row?.[b.dataset.tasteAction==='like'?'liked':'saved']);
  b.setAttribute('aria-pressed',String(active));b.textContent=b.dataset.tasteAction==='like'?(active?'Liked':'Like'):(active?'Saved to My mix':'Save to My mix');
 });}
 function render(){
  const prefs=preferences(taste);mix=recommend(pool,taste);
  $('#taste-status').textContent=statusMessage||(prefs.artists.length?`Learning from ${prefs.artists.map(([artist])=>artist).join(', ')}. Likes and saved songs count most.`:'Start with trending music. Play, like or save songs to teach your mix.');
  const chips=$('#taste-artists');chips.replaceChildren();for(const [artist] of prefs.artists){const b=node('button',`More ${artist}`);b.onclick=()=>onSearch(artist);chips.append(b);}
  const list=$('#for-you-tracks');list.replaceChildren();mix.forEach(track=>{const card=audioCard(track,mix);card.append(node('small',track.reason));list.append(card);});
  $('#play-your-mix').disabled=!mix.length;
  const saved=taste.songs.filter(row=>row.saved).map(row=>row.song),shelf=$('#my-mix-tracks');shelf.replaceChildren();$('#my-mix-section').hidden=!saved.length;
  for(const track of saved){if(track.provider==='Audius')shelf.append(audioCard(track,saved.filter(song=>song.provider==='Audius')));
   else {const card=node('article');card.className='music-card saved-catalog';card.append(node('strong',track.title),node('small',track.artist));const b=node('button','Find this song');b.onclick=()=>onSearch(`${track.title} ${track.artist}`);card.append(b,buttons(track));shelf.append(card);}}
  paintButtons();
 }
 async function refresh(){
  clearTimeout(debounce);const id=++generation;controller?.abort();controller=new AbortController();const active=controller,timer=setTimeout(()=>active.abort(),12000);
  const prefs=preferences(taste);$('#mix-status').textContent='Building your suggestions...';
  const requests=prefs.genres.slice(0,2).map(([genre])=>catalogTracks({genre,signal:active.signal}));
  if(prefs.artists[0])requests.push(catalogTracks({query:prefs.artists[0][0],signal:active.signal}));
  try{const outcomes=await Promise.allSettled(requests);if(id!==generation)return;
   const extra=outcomes.flatMap(result=>result.status==='fulfilled'?result.value:[]);pool=[...base,...extra];render();
   $('#mix-status').textContent=outcomes.some(result=>result.status==='rejected')?'Some suggestions could not load. Showing available music.':prefs.artists.length?'A simple taste-based mix, with a few trending discoveries. Audius versions may include remixes or covers.':'Trending Audius tracks to get you started.';
  }finally{clearTimeout(timer);}
 }
 let base=[];
 function schedule(){clearTimeout(debounce);debounce=setTimeout(refresh,1500);}
 $('#play-your-mix').onclick=()=>{if(mix.length)playTrack(mix[0],mix);};
 $('#refresh-your-mix').onclick=refresh;
 $('#reset-taste').onclick=()=>{controller?.abort();generation++;clearTimeout(debounce);taste={version:1,songs:[]};persist();pool=[...base];render();$('#mix-status').textContent='Taste reset. Starting with trending music again.';};
 return {start:render,buttons,record(track){taste=signal(taste,track,'play');persist();render();schedule();},setPopular(tracks){base=tracks;pool=tracks;render();schedule();},repaint:paintButtons};
}
