import {safeHTTPS} from './catalog.js?v=9';
export const HISTORY_KEY='bitchord-recent-listening';
export function validRecent(track) {
  if(!track||!/^audius:[a-zA-Z0-9]+$/.test(track.id||''))return null;
  const id=track.id.slice(7);
  return {id:track.id,providerId:id,title:String(track.title||'Untitled').slice(0,300),artist:String(track.artist||'Audius artist').slice(0,200),
    artwork:safeHTTPS(track.artwork),source:safeHTTPS(track.source,'https://audius.co'),duration:Math.max(0,Number(track.duration)||0),provider:'Audius',genre:String(track.genre||'').slice(0,100),transient:true,
    url:`https://api.audius.co/v1/tracks/${id}/stream?app_name=BitChordWeb`};
}
export function rememberTrack(items,track) {const safe=validRecent(track);return safe?[safe,...items.filter(item=>item.id!==safe.id)].slice(0,12):items;}
export function readRecent(storage) {try{const saved=JSON.parse(storage.getItem(HISTORY_KEY)||'[]');return Array.isArray(saved)?saved.map(validRecent).filter(Boolean).slice(0,12):[];}catch{return [];}}
