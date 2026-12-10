// One character and a live fitting-room mirror. Changes are committed by the apply button.
(() => {
  const wardrobe = window.RoomWardrobe;
  const parts = {face:'얼굴',eyes:'눈매',expression:'표정',hair:'헤어',color:'머리색',accessory:'장식',outfit:'옷'};
  const directions = ['정면','왼쪽','뒷모습','오른쪽'];
  const el = (name,cls,value) => {
    const n=document.createElement(name);
    if(cls)n.className=cls;
    if(value!=null)n.textContent=value;
    return n;
  };
  function button(cls,text) {
    const b=el('button',cls,text); b.type='button';return b;
  }
  let dialog,mirror,options,viewButton,notice,save,tabBar,closeButton,initialFocus;
  let look,part='face',view=0,revision=0,busy=false;
  async function draw(c,spec,direction,portrait) {
    const nativeView = direction === 3 ? 1 : direction;
    const im = await wardrobe.sample(spec,nativeView);
    const ctx=c.getContext('2d');
    ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,c.width,c.height);
    ctx.save();
    if(direction===3){ctx.translate(c.width,0);ctx.scale(-1,1);}
    if(portrait)ctx.drawImage(im,3,5,74,63,0,0,c.width,c.height);
    else ctx.drawImage(im,0,0,80,100,0,0,c.width,c.height);
    ctx.restore();
  }
  function render() {
    const token=++revision;
    notice.textContent='';
    for(const b of tabBar.children)b.setAttribute('aria-pressed',String(b.dataset.part===part));
    viewButton.textContent=directions[view]+' ↻';
    viewButton.setAttribute('aria-label',directions[view]+' · 다음 방향 보기');
    options.setAttribute('aria-label',parts[part]+' 선택');
    const queue=[];
    const mirrorFrame=Object.assign(el('canvas'),{width:80,height:100});
    queue.push(draw(mirrorFrame,look,view,false).then(()=>{
      if(token!==revision)return;
      const g=mirror.getContext('2d');g.clearRect(0,0,80,100);g.drawImage(mirrorFrame,0,0);
    }));
    const buttons=wardrobe.choices[part].map((name,i)=>{
      const b=button('closet-option'); b.dataset.optionIndex=i;
      b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(i===look[part]));
      const isHead=part!=='outfit';
      const c=Object.assign(el('canvas'),{width:isHead?74:80,height:isHead?63:100});
      c.setAttribute('aria-hidden','true');
      b.append(c,el('span','',name));
      queue.push(draw(c,{...look,[part]:i},0,isHead));
      b.onclick=()=>{
        if(busy)return;
        options.focus({preventScroll:true});look={...look,[part]:i};render();
        options.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      };
      return b;
    });
    options.replaceChildren(...buttons);
    return Promise.all(queue).catch(()=>{
      if(token===revision)notice.textContent='그림을 열지 못했어요. 다시 선택해 주세요.';
    });
  }
  function build() {
    dialog=el('dialog');dialog.id='minimi-closet';dialog.setAttribute('aria-labelledby','closet-title');
    const header=el('header','closet-header'), title=el('h2','','미니미 꾸미기');title.id='closet-title';
    closeButton=button('closet-close','×');closeButton.setAttribute('aria-label','닫기');closeButton.dataset.cancelLook='';
    closeButton.onclick=()=>{if(!busy)dialog.close();};header.append(title,closeButton);
    tabBar=el('div','closet-tabs');tabBar.setAttribute('role','group');tabBar.setAttribute('aria-label','꾸미기 종류');
    for(const [id,name] of Object.entries(parts)){
      const b=button('closet-tab',name);b.dataset.part=id;
      b.onclick=()=>{if(busy)return;part=id;options.scrollTop=0;b.scrollIntoView({block:'nearest',inline:'nearest'});render();};
      tabBar.append(b);
    }
    const body=el('div','closet-body'),reflection=el('div','closet-mirror');
    mirror=el('canvas');mirror.dataset.mirror='';mirror.width=80;mirror.height=100;mirror.setAttribute('role','img');mirror.setAttribute('aria-label','선택한 미니미 모습');
    viewButton=button('closet-view');viewButton.dataset.view='';viewButton.onclick=()=>{if(!busy){view=(view+1)%4;render();}};
    reflection.append(mirror,viewButton);
    options=el('div','closet-options');options.setAttribute('role','group');options.tabIndex=-1;body.append(reflection,options);
    const footer=el('footer','closet-footer');
    notice=el('span','closet-notice');notice.setAttribute('role','status');save=button('closet-apply','이 모습으로 저장');save.dataset.saveLook='';
    save.onclick=async()=>{
      if(busy)return;
      busy=true;save.disabled=true;
      try{await wardrobe.apply(look);dialog.close();}
      catch{notice.textContent='저장하지 못했어요. 다시 시도해 주세요.';}
      finally{busy=false;save.disabled=false;}
    };
    footer.append(notice,save);dialog.append(header,tabBar,body,footer);document.body.append(dialog);
    dialog.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')||[' ','w','a','s','d','e'].includes(e.key.toLowerCase()))e.stopPropagation();});
    dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    dialog.addEventListener('close',()=>{++revision;window.MinimiRoom.setWardrobeOpen(false);initialFocus?.focus({preventScroll:true});});
  }
  window.MinimiCloset={get isOpen(){return !!dialog?.open;},open(){
    if(!dialog)build();
    if(dialog.open)return;
    initialFocus=document.activeElement;look=wardrobe.look;part='face';view=0;
    window.MinimiRoom.setWardrobeOpen(true);dialog.showModal();tabBar.scrollLeft=0;options.scrollTop=0;render();
  }};
})();
