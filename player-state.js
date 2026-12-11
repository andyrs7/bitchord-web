// BitChord Web adaptation. Distributed under GPL-3.0; see LICENSE.
export function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
}

export function audioURL(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password)
    throw new Error('Use a direct HTTPS audio URL without embedded credentials.');
  if (/(^|\.)(youtube\.com|youtu\.be|googlevideo\.com|youtube-nocookie\.com)$/.test(url.hostname))
    throw new Error('YouTube links need the official YouTube player. Add an authorized direct audio link instead.');
  return url;
}

// Resolve the actual queue once, so Up next agrees with shuffled playback.
export function buildQueue(tracks, currentId, shuffle, random = Math.random) {
  const current = tracks.findIndex(t => t.id === currentId);
  const queue = shuffle
    ? tracks.filter(t => t.id !== currentId).map(t => t.id)
    : tracks.slice(current + 1).map(t => t.id);
  if (shuffle) for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}
