import { config } from './config.js?v=5';
import { catalogTracks, featured, safeHTTPS, parseProviderLink, embedURL, publicYouTubeSearch } from './catalog.js?v=5';
import { SpotifyConnection, YouTubeConnection } from './accounts.js?v=5';

const $=selector=>document.querySelector(selector);
function element(tag,text,className) {const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;}
function link(text,url) {const node=element('a',text);node.href=url;node.target='_blank';node.rel='noopener noreferrer';return node;}
function spotifyItem(item) {return item?.item || item?.track || item;}

export function mountDiscovery({playTrack,pauseLocal}) {
  let request=0,controller=null,currentGenre='',embedding=null,view='Home',accountGeneration=0;
  const spotify=new SpotifyConnection(config.spotifyClientId),youtube=new YouTubeConnection(config.googleClientId);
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
      : 'Spotify official player. Tap Play inside it. Spotify decides whether full playback, sign-in or a preview is available. Connecting playlists does not unlock Premium playback.';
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
        const videos=config.youtubeApiKey?await publicYouTubeSearch(query,config.youtubeApiKey,controller.signal):local;
        if(sequence!==request)return;
        videos.forEach(track=>$('#catalog-results').append(videoCard(track)));
        $('#catalog-status').textContent=config.youtubeApiKey?`${videos.length} videos from YouTube.`
          : `${videos.length} matches in the featured selection. For YouTube's full catalog and new releases, use Search more music on YouTube below. In-app live YouTube search needs owner API setup.`;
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
  $('#provider-link-form').onsubmit=event=>{
    event.preventDefault();try{const item=parseProviderLink($('#provider-link').value);showEmbed(item,`${item.provider} ${item.kind}`);}
    catch(error){$('#catalog-status').textContent=error instanceof TypeError?'Enter a valid provider link.':error.message;}
  };
  function accountState(provider,connected) {
    const prefix=provider==='Spotify'?'spotify':'google';
    $(`#${prefix}-connect`).hidden=connected;
    for(const action of ['refresh','disconnect'])$(`#${prefix}-${action}`).hidden=!connected;
    if(prefix==='spotify')$('#spotify-liked').hidden=!connected;
  }
  function clearConnected() {$('#connected-heading').textContent='';$('#connected-status').textContent='';$('#connected-results').replaceChildren();}
  async function spotifyPlaylists() {
    const generation=accountGeneration;$('#spotify-status').textContent='Loading your Spotify playlists...';
    try {
      const playlists=await spotify.playlists();if(generation!==accountGeneration)return;
      $('#spotify-playlists').replaceChildren();
      playlists.forEach(playlist=>{
        if(!/^[a-zA-Z0-9]{22}$/.test(playlist.id||''))return;
        const row=element('div',null,'playlist-row'),button=element('button',playlist.name || 'Spotify playlist');
        button.onclick=()=>spotifyTracks(playlist.id,playlist.name);
        const open=element('button','Open player');open.onclick=()=>showEmbed({provider:'Spotify',kind:'playlist',id:playlist.id,url:`https://open.spotify.com/playlist/${playlist.id}`},playlist.name);
        row.append(button,open);$('#spotify-playlists').append(row);
      });
      $('#spotify-status').textContent=`${playlists.length} Spotify playlists loaded. Private content follows your granted permissions.`;accountState('Spotify',true);
    }catch(error){if(generation===accountGeneration)$('#spotify-status').textContent=error.message;}
  }
  async function spotifyTracks(id,title) {
    const generation=accountGeneration;clearConnected();$('#connected-heading').textContent=title || 'Liked songs';$('#connected-status').textContent='Loading Spotify tracks...';
    try {
      const entries=id?await spotify.playlistTracks(id):await spotify.likedTracks();if(generation!==accountGeneration)return;
      entries.forEach(entry=>{
        const track=spotifyItem(entry);if(!track)return;
        const row=element('div',null,'playlist-row'),label=element('span',`${track.name || 'Unavailable track'}${track.artists?.length?' — '+track.artists.map(a=>a.name).join(', '):''}`);
        row.append(label);
        if(track.type==='track'&&!track.is_local&&/^[a-zA-Z0-9]{22}$/.test(track.id||'')) {
          const open=element('button','Play on Spotify');open.onclick=()=>showEmbed({provider:'Spotify',kind:'track',id:track.id,url:`https://open.spotify.com/track/${track.id}`},track.name);row.append(open);
        } else row.append(element('small','Unavailable here'));
        $('#connected-results').append(row);
      });
      $('#connected-status').textContent=`${entries.length} Spotify entries loaded. Playback uses Spotify's official player.`;
    }catch(error){if(generation===accountGeneration)$('#connected-status').textContent=error.message;}
  }
  async function googlePlaylists() {
    const generation=accountGeneration;$('#google-status').textContent='Loading your YouTube playlists...';
    try {
      const playlists=await youtube.playlists();if(generation!==accountGeneration)return;
      $('#google-playlists').replaceChildren();
      playlists.forEach(playlist=>{
        if(!/^[a-zA-Z0-9_-]{10,100}$/.test(playlist.id||''))return;
        const row=element('div',null,'playlist-row'),button=element('button',playlist.snippet?.title || 'YouTube playlist');
        button.onclick=()=>googleTracks(playlist.id,playlist.snippet?.title);
        const open=element('button','Open player');open.onclick=()=>showEmbed({provider:'YouTube',kind:'playlist',id:playlist.id,url:`https://www.youtube.com/playlist?list=${playlist.id}`},playlist.snippet?.title);
        row.append(button,open);$('#google-playlists').append(row);
      });
      $('#google-status').textContent=`${playlists.length} YouTube playlists loaded. This may not include all YouTube Music content.`;accountState('YouTube',true);
    }catch(error){if(generation===accountGeneration)$('#google-status').textContent=error.message;}
  }
  async function googleTracks(id,title) {
    const generation=accountGeneration;clearConnected();$('#connected-heading').textContent=title || 'YouTube playlist';$('#connected-status').textContent='Loading YouTube videos...';
    try {
      const entries=await youtube.playlistTracks(id);if(generation!==accountGeneration)return;
      entries.forEach(entry=>{
        const videoId=entry.contentDetails?.videoId || entry.snippet?.resourceId?.videoId;
        if(!/^[a-zA-Z0-9_-]{11}$/.test(videoId||''))return;
        const button=element('button',entry.snippet?.title || 'YouTube video');
        button.onclick=()=>showEmbed({provider:'YouTube',kind:'video',id:videoId,url:`https://www.youtube.com/watch?v=${videoId}`},entry.snippet?.title);
        $('#connected-results').append(button);
      });$('#connected-status').textContent=`${entries.length} YouTube entries loaded. Some may be private, removed or unavailable for embedding.`;
    }catch(error){if(generation===accountGeneration)$('#connected-status').textContent=error.message;}
  }
  $('#spotify-connect').disabled=!config.spotifyClientId;
  $('#spotify-connect').onclick=()=>spotify.connect().catch(error=>{$('#spotify-status').textContent=error.message;});
  $('#spotify-refresh').onclick=spotifyPlaylists;$('#spotify-liked').onclick=()=>spotifyTracks();
  $('#spotify-disconnect').onclick=()=>{accountGeneration++;spotify.disconnect();$('#spotify-playlists').replaceChildren();clearConnected();closeEmbed();accountState('Spotify',false);$('#spotify-status').textContent='Disconnected. Revoke app access in Spotify account settings if desired.';};
  $('#google-refresh').onclick=googlePlaylists;
  $('#google-connect').onclick=()=>{try{youtube.connect();}catch(error){$('#google-status').textContent=error.message;}};
  $('#google-disconnect').onclick=()=>{accountGeneration++;youtube.disconnect();$('#google-playlists').replaceChildren();clearConnected();closeEmbed();accountState('YouTube',false);$('#google-status').textContent='Disconnected. Google app permission revocation requested.';};
  if(config.spotifyClientId)$('#spotify-status').textContent='Connect to read your playlists and liked songs. Spotify app access and account requirements apply.';
  if(config.googleClientId) {
    $('#google-status').textContent='Preparing Google connection...';
    youtube.prepare(()=>{accountState('YouTube',true);googlePlaylists();},error=>{$('#google-status').textContent=error.message;})
      .then(()=>{$('#google-connect').disabled=false;$('#google-status').textContent='Connect to read supported YouTube playlists.';})
      .catch(error=>{$('#google-status').textContent=error.message;});
  }
  if(new URLSearchParams(location.search).has('code')||new URLSearchParams(location.search).has('error')) {
    spotify.callback().then(connected=>{
      if(connected){accountState('Spotify',true);document.querySelector('[data-tab="Library"]').click();spotifyPlaylists();}
    }).catch(error=>{$('#spotify-status').textContent=error.message;document.querySelector('[data-tab="Library"]').click();});
  }
  loadMusic();
  return { closeEmbed, show(name) {
    if(view!==name)closeEmbed();view=name;
    $('#discover').hidden=name==='Library';$('#account-panel').hidden=name!=='Library';
  }};
}
