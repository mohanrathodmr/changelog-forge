const KEY='changelog-forge-v1';
export const defaultState=()=>({ raw:'', commits:[], currentVersion:'1.4.2', preOne:true, choreBump:'patch',
  project:'', template:'keepachangelog', notes:'', notesTouched:false, archive:[], checklist:{} });
export function load(){
  try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&typeof s==='object') return {...defaultState(),...s}; }catch{}
  return defaultState();
}
let timer;
export function save(state){ clearTimeout(timer); timer=setTimeout(()=>{ try{localStorage.setItem(KEY,JSON.stringify(state));}catch{} },150); }
export function saveNow(state){ try{localStorage.setItem(KEY,JSON.stringify(state));}catch{} }
