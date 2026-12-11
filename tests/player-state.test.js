import test from 'node:test';
import assert from 'node:assert/strict';
import { audioURL, buildQueue, formatTime } from '../player-state.js';
const tracks = ['a','b','c','d'].map(id => ({id}));
test('sequential queue starts after selection and wraps only when requested by caller', () => {
  assert.deepEqual(buildQueue(tracks, 'b', false), ['c','d']);
  assert.deepEqual(buildQueue(tracks, 'd', false), []);
  assert.deepEqual(buildQueue(tracks, null, false), ['a','b','c','d']);
  assert.deepEqual(buildQueue([], null, true), []);
});
test('shuffle creates a unique queue excluding current track', () => {
  for (const random of [() => 0, () => .5, () => .99999]) {
    const queue = buildQueue(tracks, 'b', true, random);
    assert.equal(queue.length, 3);
    assert.deepEqual([...queue].sort(), ['a','c','d']);
  }
  assert.deepEqual(buildQueue([{id:'a'}], 'a', true), []);
});
test('authorized direct HTTPS links preserve signed query parameters', () => {
  assert.equal(audioURL('https://music.example/track.mp3?sig=a%2Bb').href, 'https://music.example/track.mp3?sig=a%2Bb');
});
test('rejects non-HTTPS, embedded credentials and unsupported provider URLs', () => {
  for (const value of ['http://example.com/a.mp3','javascript:alert(1)','data:audio/wav;base64,a','https://user:pass@example.com/a','https://www.youtube.com/watch?v=x','https://youtu.be/x','https://r1.googlevideo.com/a','not a URL'])
    assert.throws(() => audioURL(value), value);
  assert.equal(audioURL('https://youtube.com.example.org/a.mp3').hostname, 'youtube.com.example.org');
});
test('time display handles unknown metadata, invalid positions and long tracks', () => {
  for(const value of [NaN,Infinity,-1]) assert.equal(formatTime(value),'0:00');
  assert.equal(formatTime(65.9),'1:05'); assert.equal(formatTime(3601),'60:01');
});
