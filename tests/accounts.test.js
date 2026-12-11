import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCallback,validateSpotifyPage,collectSpotifyPages,pkceChallenge,SpotifyConnection} from '../accounts.js';
test('PKCE challenge matches the RFC 7636 test vector',async()=>{
  assert.equal(await pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});
test('OAuth callback rejects missing, mismatched, expired and declined state',()=>{
  const saved={state:'expected',verifier:'secret-verifier',created:1000};
  const params=new URLSearchParams('code=valid-code&state=expected');
  assert.equal(validateCallback(saved,params,2000),'valid-code');
  for(const input of [null,{...saved,state:'wrong'},{...saved,created:NaN},{...saved,created:-999999},{...saved,created:999999}])assert.throws(()=>validateCallback(input,params,2000));
  assert.throws(()=>validateCallback(saved,new URLSearchParams('state=expected&error=access_denied'),2000),/cancelled/);
});
test('Spotify pagination never forwards tokens outside the official API',()=>{
  assert.equal(validateSpotifyPage('me/playlists?limit=50').href,'https://api.spotify.com/v1/me/playlists?limit=50');
  for(const value of ['https://evil.example/page','https://api.spotify.com.evil.example/v1/me','http://api.spotify.com/v1/me','https://api.spotify.com/authorize','https://a:b@api.spotify.com/v1/me'])assert.throws(()=>validateSpotifyPage(value));
});
test('all Spotify playlist pages load and repeated page loops fail',async()=>{
  let calls=0;
  const items=await collectSpotifyPages('me/playlists',async()=>++calls===1?{items:[{id:1},null],next:'https://api.spotify.com/v1/me/playlists?offset=50'}:{items:[{id:2}],next:null});
  assert.deepEqual(items,[{id:1},{id:2}]);assert.equal(calls,2);
  await assert.rejects(collectSpotifyPages('me/playlists',async()=>({items:[],next:'https://api.spotify.com/v1/me/playlists'})),/repeated/);
  await assert.rejects(collectSpotifyPages('me/playlists',async()=>({items:[],next:'https://evil.example/page'})),/Invalid/);
});
test('expired Spotify tokens refresh in memory and concurrent requests share refresh',async()=>{
  const original=globalThis.fetch;let calls=0;
  try {
    globalThis.fetch=async()=>{calls++;return {ok:true,json:async()=>({access_token:'new',refresh_token:'rotated',expires_in:3600})};};
    const connection=new SpotifyConnection('public-id');connection.tokens={access:'old',refresh:'refresh',expires:0};
    assert.deepEqual(await Promise.all([connection.accessToken(),connection.accessToken()]),['new','new']);
    assert.equal(calls,1);assert.equal(connection.tokens.refresh,'rotated');
  }finally{globalThis.fetch=original;}
});
test('disconnect during token refresh cannot resurrect a Spotify session',async()=>{
  const originalFetch=globalThis.fetch,originalStorage=globalThis.sessionStorage;let resolve;
  try {
    globalThis.sessionStorage={removeItem(){}};
    globalThis.fetch=()=>new Promise(r=>{resolve=r;});
    const connection=new SpotifyConnection('id');connection.tokens={access:'old',refresh:'refresh',expires:0};
    const refresh=connection.accessToken();connection.disconnect();resolve({ok:true,json:async()=>({access_token:'new'})});
    await assert.rejects(refresh,/disconnected/);assert.equal(connection.tokens,null);
  }finally{globalThis.fetch=originalFetch;globalThis.sessionStorage=originalStorage;}
});
