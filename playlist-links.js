// Saved share links only: no provider credentials, account access or track scraping.
export const PLAYLIST_KEY='bitchord-playlist-links';
export function parseShareLink(value) {
  const matches=String(value).match(/https:\/\/[^\s<>"']+/gi)||[];
  if(matches.length!==1)throw new Error('Paste one playlist or music share link at a time.');
  const raw=matches[0].replace(/[),.;!?]+$/,'');
  const url=new URL(raw);
  if(url.protocol!=='https:'||url.username||url.password)throw new Error('Use an HTTPS share link without a username or password.');
  for(const key of url.searchParams.keys())if(/^(access_token|refresh_token|password|client_secret|authorization)$/i.test(key))throw new Error('Paste a music share link, not an account or sign-in link.');
  const host=url.hostname.toLowerCase(),path=url.pathname;
  if(host==='open.spotify.com') {
    const match=path.match(/^\/(?:intl-[a-z-]+\/)?(playlist|album|track|artist)\/([a-zA-Z0-9]{22})\/?$/);
    if(match)return {provider:'Spotify',kind:match[1],id:match[2],url:`https://open.spotify.com/${match[1]}/${match[2]}`,embedded:true};
  }
  if(host==='spotify.link'&&/^\/[a-zA-Z0-9_-]+\/?$/.test(path))return {provider:'Spotify',kind:'shared link',url:`https://spotify.link${path}`,embedded:false};
  if(['youtube.com','www.youtube.com','music.youtube.com','m.youtube.com','youtu.be'].includes(host)) {
    const list=url.searchParams.get('list');
    if(list&&/^[a-zA-Z0-9_-]{10,100}$/.test(list))return {provider:'YouTube',kind:'playlist',id:list,url:`https://www.youtube.com/playlist?list=${list}`,embedded:true};
    const id=host==='youtu.be'?path.slice(1):url.searchParams.get('v');
    if(/^[a-zA-Z0-9_-]{11}$/.test(id||''))return {provider:'YouTube',kind:'video',id,url:`https://www.youtube.com/watch?v=${id}`,embedded:true};
  }
  const external={
    'pandora.com':'Pandora','www.pandora.com':'Pandora','pandora.app.link':'Pandora',
    'music.apple.com':'Apple Music','soundcloud.com':'SoundCloud','www.soundcloud.com':'SoundCloud','on.soundcloud.com':'SoundCloud',
    'deezer.com':'Deezer','www.deezer.com':'Deezer','link.deezer.com':'Deezer',
    'tidal.com':'TIDAL','www.tidal.com':'TIDAL','listen.tidal.com':'TIDAL',
    'music.amazon.com':'Amazon Music'
  };
  if(external[host]&&path.length>1&&!/^\/(?:login|signin|oauth|authorize|account|settings)(?:\/|$)/i.test(path)) {
    for(const key of [...url.searchParams.keys()])if(/^utm_|^(si|fbclid|gclid)$/i.test(key))url.searchParams.delete(key);
    url.hash='';return {provider:external[host],kind:'shared music',url:url.href,embedded:false};
  }
  throw new Error('Use a Spotify, YouTube, YouTube Music, Pandora, Apple Music, SoundCloud, Deezer, TIDAL or Amazon Music share link.');
}
export function readSavedLinks(storage) {
  const raw=JSON.parse(storage.getItem(PLAYLIST_KEY)||'[]');
  if(!Array.isArray(raw))throw new Error('Saved playlists could not be read.');
  const seen=new Set(),valid=[];
  for(const entry of raw.slice(0,100))try{
    const parsed=parseShareLink(entry.url);
    if(seen.has(parsed.url))continue;seen.add(parsed.url);
    valid.push({...parsed,key:parsed.url,name:String(entry.name||`${parsed.provider} ${parsed.kind}`).slice(0,160)});
  }catch{}
  return valid;
}
export function addSavedLink(items,item,name='') {
  const existing=items.find(entry=>entry.url===item.url);
  if(existing)return {items:items.map(entry=>entry===existing&&name.trim()?{...entry,name:name.trim().slice(0,160)}:entry),duplicate:true};
  if(items.length>=100)throw new Error('You have 100 saved links. Remove one before adding another.');
  return {items:[...items,{...item,key:item.url,name:name.trim().slice(0,160)||`${item.provider} ${item.kind}`}],duplicate:false};
}
export function writeSavedLinks(storage,items) {
  storage.setItem(PLAYLIST_KEY,JSON.stringify(items.map(({url,name})=>({url,name}))));
}
