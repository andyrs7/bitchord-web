// Small, explainable on-device recommender. No remote AI service or account data.
import {safeHTTPS} from './catalog.js?v=9';
export const TASTE_KEY='bitchord-taste-v1';
const clean=value=>String(value||'').trim().slice(0,200);
export function safeSong(item){
 if(!item||!clean(item.id)||!clean(item.title)||!clean(item.artist))return null;
 const audius=/^audius:[a-zA-Z0-9]+$/.test(item.id);
 if(!audius&&!/^catalog:[0-9]+$/.test(item.id))return null;
 return {id:item.id,title:clean(item.title),artist:clean(item.artist),genre:clean(item.genre),
  artwork:audius?safeHTTPS(item.artwork):'',source:safeHTTPS(item.source),spotify:safeHTTPS(item.spotify),
  duration:Math.max(0,Number(item.duration)||0),provider:audius?'Audius':'Apple Music catalog',
  ...(audius?{transient:true,url:`https://api.audius.co/v1/tracks/${item.id.slice(7)}/stream?app_name=BitChordWeb`}:{playable:false})};
}
export function emptyTaste(){return {version:1,songs:[]};}
export function readTaste(storage){
 try{const value=JSON.parse(storage.getItem(TASTE_KEY));if(value?.version!==1||!Array.isArray(value.songs))return emptyTaste();
  const seen=new Set();return {version:1,songs:value.songs.slice(0,200).flatMap(row=>{const song=safeSong(row.song);if(!song||seen.has(song.id))return [];seen.add(song.id);return [{song,plays:Math.max(0,Math.min(10,Number(row.plays)||0)),liked:row.liked===true,saved:row.saved===true}];})};
 }catch{return emptyTaste();}
}
export function signal(taste,track,action){
 const song=safeSong(track);if(!song||!['play','like','save'].includes(action))return taste;
 const existing=taste.songs.find(row=>row.song.id===song.id)||{song,plays:0,liked:false,saved:false};
 const row={...existing,song};if(action==='play')row.plays=Math.min(10,row.plays+1);else row[action==='like'?'liked':'saved']=!row[action==='like'?'liked':'saved'];
 return {version:1,songs:[row,...taste.songs.filter(item=>item.song.id!==song.id)].slice(0,200)};
}
export function preferences(taste){
 const artists=new Map(),genres=new Map();
 for(const row of taste.songs){const weight=Math.min(3,row.plays)+(row.liked?5:0)+(row.saved?7:0);if(!weight)continue;
  for(const [value,map] of [[row.song.artist,artists],[row.song.genre,genres]])if(value)map.set(value,(map.get(value)||0)+weight);
 }
 const top=map=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,3);
 return {artists:top(artists),genres:top(genres)};
}
export function recommend(candidates,taste,limit=12){
 const prefs=preferences(taste),artistWeights=new Map(prefs.artists.map(([a,w])=>[a.toLowerCase(),w])),genreWeights=new Map(prefs.genres.map(([g,w])=>[g.toLowerCase(),w]));
 const seen=new Set(),counts=new Map();
 return candidates.filter(song=>song&&!seen.has(song.id)&&seen.add(song.id)).map((song,index)=>{
  const artist=artistWeights.get(song.artist.toLowerCase())||0,genre=genreWeights.get((song.genre||'').toLowerCase())||0;
  const known=taste.songs.find(row=>row.song.id===song.id);
  return {song,index,score:artist*2+genre+(known?.liked?8:0)+(known?.saved?10:0),reason:artist?`Because you listen to ${song.artist}`:genre?`More ${song.genre} for you`:'Trending on Audius'};
 }).sort((a,b)=>b.score-a.score||a.index-b.index).filter(row=>{const key=row.song.artist.toLowerCase(),n=counts.get(key)||0;counts.set(key,n+1);return n<3;}).slice(0,limit).map(({song,reason})=>({...song,reason}));
}
