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
    title:String(track.title || 'Untitled'), artist:String(track.user?.name || 'Audius artist'),genre:String(track.genre||''),duration:Number(track.duration)||0,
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
  if (!response.ok) throw new Error(response.status===429?'The music catalog is busy. Try again shortly.':'The music catalog could not load. Tap Refresh to try again.');
  const body=await response.json();
  if(!Array.isArray(body.data))throw new Error('The music catalog returned an unexpected response.');
  return body.data.map(normalizeAudius).filter(Boolean);
}
export { parseShareLink as parseProviderLink } from './playlist-links.js?v=9';
export function embedURL(item,origin) {
  if(item.provider==='Spotify' && ['playlist','album','track','artist'].includes(item.kind) && /^[a-zA-Z0-9]{22}$/.test(item.id))
    return `https://open.spotify.com/embed/${item.kind}/${item.id}`;
  if(item.provider==='YouTube') {
    const url=new URL('https://www.youtube.com/embed/'+(item.kind==='playlist'?'videoseries':item.id));
    if(item.kind==='playlist') {if(!/^[a-zA-Z0-9_-]{10,100}$/.test(item.id))throw new Error('Invalid playlist');url.searchParams.set('list',item.id);}
    else if(!/^[a-zA-Z0-9_-]{11}$/.test(item.id))throw new Error('Invalid video');
    url.searchParams.set('playsinline','1');url.searchParams.set('origin',origin);return url.href;
  }
  throw new Error('Unsupported provider content');
}
