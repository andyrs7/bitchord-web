// Official public catalog APIs and provider URL validation. GPL-3.0.
export const AUDIUS = 'https://api.audius.co/v1';
export function safeHTTPS(value, fallback = '') {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : fallback; }
  catch { return fallback; }
}
export const featured = [
  {id:'kPa7bsKwL-c',title:'Die With A Smile',artist:'Lady Gaga, Bruno Mars',genre:'Pop'},
  {id:'e-fA-gBCkj0',title:'Locked Out Of Heaven',artist:'Bruno Mars',genre:'Pop'},
  {id:'TUVcZfQe-Kw',title:'Levitating',artist:'Dua Lipa feat. DaBaby',genre:'Pop'},
  {id:'a1Femq4NPxs',title:'BAILE INoLVIDABLE',artist:'Bad Bunny',genre:'Latin'}
];
export function normalizeAudius(track) {
  if (!track || !/^[a-zA-Z0-9]+$/.test(track.id || '') || track.is_streamable !== true ||
      track.is_stream_gated || track.is_available === false || track.is_delete || track.access?.stream === false) return null;
  return { id:`audius:${track.id}`, providerId:track.id, provider:'Audius',
    title:String(track.title || 'Untitled'), artist:String(track.user?.name || 'Audius artist'),
    artwork:safeHTTPS(track.artwork?.['480x480'] || track.artwork?.['150x150']),
    source:safeHTTPS(track.permalink?.startsWith('/') ? `https://audius.co${track.permalink}` : track.permalink, 'https://audius.co'),
    // Resolve through the official stream endpoint each time; never persist expiring CDN signatures.
    url:`${AUDIUS}/tracks/${encodeURIComponent(track.id)}/stream?app_name=BitChordWeb`, transient:true };
}
export async function catalogTracks({query='',genre='',latest=false,signal}={}) {
  const url = new URL(query ? `${AUDIUS}/tracks/search` : `${AUDIUS}/tracks/trending`);
  url.searchParams.set('limit',query?'24':'12'); url.searchParams.set('app_name','BitChordWeb');
  if (query) { url.searchParams.set('query',query); if(latest)url.searchParams.set('sort_method','recent'); }
  else url.searchParams.set('time',latest?'week':'month');
  if (genre) url.searchParams.set('genre',genre);
  const response=await fetch(url,{signal});
  if (!response.ok) throw new Error(response.status===429?'The music catalog is busy. Try again shortly.':'The music catalog could not load. Try again or use the featured YouTube songs.');
  const body=await response.json();
  if(!Array.isArray(body.data))throw new Error('The music catalog returned an unexpected response.');
  return body.data.map(normalizeAudius).filter(Boolean);
}
export function parseProviderLink(value) {
  const url=new URL(value);
  if(url.protocol!=='https:' || url.username || url.password)throw new Error('Use an HTTPS Spotify or YouTube link.');
  if(url.hostname==='open.spotify.com') {
    const match=url.pathname.match(/^\/(?:intl-[a-z]+\/)?(playlist|album|track)\/([a-zA-Z0-9]{22})\/?$/);
    if(match)return {provider:'Spotify',kind:match[1],id:match[2],url:`https://open.spotify.com/${match[1]}/${match[2]}`};
  }
  if(['youtube.com','www.youtube.com','music.youtube.com','m.youtube.com','youtu.be'].includes(url.hostname)) {
    const list=url.searchParams.get('list');
    if(list && /^[a-zA-Z0-9_-]{10,100}$/.test(list))return {provider:'YouTube',kind:'playlist',id:list,url:`https://www.youtube.com/playlist?list=${list}`};
    const id=url.hostname==='youtu.be'?url.pathname.slice(1):url.searchParams.get('v');
    if(/^[a-zA-Z0-9_-]{11}$/.test(id||''))return {provider:'YouTube',kind:'video',id,url:`https://www.youtube.com/watch?v=${id}`};
  }
  throw new Error('Paste a Spotify playlist, album or track link, or a YouTube video/playlist link. Short Spotify links need to be opened in Spotify first.');
}
export function embedURL(item,origin) {
  if(item.provider==='Spotify' && ['playlist','album','track'].includes(item.kind) && /^[a-zA-Z0-9]{22}$/.test(item.id))
    return `https://open.spotify.com/embed/${item.kind}/${item.id}`;
  if(item.provider==='YouTube') {
    const url=new URL('https://www.youtube.com/embed/'+(item.kind==='playlist'?'videoseries':item.id));
    if(item.kind==='playlist') {if(!/^[a-zA-Z0-9_-]{10,100}$/.test(item.id))throw new Error('Invalid playlist');url.searchParams.set('list',item.id);}
    else if(!/^[a-zA-Z0-9_-]{11}$/.test(item.id))throw new Error('Invalid video');
    url.searchParams.set('playsinline','1');url.searchParams.set('origin',origin);return url.href;
  }
  throw new Error('Unsupported provider content');
}
export async function publicYouTubeSearch(query,key,signal) {
  if(!key)throw new Error('YouTube search in BitChord needs the site owner to finish API setup. You can search on YouTube with the link below.');
  const url=new URL('https://www.googleapis.com/youtube/v3/search');
  for(const [name,value] of Object.entries({key,q:query,part:'snippet',type:'video',videoCategoryId:'10',videoEmbeddable:'true',maxResults:'12'}))url.searchParams.set(name,value);
  const response=await fetch(url,{signal});if(!response.ok)throw new Error('YouTube search is unavailable or its daily quota has been reached.');
  const body=await response.json();return (body.items||[]).filter(t=>/^[a-zA-Z0-9_-]{11}$/.test(t.id?.videoId||'')).map(t=>({id:t.id.videoId,title:t.snippet.title,artist:t.snippet.channelTitle}));
}
