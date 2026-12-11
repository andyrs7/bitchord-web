import {parseShareLink,readSavedLinks,addSavedLink,writeSavedLinks} from './playlist-links.js?v=7';
const $=selector=>document.querySelector(selector);
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
export function mountPlaylists({showEmbed}) {
  let saved=[];
  const status=text=>{$('#playlist-status').textContent=text;};
  try{saved=readSavedLinks(localStorage);}catch{status('Saved links are unavailable. You can still add links for this session.');}
  try{sessionStorage.removeItem('bitchord-spotify-pkce');}catch{}
  function persist() {
    try{writeSavedLinks(localStorage,saved);return true;}
    catch{status('Browser storage is unavailable or full. Changes are available for this session only.');return false;}
  }
  function render() {
    const list=$('#saved-playlists');list.replaceChildren();
    $('#saved-playlist-count').textContent=`${saved.length} saved ${saved.length===1?'link':'links'}`;
    $('#playlist-empty').hidden=Boolean(saved.length);
    for(const item of saved) {
      const card=node('article');card.className='saved-playlist';
      const badge=node('span',item.provider);badge.className='provider-badge';
      const heading=node('h3',item.name),hint=node('p',item.embedded?'Official player available here':'Opens in the provider’s app or website');
      const actions=node('div');actions.className='account-actions';
      if(item.embedded){const play=node('button','Open player');play.setAttribute('aria-label',`Open player for ${item.name}`);play.onclick=()=>showEmbed(item,item.name);actions.append(play);}
      const open=node('a',`Open in ${item.provider} ↗`);open.href=item.url;open.target='_blank';open.rel='noopener noreferrer';actions.append(open);
      const rename=node('button','Rename');rename.setAttribute('aria-label',`Rename ${item.name}`);
      const editor=node('input');editor.value=item.name;editor.maxLength=160;editor.hidden=true;editor.setAttribute('aria-label',`New name for ${item.name}`);
      rename.onclick=()=>{if(editor.hidden){editor.hidden=false;editor.focus();rename.textContent='Save name';}
        else{const name=editor.value.trim();if(!name){status('Enter a playlist name.');return;}item.name=name;if(persist())status('Playlist name saved.');render();}};
      editor.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();rename.click();}};
      const remove=node('button','Remove');remove.setAttribute('aria-label',`Remove ${item.name}`);
      remove.onclick=()=>{saved=saved.filter(entry=>entry.key!==item.key);if(persist())status('Link removed from BitChord. Your original playlist is unchanged.');render();};
      actions.append(rename,remove);card.append(badge,heading,hint,editor,actions);list.append(card);
    }
  }
  $('#playlist-form').onsubmit=event=>{
    event.preventDefault();
    try{
      const item=parseShareLink($('#playlist-url').value);
      const result=addSavedLink(saved,item,$('#playlist-name').value);saved=result.items;
      if(persist())status(result.duplicate?'That playlist is already saved.':`${item.provider} link saved. ${item.embedded?'Tap Open player below.':`Tap Open in ${item.provider} below.`}`);
      render();$('#playlist-url').value='';$('#playlist-name').value='';
    }catch(error){status(error instanceof TypeError?'That link could not be read. Copy its Share link and try again.':error.message);}
  };
  $('#paste-playlist').onclick=async()=>{
    try{$('#playlist-url').value=await navigator.clipboard.readText();status('Link pasted. Give it a name if you like, then tap Save playlist.');}
    catch{status('Tap and hold the link box, then choose Paste.');}
    $('#playlist-url').focus();
  };
  $('#open-playlists').onclick=()=>{document.querySelector('[data-tab="Library"]').click();$('#playlist-url').focus();};
  render();return {show(name){$('#playlist-hub').hidden=name!=='Library';}};
}
