// Shared by the yard and the research board. Reserve automatic invitations on display.
const IslandUnlocks = (() => {
  const key = 'slimelab.unlock.v1';
  const thresholds = {parcel:7, mystery:10};
  const root = new URL('.', document.currentScript.src);
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const level = () => IslandEconomy.levelOf(read('slime-starter-trial-v2'));
  function seen(id) {
    return !!read(key)[id] || id === 'parcel' && !!(['true','1'].includes(localStorage.getItem('slimelab.parcel.unlock.v1')) || read('slimelab.island.story.v2').chapters?.includes(4));
  }
  function reserve(id, manual=false) {
    if (level()<thresholds[id] || (!manual && seen(id))) return false;
    try { localStorage.setItem(key, JSON.stringify({...read(key), [id]:true})); return true; }
    catch { return false; }
  }
  function ask(id, after=()=>{}) {
    const mystery=id==='mystery', dialog=document.createElement('dialog');
    dialog.className='unlock-invite';dialog.dataset.unlock=id;
    dialog.setAttribute('aria-labelledby','unlock-question');
    const face=new Image();
    face.src=new URL('art/neighbors/portraits/'+(mystery?'scientist-kitten':'courier-bear')+'-happy.webp',root);
    face.alt='';
    const question=document.createElement('p');question.id='unlock-question';
    const message=SlimeTr(mystery?'슬라임 주문 제작, 만들어 볼래요?':'함께 택배를 보낼까요?');
    question.textContent=message;
    const portrait=document.createElement('div');portrait.className='invite-portrait';portrait.append(face);
    dialog.append(portrait,question);
    for(const [label,accept] of [[mystery?'해 볼래!':'택배 보내기',true],['나중에',false]]) {
      const action=document.createElement(accept?'a':'button');
      action.textContent=SlimeTr(label);
      if(accept)action.href=new URL(mystery?'../mystery/mystery.html?from=island':'../parcel/slimeparcel.html?from=island',root);
      if(accept&&id==='parcel')action.onclick=()=>localStorage.setItem('slimelab.parcel.unlock.v1','1');
      if(!accept){action.type='button';action.onclick=()=>dialog.close();}
      dialog.append(action);
    }
    dialog.onclose=()=>{window.SlimeVoice?.stop();dialog.remove();after();};
    document.body.append(dialog);dialog.showModal();window.SlimeVoice?.speak(question,message);
  }
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('unlock.css',root);document.head.append(css);
  function research() {
    const badge=document.querySelector('#slime-research [data-role="level"]');
    if(!badge)return;
    const check=()=>IslandLife.serial(()=>{
      if(document.hidden||document.querySelector('dialog[open]'))return;
      // The workbench presents pending milestone invitations inside the level gift.
      const wallet=read('slime-starter-trial-v2');
      if([wallet.noticeLevel,...(wallet.lab?.shop?.waitingLevels||[])].some(lv=>Object.values(thresholds).includes(lv)))return;
      for(const id of Object.keys(thresholds))if(reserve(id)){ask(id,check);break;}
    });
    new MutationObserver(check).observe(badge,{childList:true});
    document.addEventListener('close',e=>{if(!e.target.matches('.unlock-invite'))check();},true);
    document.addEventListener('visibilitychange',check);window.addEventListener('pageshow',check);check();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',research);else research();
  return {reserve,seen,ask};
})();
