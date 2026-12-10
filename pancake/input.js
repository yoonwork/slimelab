// A selected ingredient must never intercept cooking gestures on an occupied pan.
export function toolFor(zone, selected, phase, ingredients) {
  if (ingredients.includes(zone)) return zone;
  if (zone === 'plate') return selected;
  if (zone === 'pan' && phase === 'empty' && selected === 'batter') return selected;
  return null;
}
export function destination(x,y,zones,scale=1) {
  // Exact visible regions take priority over enlarged touch targets.
  for(const [k,r] of Object.entries(zones))if(x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3])return k;
  let best=null,d=Infinity;
  for(const [k,r] of Object.entries(zones)){
    const cx=r[0]+r[2]/2,cy=r[1]+r[3]/2,w=Math.max(r[2],44/scale),h=Math.max(r[3],44/scale);
    if(Math.abs(x-cx)<=w/2&&Math.abs(y-cy)<=h/2){const n=Math.hypot(x-cx,y-cy);if(n<d){best=k;d=n;}}
  }return best;
}
