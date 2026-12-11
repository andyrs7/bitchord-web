// Official Apple catalog metadata only. No preview audio or implied full-track access.
export const SEARCH_TYPES=Object.freeze({songs:'song',artists:'musicArtist',albums:'album'});
export function normalizeMusicResult(item,type='songs') {
  const id=type==='artists'?item.artistId:type==='albums'?item.collectionId:item.trackId;
  const name=type==='artists'?item.artistName:type==='albums'?item.collectionName:item.trackName;
  if(!Number.isSafeInteger(id)||id<=0||!name)return null;
  const raw=type==='artists'?item.artistLinkUrl||item.artistViewUrl:type==='albums'?item.collectionViewUrl:item.trackViewUrl;
  let source;try{source=new URL(raw);if(source.protocol!=='https:'||!['music.apple.com','itunes.apple.com'].includes(source.hostname)||source.username||source.password)return null;}catch{return null;}
  return {id:String(id),title:String(name),artist:String(item.artistName||''),album:String(item.collectionName||''),type,
    duration:Number(item.trackTimeMillis)/1000||0,source:source.href,
    spotify:`https://open.spotify.com/search/${encodeURIComponent(`${name} ${type==='artists'?'':item.artistName||''}`.trim())}`,
    provider:'Apple Music catalog',playable:false};
}
export function rankMusicResults(items,query) {
  const normalize=value=>value.toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const term=normalize(query),seen=new Set();
  const score=item=>{const title=normalize(item.title),artist=normalize(item.artist);return (title===term?100:0)+(artist===term?80:0)+(title.startsWith(term)?30:0)+(artist.startsWith(term)?20:0);};
  return items.filter(item=>{const key=item.type+item.id;if(seen.has(key))return false;seen.add(key);return true;}).map((item,index)=>({item,index,score:score(item)})).sort((a,b)=>b.score-a.score||a.index-b.index).map(result=>result.item);
}
export function searchURL(query,type='songs',callback) {
  if(!SEARCH_TYPES[type])throw new Error('Unsupported search category.');
  const url=new URL('https://itunes.apple.com/search');
  for(const [key,value] of Object.entries({term:query,media:'music',entity:SEARCH_TYPES[type],country:'US',limit:'25',version:'2'}))url.searchParams.set(key,value);
  if(callback) {if(!/^bitchordSearch_[a-zA-Z0-9_]+$/.test(callback))throw new Error('Invalid callback.');url.searchParams.set('callback',callback);}
  return url;
}
const cache=new Map();let lastRequest=0;
export async function searchMusic(query,type='songs',{signal}={}) {
  query=query.trim().slice(0,160);if(query.length<2)return [];
  const key=type+':'+query.toLocaleLowerCase(),cached=cache.get(key);
  if(cached&&Date.now()-cached.time<300000)return cached.items;
  const remaining=3100-(Date.now()-lastRequest);
  if(remaining>0)await new Promise((resolve,reject)=>{
    const abort=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'));};
    const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},remaining);
    signal?.addEventListener('abort',abort,{once:true});
  });
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  lastRequest=Date.now();
  // Apple documents JSONP for cross-origin website search. Script source is fixed to Apple.
  const body=await new Promise((resolve,reject)=>{
    const callback='bitchordSearch_'+crypto.randomUUID().replaceAll('-','');
    const script=document.createElement('script');let timer;
    const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);script.remove();
      // Leave a harmless callback briefly for a response already in flight after cancellation.
      window[callback]=()=>{};setTimeout(()=>{delete window[callback];},30000);};
    const abort=()=>{cleanup();reject(new DOMException('Aborted','AbortError'));};
    window[callback]=data=>{cleanup();resolve(data);};
    script.src=searchURL(query,type,callback).href;script.async=true;
    script.onerror=()=>{cleanup();reject(new Error('The music catalog is unavailable. Try again shortly.'));};
    timer=setTimeout(()=>{cleanup();reject(new Error('Music search timed out. Please try again.'));},12000);
    signal?.addEventListener('abort',abort,{once:true});document.head.append(script);
  });
  if(!Array.isArray(body.results))throw new Error('Unexpected music search response.');
  const items=rankMusicResults(body.results.map(item=>normalizeMusicResult(item,type)).filter(Boolean),query);
  if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(key,{items,time:Date.now()});return items;
}
