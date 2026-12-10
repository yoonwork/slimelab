/* Cushion lines are in the approved sprite's own rectangle. Coordinates refer to the
   avatar shoe baseline, about ten world pixels below the seated hip. */
window.ApprovedRoomSeats = (() => {
  const art = id => 'art/approved-seating/' + id + '.webp';
  const wide = (range, height) => ({facing:'down', seat:[.5,height], seatRange:range});
  const snow = {
    bench: wide([.19,.79], .52),
    sofa: wide([.25,.75], .67),
    armchair: {facing:'down', seat:[.5,.79]},
    'desk-chair': {facing:'up', seat:[.50,.62], deskChair:true},
    bed: {bedding:[.51,.28]}
  };
  const cafe = {
    'window-bench': wide([.24,.76], .56),
    loveseat: wide([.23,.76], .71),
    armchair: {facing:'left', seat:[.43,.70],
      seatAnchors:{left:[.42,.71], right:[.58,.71]},
      frontOverlay:art('cafe-armchair-rim')},
    'bistro-chair-east': {facing:'right', seat:[.52,.65]},
    'bistro-chair-west': {facing:'left', seat:[.48,.65]}
  };
  const ribbon = {
    bench: wide([.19,.64], .44),
    sofa: wide([.24,.76], .70),
    chair: {facing:'down', seat:[.50,.59], deskChair:true, swivelDesk:'desk'},
    bunk: {bedding:[.52,.30]}
  };
  const boutique = {
    bench: wide([.25,.75], .64),
    'fitting-stool': {facing:'down', seat:[.47,.58]}
  };
  const rules = {snow,cafe,ribbon,boutique};
  function views(item, names, anchors, overlays) {
    item.views = Object.fromEntries(Object.entries(names).map(([key,name])=>[key,name ? art(name) : item.img]));
    item.seatAnchors = anchors;
    if(overlays) item.frontOverlay = Object.fromEntries(Object.entries(overlays).map(([k,v])=>[k,art(v)]));
    item.turnable = true;
  }
  return {apply(theme,room) {
    for(const [id,props] of Object.entries(rules[theme])) {
      const item = room.items[id];
      if(!item) continue;
      Object.assign(item,props);
      if (item.seat) item.allowSideMount = true;
    }
    if(theme==='snow') {
      views(room.items['desk-chair'],{up:null,down:'snow-down',left:'snow-left',right:'snow-right'},
        {up:[.50,.50],down:[.50,.68],left:[.42,.69],right:[.58,.69]},{up:'snow-up-back'});
    }
    if(theme==='ribbon') {
      views(room.items.chair,{down:null,up:'ribbon-up',left:'ribbon-left',right:'ribbon-right'},
        {up:[.50,.50],down:[.50,.60],left:[.42,.64],right:[.58,.64]},
        {up:'ribbon-up-back',left:'ribbon-left-rim',right:'ribbon-right-rim'});
    }
    if(theme==='cafe') {
      const east=room.items['bistro-chair-east'], west=room.items['bistro-chair-west'];
      for (const chair of [east,west]) {
        views(chair,{up:'cafe-up',down:'cafe-down',left:null,right:null},
          {up:[.50,.55],down:[.50,.71],left:[.40,.67],right:[.60,.67]},{up:'cafe-up-back'});
        chair.views.left=west.img; chair.views.right=east.img;
      }
    }
    return room;
  }};
})();
