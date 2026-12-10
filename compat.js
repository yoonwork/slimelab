// 옛 아이폰(iOS 15)·옛 안드로이드 웹뷰에 없는 기능 채우기
(function(){
  function at(n){n=Math.trunc(n)||0;if(n<0)n+=this.length;return n<0||n>=this.length?undefined:this[n];}
  [Array,String].concat(typeof Int8Array!=='undefined'?[Object.getPrototypeOf(Int8Array)]:[]).forEach(function(C){
    if(!C.prototype.at)Object.defineProperty(C.prototype,'at',{value:at,writable:true,configurable:true});
  });
  if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:function(o,k){return Object.prototype.hasOwnProperty.call(o,k);},writable:true,configurable:true});
  function last(name,pick){
    if(!Array.prototype[name])Object.defineProperty(Array.prototype,name,{value:function(f,t){
      for(var i=this.length-1;i>=0;i--)if(f.call(t,this[i],i,this))return pick?this[i]:i;
      return pick?undefined:-1;
    },writable:true,configurable:true});
  }
  last('findLast',true);last('findLastIndex',false);
  function roundRect(x,y,w,h,r){
    var a=Array.isArray(r)?r.slice():[r||0];
    if(a.length===1)a=[a[0],a[0],a[0],a[0]];else if(a.length===2)a=[a[0],a[1],a[0],a[1]];else if(a.length===3)a=[a[0],a[1],a[2],a[1]];
    var m=Math.min(Math.abs(w),Math.abs(h))/2;a=a.map(function(v){return Math.max(0,Math.min(m,+(v&&v.x!==undefined?v.x:v)||0));});
    this.moveTo(x+a[0],y);
    this.lineTo(x+w-a[1],y);this.arcTo(x+w,y,x+w,y+a[1],a[1]);
    this.lineTo(x+w,y+h-a[2]);this.arcTo(x+w,y+h,x+w-a[2],y+h,a[2]);
    this.lineTo(x+a[3],y+h);this.arcTo(x,y+h,x,y+h-a[3],a[3]);
    this.lineTo(x,y+a[0]);this.arcTo(x,y,x+a[0],y,a[0]);
    this.closePath();
  }
  ['CanvasRenderingContext2D','OffscreenCanvasRenderingContext2D','Path2D'].forEach(function(n){
    var C=self[n];if(C&&!C.prototype.roundRect)Object.defineProperty(C.prototype,'roundRect',{value:roundRect,writable:true,configurable:true});
  });
  // iOS 15.3 아래에는 <dialog>가 없어요
  var probe=document.createElement('dialog');
  if(typeof probe.showModal!=='function'){
    var D=Object.getPrototypeOf(probe),st=document.createElement('style');
    st.textContent='dialog:not([open]){display:none!important}dialog[open]{position:fixed;inset:0;margin:auto;width:-webkit-fit-content;width:fit-content;height:-webkit-fit-content;height:fit-content;max-width:100%;max-height:100%;z-index:2147483000;box-shadow:0 0 0 200vmax rgba(60,27,46,.42)}';
    (document.head||document.documentElement).appendChild(st);
    Object.defineProperty(D,'open',{configurable:true,get:function(){return this.hasAttribute('open');},set:function(v){if(v)this.setAttribute('open','');else this.removeAttribute('open');}});
    D.show=D.showModal=function(){this.setAttribute('open','');var f=this.querySelector('[autofocus],button');if(f)try{f.focus({preventScroll:true});}catch(e){}};
    D.close=function(v){if(!this.hasAttribute('open'))return;if(v!==undefined)this.returnValue=v;this.removeAttribute('open');var me=this;setTimeout(function(){var e=new Event('close');if(typeof me.onclose==='function'&&!('onclose' in HTMLElement.prototype))me.onclose(e);me.dispatchEvent(e);},0);};
    document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;var o=document.querySelectorAll('dialog[open]'),d=o[o.length-1];if(!d)return;var c=new Event('cancel',{cancelable:true});if(d.dispatchEvent(c))d.close();});
  }
})();
