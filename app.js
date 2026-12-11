// BitChord Web adaptation, GPL-3.0. See README.md for original sources.
import { audioURL, buildQueue, formatTime } from './player-state.js';
import { mountDiscovery } from './discovery-ui.js?v=9';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const audio = $('#audio'), icon = './assets/icon-original.png';
let tracks = [], currentId = null, queue = [], history = [];
let shuffle = false, repeat = 'off', tab = 'Home', objectURL = null;
let db = null, ready = false, selection = 0, pendingRestore = null, lastSave = 0;
const notice = text => { $('#notice').textContent = text; };
const current = () => tracks.find(t => t.id === currentId);
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}

function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('bitchord-web', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('tracks', { keyPath: 'id' });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('Storage is busy in another tab.'));
  });
}
function operation(mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('tracks', mode), r = fn(tx.objectStore('tracks'));
    tx.oncomplete = () => resolve(r.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
function saveSession() {
  try { localStorage.setItem('bitchord-session', JSON.stringify({ currentId,
    position: Number.isFinite(audio.currentTime) ? audio.currentTime : 0, shuffle, repeat })); } catch {}
}
function releaseURL() { if (objectURL) URL.revokeObjectURL(objectURL); objectURL = null; }
function stop() {
  selection++; audio.pause(); audio.removeAttribute('src'); audio.load(); releaseURL();
  currentId = null; pendingRestore = null;
  if ('mediaSession' in navigator) try {
    navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none';
    navigator.mediaSession.setPositionState?.();
  } catch {}
  updateTime();
}
function setMetadata(track) {
  if (!('mediaSession' in navigator) || !('MediaMetadata' in window)) return;
  try { navigator.mediaSession.metadata = new MediaMetadata({ title: track.title,
    artist: track.artist || 'BitChord Web', artwork: [192, 512].map(size => ({
      src: new URL(`./assets/icon-${size}.png`, location.href).href,
      sizes: `${size}x${size}`, type: 'image/png' })) }); } catch {}
}
function select(id, { autoplay = true, rebuild = true, remember = true } = {}) {
  const track = tracks.find(t => t.id === id); if (!track) return;
  if (remember && currentId && currentId !== id) history.push(currentId);
  selection++; audio.pause(); audio.removeAttribute('src'); releaseURL();
  currentId = id; pendingRestore = null;
  audio.src = track.file ? (objectURL = URL.createObjectURL(track.file)) : track.url;
  if (rebuild) queue = buildQueue(tracks, currentId, shuffle);
  discovery?.closeEmbed(); setMetadata(track); render(); updateTime(); saveSession();
  if(track.provider==='Audius')discovery?.record(track);
  if (autoplay) play();
}
function play() {
  if (!current()) {
    if(queue.length)select(queue.shift(),{rebuild:false});else if (tracks.length) select(tracks[0].id); else notice('Choose a song from Home or Search.');
    return;
  }
  const attempt = selection; notice('');
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  // Keep play() synchronous with a tap or OS transport action for user activation.
  audio.play().catch(error => {
    if (attempt !== selection || error.name === 'AbortError') return;
    notice(error.name === 'NotAllowedError' ? 'Tap Play to allow audio playback.'
      : 'This track could not play. Check its format or audio link, then tap Play to retry.');
    updateControls();
  });
}
function next(manual = true) {
  if (!tracks.length) return;
  if (!manual && repeat === 'one') { seekTo(0); play(); return; }
  if (!queue.length && (manual || repeat === 'all')) queue = buildQueue(tracks, null, shuffle);
  if (shuffle && queue.length > 1 && queue[0] === currentId) queue.push(queue.shift());
  const id = queue.shift();
  if (id) select(id, { rebuild: false }); else { updateControls(); saveSession(); }
}
function previous() {
  if (audio.currentTime > 3) { seekTo(0); return; }
  const id = history.pop();
  if (id && tracks.some(t => t.id === id)) select(id, { remember: false });
  else {
    const index = tracks.findIndex(t => t.id === currentId);
    if (tracks.length) select(tracks[Math.max(0, index - 1)].id, { remember: false });
  }
}
function seekTo(time) {
  if (Number.isFinite(time) && Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = Math.max(0, Math.min(time, audio.duration)); updateTime(); saveSession();
  }
}
function updateTime() {
  const duration = audio.duration, position = audio.currentTime;
  const seekable = Boolean(current()) && Number.isFinite(duration) && duration > 0;
  $('#elapsed').textContent = formatTime(current() ? position : 0);
  $('#duration').textContent = formatTime(current() ? duration : 0);
  $('#seek').disabled = !seekable;
  $('#seek').value = seekable ? position / duration * 1000 : 0;
  $('#seek').setAttribute('aria-valuetext', `${formatTime(position)} of ${formatTime(duration)}`);
  if ('mediaSession' in navigator && seekable) try {
    navigator.mediaSession.setPositionState({ duration, playbackRate: audio.playbackRate,
      position: Math.max(0, Math.min(position, duration)) });
  } catch {}
}
function updateControls() {
  const playing = !audio.paused && !audio.ended;
  $$('.play-icon').forEach(e => { e.src = `./assets/${playing ? 'pause' : 'play'}.svg`; });
  $$('[data-action=toggle]').forEach(e => e.setAttribute('aria-label', playing ? 'Pause' : 'Play'));
  $('[data-action=shuffle]').setAttribute('aria-pressed', String(shuffle));
  const button = $('[data-action=repeat]');
  button.setAttribute('aria-pressed', String(repeat !== 'off'));
  button.setAttribute('aria-label', `Repeat: ${repeat}. Change repeat mode`);
  button.querySelector('img').src = `./assets/${repeat === 'one' ? 'repeat_one' : 'repeat'}.svg`;
  $('#repeat-mode').textContent = repeat === 'off' ? 'Repeat off' : `Repeat ${repeat}`;
  $('#playback-status').textContent = !current() ? 'Ready when you are' : playing ? 'Now playing' : 'Paused';
  if ('mediaSession' in navigator) try {
    navigator.mediaSession.playbackState = !current() ? 'none' : playing ? 'playing' : 'paused';
  } catch {}
}
function render() {
  const savedCount=tracks.filter(t=>!t.transient).length;
  const query = tab === 'Library' ? $('#filter').value.toLocaleLowerCase() : '';
  const list = $('#tracks'); list.replaceChildren();
  tracks.forEach(track => {
    if (track.transient || !`${track.title} ${track.artist || ''}`.toLocaleLowerCase().includes(query)) return;
    const row = document.createElement('div'); row.className = 'track' + (track.id === currentId ? ' active' : '');
    const button = document.createElement('button'), img = document.createElement('img'), label = document.createElement('span');
    img.src = icon; img.alt = ''; label.textContent = track.title; button.append(img, label);
    button.setAttribute('aria-label', `Play ${track.title}`);
    if (track.id === currentId) button.setAttribute('aria-current', 'true');
    button.onclick = () => select(track.id);
    const remove = document.createElement('button'); remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove ${track.title}`); remove.onclick = () => removeTrack(track.id);
    row.append(button, remove); list.append(row);
  });
  $('#empty').hidden = tab !== 'Library' || Boolean(list.children.length);
  $('#empty-title').textContent = savedCount ? 'No matches' : 'Your music, your space';
  $('#empty-detail').textContent = savedCount ? 'Try another song name.'
    : 'Add a few tracks to build your library. Your imported music stays on this device.';
  $('#track-count').textContent = `${savedCount} saved ${savedCount === 1 ? 'track' : 'tracks'}`;
  $('#track-count').hidden = tab !== 'Library';
  const upcoming = $('#queue'); upcoming.replaceChildren();
  queue.forEach(id => {
    const track = tracks.find(t => t.id === id); if (!track) return;
    const button = document.createElement('button'); button.textContent = track.title;
    button.onclick = () => { queue = queue.slice(queue.indexOf(id) + 1); select(id, { rebuild: false }); };
    upcoming.append(button);
  });
  if (!queue.length) upcoming.textContent = 'End of queue';
  const track = current(); $('#song').textContent = track?.title || 'No track selected';
  $('#art').src = track?.artwork || icon;
  $('#track-source').replaceChildren();
  if(track?.source) { const link=document.createElement('a');link.href=track.source;link.textContent=`Listen on ${track.provider || 'source'}`;link.target='_blank';link.rel='noopener noreferrer';$('#track-source').append(link); }
  $('#artist').textContent = track?.artist || (track ? 'Your library' : '');
  $('#mini-title').textContent = track?.title || 'Choose something to play'; updateControls();
  $('#expand').querySelector('img').src=track?.artwork||icon;
}
async function add(track) {
  tracks.push(track); if (currentId) queue.push(track.id);
  try {
    if (db) await operation('readwrite', store => store.put(track));
    else notice('Storage is unavailable. New music is available for this session only.');
  } catch { notice('Storage is full or unavailable. This track is available for this session only.'); }
  render();
}
async function removeTrack(id) {
  try { if (db) await operation('readwrite', store => store.delete(id)); }
  catch { notice('Could not remove the saved track. Please try again.'); return; }
  if (id === currentId) stop();
  tracks = tracks.filter(t => t.id !== id); queue = queue.filter(item => item !== id);
  history = history.filter(item => item !== id); saveSession(); render();
}
const actions = {
  toggle: () => audio.paused || audio.ended ? play() : audio.pause(), next: () => next(), previous,
  shuffle: () => { shuffle = !shuffle; queue = buildQueue(tracks, currentId, shuffle); saveSession(); render(); },
  repeat: () => { repeat = { off: 'all', all: 'one', one: 'off' }[repeat]; saveSession(); render(); }
};
$$('[data-action]').forEach(button => { button.onclick = actions[button.dataset.action]; });
if ('mediaSession' in navigator) {
  const handlers = { play, pause: () => audio.pause(), previoustrack: previous, nexttrack: () => next(),
    seekbackward: data => seekTo(audio.currentTime - (data.seekOffset || 10)),
    seekforward: data => seekTo(audio.currentTime + (data.seekOffset || 10)),
    seekto: data => seekTo(data.seekTime), stop: () => { audio.pause(); seekTo(0); } };
  for (const [name, handler] of Object.entries(handlers)) try {
    navigator.mediaSession.setActionHandler(name, handler);
  } catch {} // Support older Safari versions with partial action support.
}
for (const event of ['play', 'pause', 'ended', 'emptied']) audio.addEventListener(event, updateControls);
audio.addEventListener('pause', saveSession);
audio.addEventListener('ended', () => next(false));
audio.addEventListener('error', () => { if (audio.error && current()) notice('Audio unavailable or unsupported. Check the file or authorized URL.'); });
audio.addEventListener('loadedmetadata', () => {
  if (pendingRestore !== null) { const position = pendingRestore; pendingRestore = null; seekTo(position); }
});
for (const event of ['timeupdate', 'durationchange', 'loadedmetadata', 'ratechange', 'seeked'])
  audio.addEventListener(event, () => {
    updateTime(); if (Date.now() - lastSave > 5000) { lastSave = Date.now(); saveSession(); }
  });
document.addEventListener('visibilitychange', () => { saveSession(); updateControls(); updateTime(); });
window.addEventListener('pagehide', saveSession);
// No pause-on-hide, timer keepalive, or unsolicited resume after an interruption.
$('#seek').oninput = event => seekTo(Number(event.target.value) / 1000 * audio.duration);
$('#files').onchange = async event => {
  if (!ready) return;
  const files = [...event.target.files]; $('#files').disabled = true; let skipped = 0;
  for (const file of files) {
    if (!file.size || !(file.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|flac|ogg|opus|aiff?|mp4)$/i.test(file.name))) { skipped++; continue; }
    await add({ id: uid(), title: file.name.replace(/\.[^.]+$/, ''), file, created: Date.now() });
  }
  event.target.value = ''; $('#files').disabled = false;
  if (skipped) notice(`${skipped} empty or non-audio file(s) skipped.`);
};
$('#import').onclick = () => $('#files').click();
$('#urlform').onsubmit = async event => {
  event.preventDefault(); if (!ready) return;
  let url;
  try { url = audioURL($('#url').value); }
  catch (error) { notice(error instanceof TypeError ? 'Enter a valid HTTPS audio URL.' : error.message); return; }
  await add({ id: uid(), title: $('#title').value.trim() || url.pathname.split('/').pop() || 'Audio', url: url.href, created: Date.now() });
  event.target.reset();
};
function showTab(name) {
  tab = name; $('#heading').textContent = name === 'Home' ? 'Listen now' : name;
  $('#home-tools').hidden = name !== 'Library'; $('#filter').hidden = name !== 'Library';
  $('#tracks').hidden = name !== 'Library';
  discovery.show(name);
  $('#now').hidden = true; $('#library').hidden = false;
  $$('[data-tab]').forEach(button => button.dataset.tab === name
    ? button.setAttribute('aria-current', 'page') : button.removeAttribute('aria-current'));
  render(); if (name === 'Search') $('#catalog-query').focus();
  window.scrollTo?.({top:0,behavior:'instant'});
}
$$('[data-tab]').forEach(button => { button.onclick = () => showTab(button.dataset.tab); });
$('#filter').oninput = render;
$('#expand').onclick = () => { discovery.closeEmbed(); $('#now').hidden = false; $('#library').hidden = true; $('#close').focus(); };
$('#close').onclick = () => { showTab(tab); $('#expand').focus(); };
$('#now').onkeydown = event => { if (event.key === 'Escape') $('#close').click(); };
async function initialize() {
  try {
    db = await openDB();
    db.onversionchange = () => { db.close(); db = null; notice('Storage changed in another tab. Reload to save new tracks.'); };
    tracks = (await operation('readonly', store => store.getAll())).sort((a, b) => a.created - b.created);
    $('#storage-status').textContent = 'Music saved on this device';
  } catch { $('#storage-status').textContent = 'Session-only storage'; notice('Persistent storage is unavailable. Music can still play during this session.'); }
  try {
    const saved = JSON.parse(localStorage.getItem('bitchord-session') || '{}');
    shuffle = saved.shuffle === true; repeat = ['off', 'all', 'one'].includes(saved.repeat) ? saved.repeat : 'off';
    if (tracks.some(t => t.id === saved.currentId)) {
      select(saved.currentId, { autoplay: false, remember: false });
      pendingRestore = Number.isFinite(saved.position) ? Math.max(0, saved.position) : null;
    }
  } catch {}
  ready = true; $('#import').disabled = false; $('#files').disabled = false; $('#add-link').disabled = false;
  render(); updateTime();
}
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').then(async () => {
    await navigator.serviceWorker.ready; $('#offline-status').textContent = 'Offline app ready';
  }).catch(() => { $('#offline-status').textContent = 'Offline app unavailable'; });
} else $('#offline-status').textContent = 'HTTPS needed for offline app';
let discovery = mountDiscovery({
  pauseLocal:()=>{ stop(); render(); },
  playTrack:(track,collection)=>{
    tracks=[...tracks.filter(t=>!t.transient),...collection.map(t=>({...t,transient:true}))];
    select(track.id); notice(`Playing ${track.title}`);
  },
  enqueue:(track,first=false)=>{
    if(!tracks.some(item=>item.id===track.id))tracks.push({...track,transient:true});
    if(first)queue.unshift(track.id);else queue.push(track.id);
    render();notice(`${track.title} added ${first?'to play next':'to the queue'}.`);
  }
});
audio.addEventListener('play',()=>discovery.closeEmbed());
initialize(); render(); updateTime(); $('#tracks').hidden=true;
