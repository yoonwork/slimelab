const fields=['day','coins','made','served','time','pan','stack','tops','over','orderWait','order','total','best','combo','bestBefore','extraTimeUsed'];
export const SAVE_KEY='pancake-hq-v2-session';
export function snapshot(game){const state={};for(const k of fields)state[k]=structuredClone(game[k]);state.orderWait=Math.max(0,state.orderWait);return JSON.stringify({version:2,state});}
export function restore(game,raw){
  try{
    const {version,state:s}=JSON.parse(raw);if(version!==2||!s)return false;
    const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
    for(const k of ['day','coins','made','served','time','orderWait','total','best','combo'])if(!num(s[k],k==='orderWait'?-150:0,k==='time'?150:1e9))return false;
    if(!Number.isInteger(s.day)||s.day<1||typeof s.over!=='boolean')return false;
    const pan=p=>p&&['empty','pour','side1','flip','side2'].includes(p.phase)&&['r','c1','c2','flipT'].every(k=>num(p[k],0,1e6));
    if(!pan(s.pan)||!Array.isArray(s.stack)||s.stack.length>4||!s.stack.every(pan))return false;
    const tops=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>['straw','blue','banana','peach','syrup','butter','cream'].includes(k)&&num(v,0,4));
    if(!tops(s.tops))return false;
    if(s.order&&(!num(s.order.n,1,4)||!tops(s.order.needs)||!num(s.order.t,0,1000)||!num(s.order.max,1,1000)||!num(s.order.customer,0,3)))return false;
    for(const k of fields)if(k!=='bestBefore')game[k]=s[k];game.bestBefore=Number.isFinite(s.bestBefore)?s.bestBefore:game.best;game.extraTimeUsed=s.extraTimeUsed===true;game.pouring=null;game.feedback=null;game.endPour();game.paused=true;return true;
  }catch{return false;}
}
