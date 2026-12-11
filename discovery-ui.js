import { catalogTracks, featured, embedURL } from './catalog.js?v=6';
import { mountPlaylists } from './playlist-ui.js?v=6';

const $=selector=>document.querySelector(selector);
function element(tag,text,className) {const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;}
function link(text,url) {const node=element('a',text);node.href=url;node.target='_blank';node.rel='noopener noreferrer';return node;}

export function mountDiscovery({playTrack,pauseLocal}) {
  let request=0,controller=null,currentGenre='',embedding=null,view='Home';
  function closeEmbed() {
    $('#embed-host').replaceChildren();$('#provider-player').hidden=true;embedding=null;
  }
  function showEmbed(item,title) {
    const src=embedURL(item,location.origin);
    pauseLocal();closeEmbed();embedding=item;
    const frame=element('iframe');frame.src=src;frame.title=`${item.provider}: ${title || 'Music player'}`;
    frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.className=item.provider==='YouTube'?'youtube-frame':'spotify-frame';
    $('#embed-host').append(frame);$('#provider-title').textContent=title || `${item.provider} player`;
    $('#provider-hint').textContent=item.provider==='YouTube'
      ? 'YouTube official player. Tap Play in the video. Availability depends on the uploader and your region. YouTube playback stops when this page is hidden; use the official app for background listening.'
      : 'Spotify official player. Tap Play inside it. Spotify decides whether full playback, sign-in or a preview is available. Saving a playlist link does not unlock Premium playback.';
    $('#provider-open').href=item.url;$('#provider-open').textContent=`Open in ${item.provider} ↗`;
    $('#provider-player').hidden=false;$('#provider-player').scrollIntoView({behavior:'smooth',block:'start'});
  }
  $('#provider-close').onclick=closeEmbed;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&embedding?.provider==='YouTube')closeEmbed();});

  function videoCard(track) {
    const card=element('article',null,'music-card');
    const button=element('button');button.setAttribute('aria-label',`Play ${track.title} on YouTube`);
    const image=element('img');image.src=`https://i.ytimg.com/vi/${track.id}/hqdefault.jpg`;image.alt='';image.loading='lazy';
    button.append(image,element('strong',track.title),element('span',track.artist,'muted'),element('small','YouTube · official player'));
    button.onclick=()=>showEmbed({provider:'YouTube',kind:'video',id:track.id,url:`https://www.youtube.com/watch?v=${track.id}`},track.title);
    card.append(button);return card;
  }
  featured.forEach(track=>$('#featured-music').append(videoCard(track)));
  function audioCard(track,collection) {
    const card=element('article',null,'music-card'),button=element('button');
    button.setAttribute('aria-label',`Play ${track.title} by ${track.artist}`);
    const image=element('img');image.src=track.artwork || './assets/icon-original.png';image.alt='';image.loading='lazy';
    image.onerror=()=>{image.onerror=null;image.src='./assets/icon-original.png';};
    button.append(image,element('strong',track.title),element('span',track.artist,'muted'),element('small','Audius · stream'));
    button.onclick=()=>playTrack(track,collection);card.append(button,link('View on Audius ↗',track.source));return card;
  }
  async function loadMusic({query='',genre=currentGenre,latest=false}={}) {
    const sequence=++request;controller?.abort();controller=new AbortController();
    const activeController=controller, timer=setTimeout(()=>activeController.abort(),15000);
    const provider=$('#catalog-provider').value;
    $('#catalog-heading').textContent=query ? `Results for “${query}”` : latest?'Fresh picks on Audius':'Discover on Audius';
    $('#catalog-status').textContent='Loading music...';$('#catalog-results').replaceChildren();
    $('#youtube-search').href=`https://www.youtube.com/results?search_query=${encodeURIComponent((query || 'new music releases')+' official music')}`;
    try {
      if(provider==='youtube'&&query) {
        const local=featured.filter(t=>`${t.title} ${t.artist}`.toLowerCase().includes(query.toLowerCase()));
        const videos=local;
        if(sequence!==request)return;
        videos.forEach(track=>$('#catalog-results').append(videoCard(track)));
        $('#catalog-status').textContent=`${videos.length} matches in the featured selection. Use Search more music on YouTube below for its full catalog and new releases.`;
      } else {
        const collection=await catalogTracks({query,genre,latest,signal:controller.signal});
        if(sequence!==request)return;
        collection.forEach(track=>$('#catalog-results').append(audioCard(track,collection)));
        $('#catalog-status').textContent=collection.length?`${collection.length} streamable tracks on Audius. Catalog and new releases update from Audius; artists and versions may differ from Spotify or YouTube.`:'No streamable tracks found on Audius. Try another artist, or choose YouTube.';
      }
    }catch(error){if(sequence===request)$('#catalog-status').textContent=error.name==='AbortError'?'Music loading timed out. Tap Refresh or try the featured YouTube songs.':error.message;}
    finally{clearTimeout(timer);}
  }
  $('#music-search').onsubmit=event=>{event.preventDefault();loadMusic({query:$('#catalog-query').value.trim(),genre:''});};
  $('#refresh-catalog').onclick=()=>loadMusic({query:$('#catalog-query').value.trim()});
  document.querySelectorAll('[data-genre]').forEach(button=>{button.onclick=()=>{
    currentGenre=button.dataset.genre;$('#catalog-provider').value='audius';$('#catalog-query').value='';
    document.querySelectorAll('[data-genre]').forEach(node=>node.setAttribute('aria-pressed',String(node===button)));
    loadMusic({genre:currentGenre});
  };});
  $('#fresh-music').onclick=()=>{$('#catalog-provider').value='audius';loadMusic({latest:true,genre:''});};
  const playlists=mountPlaylists({showEmbed});
  loadMusic();
  return { closeEmbed, show(name) {
    if(view!==name)closeEmbed();view=name;
    $('#discover').hidden=name==='Library';playlists.show(name);
  }};
}
