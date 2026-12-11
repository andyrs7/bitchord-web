// Read-only, browser-based account connections. No client secrets or persisted tokens.
const SPOTIFY_API='https://api.spotify.com/v1/';
const GOOGLE_SCOPE='https://www.googleapis.com/auth/youtube.readonly';
export function validateSpotifyPage(value) {
  const url=new URL(value,SPOTIFY_API);
  if(url.origin!=='https://api.spotify.com'||!url.pathname.startsWith('/v1/')||url.username||url.password)throw new Error('Invalid Spotify API page.');
  return url;
}
export async function collectSpotifyPages(first,request) {
  const items=[],seen=new Set();let next=first;
  while(next) {
    const url=validateSpotifyPage(next).href;
    if(seen.has(url)||seen.size>=200)throw new Error('Spotify returned too many or repeated pages.');
    seen.add(url);const body=await request(url);
    if(!Array.isArray(body.items))throw new Error('Unexpected Spotify library response.');
    items.push(...body.items.filter(Boolean));next=body.next;
  }
  return items;
}
export function validateCallback(saved,params,now=Date.now()) {
  if(!saved||!saved.state||saved.state!==params.get('state')||!saved.verifier||
     !Number.isFinite(saved.created)||now-saved.created>600000||now<saved.created)
    throw new Error('Spotify sign-in expired or could not be verified. Please connect again.');
  if(params.has('error'))throw new Error('Spotify connection was cancelled or declined.');
  if(!params.get('code'))throw new Error('Spotify did not return an authorization code.');
  return params.get('code');
}
function randomToken() {return [...crypto.getRandomValues(new Uint8Array(48))].map(v=>v.toString(16).padStart(2,'0')).join('');}
export async function pkceChallenge(verifier) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function checkedJSON(response,provider) {
  if(!response.ok) {
    if(response.status===401)throw new Error(`${provider} connection expired. Connect again.`);
    if(response.status===403)throw new Error(`${provider} denied access. Check app setup, approved test users and permissions.`);
    if(response.status===429)throw new Error(`${provider} is busy. Wait a moment and refresh.`);
    throw new Error(`${provider} request failed. Please try again.`);
  }
  return response.json();
}
export class SpotifyConnection {
  constructor(clientId) {this.clientId=clientId;this.tokens=null;this.refreshing=null;this.generation=0;}
  async connect() {
    if(!/^[a-zA-Z0-9]{32}$/.test(this.clientId))throw new Error('Spotify app setup is not complete.');
    const verifier=randomToken(),state=randomToken();
    const redirect=new URL('./',location.href).href;
    const challenge=await pkceChallenge(verifier);
    sessionStorage.setItem('bitchord-spotify-pkce',JSON.stringify({verifier,state,redirect,created:Date.now(),clientId:this.clientId}));
    const url=new URL('https://accounts.spotify.com/authorize');
    for(const [key,value] of Object.entries({client_id:this.clientId,response_type:'code',redirect_uri:redirect,
      scope:'playlist-read-private playlist-read-collaborative user-library-read',state,
      code_challenge_method:'S256',code_challenge:challenge}))url.searchParams.set(key,value);
    location.assign(url.href);
  }
  async callback() {
    const params=new URLSearchParams(location.search);
    if(!params.has('code')&&!params.has('error'))return false;
    let saved;try{saved=JSON.parse(sessionStorage.getItem('bitchord-spotify-pkce'));}catch{}
    sessionStorage.removeItem('bitchord-spotify-pkce');
    window.history.replaceState({},'',location.pathname+location.hash);
    const code=validateCallback(saved,params);
    if(saved.clientId!==this.clientId||saved.redirect!==new URL('./',location.href).href)throw new Error('Spotify app configuration changed. Connect again.');
    const generation=this.generation;
    const response=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({grant_type:'authorization_code',client_id:this.clientId,code,redirect_uri:saved.redirect,code_verifier:saved.verifier})});
    const tokens=await checkedJSON(response,'Spotify');
    if(generation!==this.generation)return false;
    this.setTokens(tokens);return true;
  }
  setTokens(tokens) {
    if(!tokens.access_token)throw new Error('Spotify did not return an access token.');
    this.tokens={access:tokens.access_token,refresh:tokens.refresh_token||this.tokens?.refresh,
      expires:Date.now()+Number(tokens.expires_in||3600)*1000};
  }
  async accessToken() {
    if(!this.tokens)throw new Error('Connect Spotify first.');
    if(this.tokens.expires>Date.now()+30000)return this.tokens.access;
    if(!this.tokens.refresh)throw new Error('Spotify session expired. Connect again.');
    if(!this.refreshing) {
      const generation=this.generation;
      this.refreshing=(async()=>{
        const response=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
          body:new URLSearchParams({grant_type:'refresh_token',client_id:this.clientId,refresh_token:this.tokens.refresh})});
        const tokens=await checkedJSON(response,'Spotify');
        if(generation!==this.generation)throw new Error('Spotify was disconnected.');
        this.setTokens(tokens);
      })().finally(()=>{this.refreshing=null;});
    }
    await this.refreshing;return this.tokens.access;
  }
  async request(path) {
    const url=validateSpotifyPage(path);const token=await this.accessToken();
    return checkedJSON(await fetch(url,{headers:{Authorization:`Bearer ${token}`}}),'Spotify');
  }
  playlists() {return collectSpotifyPages('me/playlists?limit=50',url=>this.request(url));}
  likedTracks() {return collectSpotifyPages('me/tracks?limit=50',url=>this.request(url));}
  playlistTracks(id) {
    if(!/^[a-zA-Z0-9]{22}$/.test(id))throw new Error('Invalid Spotify playlist.');
    return collectSpotifyPages(`playlists/${id}/items?limit=50`,url=>this.request(url));
  }
  disconnect() {this.generation++;this.tokens=null;sessionStorage.removeItem('bitchord-spotify-pkce');}
}
let googleScript;
export function loadGoogle() {
  if(window.google?.accounts?.oauth2)return Promise.resolve();
  if(!googleScript)googleScript=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
    script.onload=()=>window.google?.accounts?.oauth2?resolve():reject(new Error('Google connection could not load.'));
    script.onerror=()=>{googleScript=null;reject(new Error('Google connection could not load.'));};document.head.append(script);
  });
  return googleScript;
}
export class YouTubeConnection {
  constructor(clientId) {this.clientId=clientId;this.token=null;this.expires=0;this.generation=0;}
  async prepare(onConnected,onError) {
    await loadGoogle();
    this.client=window.google.accounts.oauth2.initTokenClient({client_id:this.clientId,scope:GOOGLE_SCOPE,
      callback:response=>{
        if(this.pendingGeneration!==this.generation)return;
        if(response.error)return onError(new Error('Google access was declined. Connect again when ready.'));
        if(!window.google.accounts.oauth2.hasGrantedAllScopes(response,GOOGLE_SCOPE))return onError(new Error('YouTube read permission was not granted.'));
        this.token=response.access_token;this.expires=Date.now()+Number(response.expires_in)*1000;
        onConnected();
      },error_callback:()=>onError(new Error('Google sign-in closed or was blocked. Please try again.'))});
  }
  connect() {if(!this.client)throw new Error('Google connection is still loading.');this.pendingGeneration=this.generation;this.client.requestAccessToken({prompt:'consent'});}
  async request(resource,parameters) {
    if(!this.token||Date.now()>=this.expires)throw new Error('YouTube connection expired. Connect again.');
    const url=new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
    for(const [key,value] of Object.entries(parameters))if(value!==undefined)url.searchParams.set(key,value);
    return checkedJSON(await fetch(url,{headers:{Authorization:`Bearer ${this.token}`}}),'YouTube');
  }
  async pages(resource,parameters) {
    const items=[],seen=new Set();let next;
    do {
      const body=await this.request(resource,{...parameters,pageToken:next,maxResults:50});
      if(!Array.isArray(body.items))throw new Error('Unexpected YouTube library response.');
      items.push(...body.items);next=body.nextPageToken;
      if(next&&(seen.has(next)||seen.size>=200))throw new Error('YouTube returned too many or repeated pages.');
      seen.add(next);
    }while(next);
    return items;
  }
  playlists() {return this.pages('playlists',{part:'snippet,contentDetails',mine:true});}
  playlistTracks(id) {
    if(!/^[a-zA-Z0-9_-]{10,100}$/.test(id))throw new Error('Invalid YouTube playlist.');
    return this.pages('playlistItems',{part:'snippet,contentDetails',playlistId:id});
  }
  disconnect() {
    this.generation++;
    if(this.token&&window.google?.accounts?.oauth2)window.google.accounts.oauth2.revoke(this.token,()=>{});
    this.token=null;this.expires=0;
  }
}
