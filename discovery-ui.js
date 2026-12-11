import {mountTaste} from './taste-ui.js?v=9';
import {catalogTracks,embedURL} from './catalog.js?v=9';
import {mountPlaylists} from './playlist-ui.js?v=9';
import {searchMusic} from './music-search.js?v=9';
import {readRecent,rememberTrack,HISTORY_KEY} from './listening-history.js?v=9';
import {formatTime} from './player-state.js';
const $=selector=>document.querySelector(selector);
function element(tag,text,className){const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e;}
function external(text,url){const a=element('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}

export function mountDiscovery({playTrack,pauseLocal,enqueue}) {
  let view='Home',type='songs',query='',genre='',weekly=false,sequence=0,controller=null,debounce,embedding=null;
  let home=[],results=[],recent=readRecent(localStorage),homeReady=false;
  const image=track=>{const img=element('img');img.src=track.artwork||'./assets/icon-original.png';img.alt='';img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src='./assets/icon-original.png';};return img;};
  function closeEmbed(){$('#embed-host').replaceChildren();$('#provider-player').hidden=true;embedding=null;}
  function showEmbed(item,title){
    const src=embedURL(item,location.origin);pauseLocal();closeEmbed();embedding=item;
    const frame=element('iframe');frame.src=src;frame.title=`${item.provider}: ${title||'Music player'}`;
    frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';frame.className=item.provider==='YouTube'?'youtube-frame':'spotify-frame';
    $('#embed-host').append(frame);$('#provider-title').textContent=title||`${item.provider} player`;
    $('#provider-hint').textContent=item.provider==='YouTube'?'Official YouTube player. Video stays visible; playback stops when this page is hidden.'
      :'Official Spotify player. Spotify decides whether playback is a preview or requires sign-in/subscription.';
    $('#provider-open').href=item.url;$('#provider-open').textContent=`Open in ${item.provider}`;
    $('#provider-player').hidden=false;$('#provider-player').scrollIntoView({behavior:'smooth',block:'start'});
  }
  $('#provider-close').onclick=closeEmbed;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&embedding?.provider==='YouTube')closeEmbed();});
  const playlists=mountPlaylists({showEmbed});
  function songMenu(track){
    const details=element('details',null,'song-menu'),summary=element('summary','•••');summary.setAttribute('aria-label',`Options for ${track.title}`);details.append(summary);
    const panel=element('div');
    for(const [text,first] of [['Play next',true],['Add to queue',false]]){const b=element('button',text);b.onclick=()=>{enqueue(track,first);details.open=false;};panel.append(b);}
    panel.append(external('View on Audius',track.source));details.append(panel);return details;
  }
  function audioRow(track,collection,index){
    const row=element('article',null,'song-row');
    const play=element('button',null,'song-main');play.setAttribute('aria-label',`Play ${track.title} by ${track.artist}`);
    const text=element('span',null,'song-copy');text.append(element('strong',track.title),element('small',track.artist));
    play.append(image(track),text,element('span','▶','row-play'));play.onclick=()=>playTrack(track,collection);
    row.append(play,element('span',formatTime(track.duration),'row-duration'),songMenu(track));row.append(taste.buttons(track));return row;
  }
  function audioCard(track,collection){
    const card=element('article',null,'music-card'),button=element('button');button.setAttribute('aria-label',`Play ${track.title} by ${track.artist}`);
    button.append(image(track),element('strong',track.title),element('span',track.artist,'muted'));button.onclick=()=>playTrack(track,collection);
    card.append(button,taste.buttons(track));return card;
  }
  const taste=mountTaste({playTrack,audioCard,onSearch:term=>{$('#catalog-query').value=term;query=term;type='songs';enterSearch();runSearch();}});
  taste.start();
  function renderRecent(){const list=$('#recent-tracks');list.replaceChildren();recent.slice(0,8).forEach(track=>list.append(audioCard(track,recent)));$('#recent-section').hidden=!recent.length;}
  function record(track){taste.record(track);recent=rememberTrack(recent,track);try{localStorage.setItem(HISTORY_KEY,JSON.stringify(recent));}catch{}renderRecent();}
  function renderAudio(collection){
    const list=$('#catalog-results');list.replaceChildren();list.className=view==='Home'?'music-grid':'song-list';
    collection.forEach((track,index)=>list.append(view==='Home'?audioCard(track,collection):audioRow(track,collection,index)));
    $('#play-collection').hidden=!collection.length;$('#play-collection').onclick=()=>playTrack(collection[0],collection);
  }
  function renderService(items){
    const list=$('#service-results');list.replaceChildren();
    items.forEach((item,index)=>{
      const row=element('article',null,'song-row service-song');
      const glyph=element('span',type==='artists'?'A':type==='albums'?'LP':'\u266b','catalog-glyph');glyph.setAttribute('aria-hidden','true');
      const text=element('div',null,'song-copy');text.append(element('strong',item.title),element('small',type==='artists'?'Artist':`${item.artist}${type==='songs'&&item.album?' - '+item.album:''}`));
      const links=element('div',null,'service-links');links.append(external('Apple Music',item.source),external('Spotify',item.spotify));
      row.append(glyph,text,links);if(type==='songs')row.append(taste.buttons({...item,id:'catalog:'+item.id}));list.append(row);
    });
  }
  function state(){
    $('#home-features').hidden=view!=='Home';$('#service-panel').hidden=view!=='Search'||query.length<2;
    $('#search-tabs').hidden=view!=='Search';$('#search-empty').hidden=view!=='Search'||query.length>=2;
    $('#audio-panel').hidden=view==='Search'&&(query.length<2||type!=='songs');
    $('#service-heading').textContent={songs:'Songs',artists:'Artists',albums:'Albums'}[type];
    $('#catalog-heading').textContent=view==='Search'?'Play here':weekly?'This week':'Trending on Audius';
    $('#discover').hidden=view==='Library';playlists.show(view);
    document.querySelectorAll('[data-search-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.searchType===type)));
  }
  async function loadHome(){
    const id=++sequence;controller?.abort();controller=new AbortController();const active=controller,timer=setTimeout(()=>active.abort(),15000);
    $('#catalog-status').textContent='Finding music...';
    try{const songs=await catalogTracks({genre,latest:weekly,signal:active.signal});if(id!==sequence)return;home=songs;homeReady=true;if(!genre&&!weekly)taste.setPopular(home);renderAudio(home);taste.repaint();$('#catalog-status').textContent=`${home.length} songs ready to play · Audius`;}
    catch(error){if(id===sequence)$('#catalog-status').textContent=error.name==='AbortError'?'Music loading timed out. Tap Refresh to retry.':error.message;}
    finally{clearTimeout(timer);}
  }
  async function runSearch(){
    clearTimeout(debounce);query=$('#catalog-query').value.trim();
    const id=++sequence;controller?.abort();controller=new AbortController();const active=controller;
    state();$('#service-results').replaceChildren();$('#catalog-results').replaceChildren();$('#play-collection').hidden=true;
    if(query.length<2)return;
    $('#service-status').textContent='Searching songs and artists...';$('#catalog-status').textContent='Finding playable audio...';
    const catalog=searchMusic(query,type,{signal:active.signal}).then(items=>{
      if(id!==sequence)return;renderService(items);$('#service-status').textContent=items.length?`${items.length} ${type} found. Open a service to listen.`:'No catalog matches. Try the artist and song title together.';
    }).catch(error=>{if(id===sequence&&error.name!=='AbortError')$('#service-status').textContent=error.message;});
    const timer=setTimeout(()=>{active.abort();if(id===sequence)$('#catalog-status').textContent='Audio search timed out. Tap Refresh to retry.';},15000);
    const audio=type==='songs'?catalogTracks({query,signal:active.signal}).then(items=>{
      if(id!==sequence)return;results=items;renderAudio(items);$('#catalog-status').textContent=items.length?`${items.length} full Audius tracks. Check artist/version; these may include remixes and covers.`:'No matching audio available here. Use a catalog match above to open its music service.';
    }).catch(error=>{if(id===sequence&&error.name!=='AbortError')$('#catalog-status').textContent=error.message;}):Promise.resolve();
    await Promise.allSettled([catalog,audio]);clearTimeout(timer);
  }
  function enterSearch(){document.querySelector('[data-tab="Search"]').click();}
  $('#music-search').onsubmit=event=>{event.preventDefault();if(view!=='Search')enterSearch();runSearch();};
  $('#catalog-query').oninput=()=>{query=$('#catalog-query').value.trim();if(view!=='Search')enterSearch();clearTimeout(debounce);debounce=setTimeout(runSearch,650);};
  $('#catalog-query').onsearch=()=>{if(!$('#catalog-query').value)runSearch();};
  $('#home-search').onclick=()=>{enterSearch();$('#catalog-query').focus();};
  document.querySelectorAll('[data-suggestion]').forEach(button=>{button.onclick=()=>{$('#catalog-query').value=button.dataset.suggestion;query=button.dataset.suggestion;enterSearch();runSearch();};});
  document.querySelectorAll('[data-search-type]').forEach(button=>{button.onclick=()=>{type=button.dataset.searchType;runSearch();};});
  document.querySelectorAll('[data-genre]').forEach(button=>{button.onclick=()=>{genre=button.dataset.genre;weekly=false;document.querySelectorAll('[data-genre]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));loadHome();};});
  $('#fresh-music').onclick=()=>{weekly=true;genre='';state();loadHome();};
  $('#refresh-catalog').onclick=()=>view==='Search'?runSearch():loadHome();
  renderRecent();state();loadHome();
  return {closeEmbed,record,show(name){
    if(view!==name)closeEmbed();view=name;query=$('#catalog-query').value.trim();state();
    if(name==='Home'){clearTimeout(debounce);controller?.abort();sequence++;renderAudio(home);taste.repaint();$('#catalog-status').textContent=homeReady?`${home.length} songs ready to play · Audius`:'Finding music...';if(!homeReady)loadHome();}
    if(name==='Search'&&query.length<2){$('#service-results').replaceChildren();$('#catalog-results').replaceChildren();}
    else if(name==='Search'){clearTimeout(debounce);debounce=setTimeout(runSearch,0);}
  }};
}
