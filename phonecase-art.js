// 12/13 아스트라: 같은 조명의 볼록 스티커 원화와 펄·실리콘을 별도 레이어로 그린다.
window.PhonecaseArt = (() => {
  const W = 260, H = 526, PAD = 30, TILE = 160;
  // 12/16 아이패드: 케이스가 화면을 꽉 채우면 2배로는 흐려서 3배로 구워요.
  const RES = Math.max(Math.min(screen.width,screen.height),Math.min(innerWidth,innerHeight))>=700 ? 3 : 2;
  const firstStone=120,isStone=type=>type>=firstStone&&type<firstStone+12;
  const colors = ['#f0cf83','#eea7b6','#a6cee7','#a4d6c2','#c3b1de','#eedfc2'];
  const sheetSizes = {
    picnic:[44,43,45,44,45,43,42,43,41,43,43,44,44,42,44,46,42,42,44,43,44,42,45,42],
    'clear-jelly':[43,39,38,38,36,30,35,34,38,39,28,42,39,40,42,34,36,39,38,36,42,37,36,34],
    rhinestones:[...Array(6).fill(17),...Array(6).fill(10),61,61,61,61,69,69,69,65,71,71,71,71]
  };
  // 12/16 웹 지피티로 그린 5줄(30개) 시트. 순서를 바꾸면 저장된 스티커 번호가 바뀌니 뒤에만 붙여요.
  const FIVE_ROW_SHEETS=[
    ['gpt-bakery','동물 빵집','#f2d6ad',24,'곰 얼굴 빵|토끼 크림빵|고양이 메론빵|병아리 카스텔라|판다 찐빵|돼지 찹쌀떡|강아지 마카롱|햄스터 도넛|펭귄 슈크림|개구리 녹차 롤케이크|곰 와플|토끼 딸기 롤|고양이 발바닥 쿠키|여우 크루아상|양 머랭|물범 찹쌀떡|오리 팬케이크|코알라 초코빵|다람쥐 밤빵|닥스훈트 바게트|곰 푸딩|토끼 딸기 케이크|병아리 에그타르트|고양이 식빵|부엉이 머핀|고슴도치 밤빵|거북이 메론빵|생쥐 치즈 타르트|고래 크림빵|곰 쿠키 병'],
    ['gpt-bedtime','꿈나라','#d8d1f0',24,'잠모자 토끼|베개 안은 곰|방석 위 고양이|안대 쓴 양|잠모자 초승달|별 베개|구름 침대|토끼 슬리퍼|따뜻한 우유|마시멜로 코코아|졸린 자명종|곰 인형|버섯 무드등|침낭 속 강아지|달 위 부엉이|물주머니 펭귄|별 담은 병|동화책 더미|고무 오리|거품 욕조|토끼 샴푸|돌돌 수건|비누 거품|칫솔과 치약|찻잔 속 햄스터|구름 위 물범|하트 꿈 방울|줄무늬 잠옷|작은 등불|베개 안은 코알라'],
    ['gpt-room','미니 방','#f4d2dc',24,'이불 침대|동글 소파|안락의자|스탠드 조명|탁상 램프|몬스테라 화분|선인장 화분|동그란 러그|하트 쿠션|작은 책장|레코드플레이어|옛날 텔레비전|미니 냉장고|찻주전자|찻잔|벽시계|커튼 창문|옷장|거울 화장대|노트북 책상|라디오|토스터|주전자|세탁기|모자 옷걸이|전신 거울|작은 피아노|금붕어 어항|걸이 화분|털실 바구니'],
  ];
  const extraSheets=[
    ['clay','클레이 미니',35,'흰 뱁새|파랑새|병아리|아기 물개|펭귄|오리|연보라 새|졸린 민트 새|곱슬 병아리|점박이 물개|회색 펭귄|참새|딸기|당근|우유팩|주먹밥|빵|아보카도|쌀과자|복숭아|체리|버터 토스트|완두콩|옥수수'],
    ['sushi','투명 초밥',38,'연어 초밥|계란 초밥|김말이|새우 초밥|참치 초밥|아보카도 초밥|오이 김말이|간장 종지|젓가락|녹차 잔|투명 컵|초생강|연어알 군함|삼각 주먹밥|연어 김말이|장어 초밥|고추냉이|밥공기|풋콩|도시락|유리 머그|간장병|분홍 초밥|김 띠 연어 초밥'],
    ['gelanimals','젤리 동물 얼굴',37,'곰|토끼|고양이|강아지|햄스터|판다|여우|코알라|수달|물범|양|오리|병아리|돼지|생쥐|개구리|너구리|다람쥐|펭귄|고슴도치|레서판다|늘어진 귀 토끼|시바견|코끼리'],
    ['geltreats','젤리 과일과 간식',36,'체리|딸기|복숭아|오렌지|포도|수박|키위|블루베리|파인애플|배|사과|자두|푸딩|딸기 젤리|블루베리 아이스바|하트 사탕|젤리곰|버블티|막대사탕|네모 젤리|딸기 아이스크림|포장 사탕|멜론 소다|젤리 링'],
    ['animals','동물 친구들',42,'줄무늬 고양이|귀가 긴 강아지|씨앗 든 햄스터|앉은 판다|펭귄|아기 오리|손 흔드는 물범|복슬양|웅크린 고양이|점박이 강아지|잠자는 햄스터|걷는 판다|헤엄치는 펭귄|청둥오리|점박이 물범|방울 단 양|기지개 켜는 고양이|코기|둥근 햄스터|판다 얼굴|펭귄 새끼|흰 오리|웃는 물범|양 얼굴'],
    ['fruit','미니 과일',34,'체리 한 쌍|딸기|레몬 조각|복숭아|청포도|수박 조각|키위 단면|블루베리|검붉은 체리|반쪽 딸기|레몬|반쪽 복숭아|보라 포도|통수박|통키위|블루베리 가지|산딸기|배|살구|풋사과|파인애플|귤|자두|멜론'],
    ['trinkets','문구와 소품',39,'연필|지우개|편지|민트 카메라|헤드폰|리본핀|진주목걸이|향수병|크레용|수첩|테이프|클립|만년필|하트 메모지|집게|즉석 카메라|진주 머리핀|손거울|안경|빗|콤팩트|가방|잉크병|편지지'],
    ['sky','하늘',40,'구름|무지개|초승달|노란 별|웃는 해|비행기|분홍 풍선|비구름|보라 별|보름달|떠오르는 해|글라이더|열기구|노을 구름|쌍무지개|풍선 다발|은빛 별|고리 행성|지구|종이비행기|연|보라 구름|분홍 구름|구름 뒤의 해']
  ].map(([file,label,size,names])=>({file,label,size,names:names.split('|')}));
  const glyphs=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789♡☆!?&@#%+=♪★');
  for(const [style,label] of [['pastel','파스텔'],['clear','투명']]){
    for(let i=0;i<2;i++){
      extraSheets.push({file:'letters-'+style+'-'+(i+1),label:label+(i?' 글자·기호':' 알파벳'),size:30,skip:i===1?[2,3,4,5,6,7,8,9,10,11]:null, // 12/16 숫자 칸만 숨김(Y·Z·♡·☆ 같은 기호는 그대로, 붙인 숫자도 그대로 보여요)
        names:glyphs.slice(i*24,(i+1)*24).map(ch=>label+' '+ch)});
    }
  }
  // Append sheets here so saved type and page numbers keep their meanings.
  for(const [tone,label,tint,names] of [
    ['mint','초록 민트','#c3dfcb','개구리 얼굴|헤엄치는 거북이|긴목 공룡|대나무 판다|누운 악어|클로버 꼬리 올챙이|꽃 핀 선인장|브로콜리|찻잎 한 쌍|풋사과|멜론 조각|민트 소프트콘|키위 단면|완두콩 형제|삼각 주먹밥|오이 김말이|아보카도|둥근 찻주전자|배|은행잎|보온병|피망|수박 조각|민트 버섯'],
    ['pink','딸기우유','#f3c6d1','아기 돼지 얼굴|한 귀 접은 토끼|웅크린 고양이|잎 달린 복숭아|벚꽃|튤립 봉오리|딸기우유|딸기 찹쌀떡|포장 하트 사탕|딸기잼 병|젤리 발바닥|장미 송이|쌍둥이 체리|체크 손가방|딸기 아이스바|딸기 크레페|분홍 우산|부채조개|체리 소다 플로트|하트 봉투|토슈즈 한 켤레|꽃잎 도넛|물방울 수면모자|백조'],
    ['blue','하늘 파랑','#c2ddef','엎드린 물범|물 뿜는 고래|날개 편 펭귄|둥근 복어|가오리|돌고래|비구름|물방울|수국|블루베리 한 쌍|소다 캔|모자 쓴 얼음|돛단배|오리 튜브|작은 잠수함|눈 결정|해파리|삼각 샌드위치|밀크셰이크 병|마들렌|체크 베개|음표 한 쌍|둥근 손거울|소라 껍데기'],
    ['butter','버터 노랑','#f5e1a2','알 깨고 나온 병아리|곰 얼굴|얼룩귀 강아지|씨앗 품은 햄스터|갈기 사자|잠든 사슴|잎 달린 레몬|껍질 벗은 바나나|별 젤리|달걀 프라이|캐러멜 푸딩|해바라기|벌꿀 단지|옥수수|하트 와플|구멍 치즈|망고 조각|파인애플|버터 토스트|크루아상|팬케이크 탑|방긋 웃는 해|아기 오리|리본 보닛'],
    ['lavender','라벤더','#d9caed','나뭇가지 안은 코알라|곱슬양|앉은 코끼리|하마 얼굴|꼬마 문어|줄무늬 꼬리 라쿤|포도송이|나비|라벤더 꽃가지|반쪽 군고구마|통통 리본|팬지|무화과 단면|가지|자두|블랙베리|크림 마카롱|돌돌이 막대사탕|초승달|줄무늬 벙어리장갑|향수병|프릴 치마|하트 선글라스|롤러스케이트']
  ]){
    extraSheets.push({file:'tone-'+tone,label,tint,size:24,names:names.split('|').map(name=>label+' '+name)});
  }
  const firstDecoden=144+extraSheets.length*24;
  extraSheets.push({file:'decoden',label:'데코덴 파츠',tint:'#ecc1c0',size:57,
    names:'꼭지 딸기|딸기 단면|루비 딸기|체리 한 쌍|분홍 마카롱|버터 쿠키|하트 초콜릿|바닐라 웨하스|분홍 리본|진주|옆으로 자른 딸기|연분홍 딸기|체리|피스타치오 마카롱|딸기잼 쿠키|초콜릿 조각|딸기 웨하스 롤|아이보리 리본|세 알 진주|초코칩 쿠키|레몬 마카롱|꽃 초콜릿|딸기 웨하스|빨강 리본'.split('|')});
  // 12/16 5줄(30개) 시트: 저장된 스티커 번호가 안 바뀌게 데코덴 뒤에만 붙여요.
  for(const [file,label,tint,size,names] of FIVE_ROW_SHEETS)
    extraSheets.push({file,label,tint,size,count:30,names:names.split('|')});
  for(const s of extraSheets)sheetSizes[s.file]=Array(s.count||24).fill(s.size);
  sheetSizes.decoden=[72,76,72,57,56,55,50,52,67,24,68,65,54,55,56,55,56,65,44,55,54,49,56,65];
  // 12/16 아이폰: 피크닉 말고 26장 원본은 '나중에 받기'(phonecase 팩). 받기 전엔 앱 안 반 크기 시트(img/phonecase/s/)로 다 그대로 써요
  // (쪽·꽉 채우기·저장된 케이스 모두 같은 번호). 원본은 앱이 와이파이에서 미리 받아요(AppDelegate rank: 노래 다음). 받은 다음 진입부터 원본. 안드로이드·웹은 늘 원본
  const PK=window.__slimePacks, full=!Array.isArray(PK)||PK.indexOf('phonecase')>=0;
  const sheets = ['picnic','charms','garden','sweets','clear-jelly','rhinestones',...extraSheets.map(s=>s.file)].map(name => {
    const image = new Image();
    image.src = 'img/phonecase/'+(full||name==='picnic'?'':'s/')+name+'.webp';
    return {image,name,sizes:sheetSizes[name] || Array(24).fill(45)};
  });
  // 시트마다 첫 스티커 번호와 개수(대부분 24개, 5줄 시트는 30개)
  const counts=sheets.map(s=>s.sizes.length),starts=counts.map((_,i)=>counts.slice(0,i).reduce((a,b)=>a+b,0));
  const canvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  const tiles = sheets.flatMap(({image,sizes},sheet) => sizes.map((size,i) => ({
    image, sheet, size, col:i%6, row:Math.floor(i/6), rows:Math.ceil(sizes.length/6)
  })));
  const sizes = tiles.map(tile => tile.size);
  function drawTile(g,type,x,y,w,h,start=0,fraction=1){
    const {image,col,row}=tiles[type];if(!image.naturalWidth)return; // 못 불러온 시트는 안 그려요
    const k=image.naturalWidth/960; // 반 크기 시트면 k=0.5
    g.drawImage(image,(col+start)*TILE*k,row*TILE*k,fraction*TILE*k,TILE*k,x,y,w,h);
  }
  const chips = [],glints = [];
  function sparklingChip(chip){
    const c=canvas(chip.width,chip.height),g=c.getContext('2d');
    g.drawImage(chip,0,0);
    // The bright facet throws two crossed rays, softened by a small halo.
    g.translate(117,64);
    const glow=g.createRadialGradient(0,0,0,0,0,26);
    glow.addColorStop(0,'#fff');glow.addColorStop(.22,'#fff9');glow.addColorStop(1,'#fff0');
    g.fillStyle=glow;g.fillRect(-26,-26,52,52);
    g.rotate(.12);g.beginPath();g.moveTo(0,-31);g.lineTo(3,-3);g.lineTo(24,0);g.lineTo(3,3);
    g.lineTo(0,31);g.lineTo(-3,3);g.lineTo(-24,0);g.lineTo(-3,-3);g.closePath();
    g.fillStyle='#fff';g.fill();return c;
  }
  // 한 장을 못 불러오면 다른 쪽(원본↔반 크기)으로 한 번 더, 그래도 안 되면 그 장만 빼고(broken) 나머지로 놀아요 — 한 장 때문에 케이스 전체가 멈추지 않게
  const broken = new Set();
  const ready = Promise.all(sheets.map(({image,name},i) => image.decode().catch(() => {
    if(name==='picnic'){broken.add(i);return;}
    image.src='img/phonecase/'+(image.getAttribute('src').indexOf('/s/')>=0?'':'s/')+name+'.webp';
    return image.decode().catch(()=>{broken.add(i);});
  })));
  const sheetOk = i => !broken.has(i), typeOk = t => !broken.has(tiles[t]?.sheet);
  function chipFor(i){
    if(!chips[i]){
      const c=canvas(176,176), g=c.getContext('2d');
      g.shadowColor='rgba(66,39,29,.52)';g.shadowOffsetY=3.5;g.shadowOffsetX=1.6;g.shadowBlur=3;
      drawTile(g,i,8,7,TILE,TILE);
      chips[i]=c;
      if(isStone(i))glints[i]=sparklingChip(c);
    }
    return chips[i];
  }
  function gradient(g,x,y,u,v,stops){
    const p=g.createLinearGradient(x,y,u,v);
    for(const [t,col] of stops)p.addColorStop(t,col);
    return p;
  }
  function tint(hex,t){
    return 'rgb('+[1,3,5].map(k=>{const v=parseInt(hex.slice(k,k+2),16);return Math.round(t>0?v+(255-v)*t:v*(1+t));}).join(',')+')';
  }
  // Quadratic-free quarter circles work in older Capacitor webviews too.
  function rounded(p,x,y,w,h,r){
    p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);
    p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();
  }
  function ring(g,outer,inner,fill){
    const p=new Path2D();rounded(p,...outer);rounded(p,...inner);g.fillStyle=fill;g.fill(p,'evenodd');
  }
  const textures=[];
  function glitter(){
    if(textures[0])return textures[0];
    const c=canvas(520,1052), g=c.getContext('2d'), img=g.createImageData(c.width,c.height);
    let seed=1213;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    for(let y=0,k=0;y<c.height;y++){
      for(let x=0;x<c.width;x++,k+=4){
        const v=rand(),t=rand(),cloud=Math.sin(x*.012+y*.008)*.5+Math.sin(x*.017-y*.01)*.5;
        const value=v>.82?238+rand()*17:160+v*65+cloud*5;
        img.data[k]=value+5;img.data[k+1]=value+(t>.68?4:0);img.data[k+2]=value+(t<.35?10:2);img.data[k+3]=145+v*95;
      }
    }
    g.putImageData(img,0,0);
    for(let i=0;i<10400;i++){
      const x=rand()*c.width,y=rand()*c.height,r=.25+rand()*1.22;
      g.fillStyle=['#fff9','#ffffffbe','#e7e3f599','#f7ead399','#b7bec177'][i%5];
      g.beginPath();g.ellipse(x,y,r,.45+r*.35,rand()*3,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<110;i++){
      const x=rand()*c.width,y=rand()*c.height,r=1+rand()*2;
      g.fillStyle='rgba(255,255,255,.88)';g.beginPath();g.moveTo(x-r,y);g.quadraticCurveTo(x,y,x,y-r*1.4);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r*1.4);g.quadraticCurveTo(x,y,x-r,y);g.fill();
    }
    return textures[0]=c;
  }
  function bevel(g,x,y,w,h,r,width,hex){
    // A rounded cross-section changes its normal from the outside wall to the inside lip.
    const scale=2,c=canvas(Math.ceil(w*scale),Math.ceil(h*scale)),ctx=c.getContext('2d');
    const pixels=ctx.createImageData(c.width,c.height),rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    for(let j=0,k=0;j<c.height;j++)for(let i=0;i<c.width;i++,k+=4){
      const px=(i+.5)/scale-w/2,py=(j+.5)/scale-h/2;
      const dx=Math.abs(px)-w/2+r,dy=Math.abs(py)-h/2+r,ax=Math.max(0,dx),ay=Math.max(0,dy),len=Math.hypot(ax,ay);
      const depth=r-len-Math.min(Math.max(dx,dy),0);
      if(depth<0||depth>width)continue;
      const nx=(len?ax/len:+(dx>dy))*Math.sign(px),ny=(len?ay/len:+(dy>=dx))*Math.sign(py);
      const a=(.5-depth/width)*Math.PI,n=Math.sin(a),z=Math.cos(a);
      const light=clampLight((-.49*nx-.58*ny)*n+.65*z);
      const spec=Math.pow(clampLight((-.31*nx-.33*ny)*n+.89*z),18);
      const shade=.74+.29*light+.065*z;
      const grain=((i*47+j*17+i*j*11)%13)/13-.5;
      for(let ch=0;ch<3;ch++)pixels.data[k+ch]=rgb[ch]*shade+23*spec+grain*2;
      pixels.data[k+3]=Math.min(1,depth*2,(width-depth)*2)*255;
    }
    ctx.putImageData(pixels,0,0);g.drawImage(c,x,y,w,h);
  }
  const clampLight=n=>Math.max(0,Math.min(1,n));
  function clearCase(g,paint){
    // 12/16 핀터레스트 투명 젤리 케이스: 바닥이 그대로 비치고, 두꺼운 범퍼만 유리처럼 빛나요.
    const mix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*k+parseInt(b.slice(i,i+2),16)*(1-k)).toString(16).padStart(2,'0')).join('');
    const glass=mix(paint,'#e4eef4',.3),rimW=11; // 고른 색은 살짝만 비치고, 테두리는 맑은 유리빛
    const back=new Path2D();rounded(back,rimW-2,rimW-2,W-2*rimW+4,H-2*rimW+4,34);rounded(back,15,14,114,121,28);
    g.save();g.clip(back,'evenodd');
    g.fillStyle='rgba(255,255,255,.06)';g.fillRect(0,0,W,H);
    // 두꺼운 테두리 안쪽으로 빛이 꺾여 생기는 옅은 그늘
    for(let i=0;i<7;i++){const p=new Path2D();rounded(p,rimW-2+i,rimW-2+i,W-2*(rimW-2+i),H-2*(rimW-2+i),34-i);g.strokeStyle='rgba(96,120,138,'+(.07-i*.009).toFixed(3)+')';g.lineWidth=1.2;g.stroke(p);}
    // 유리 반사 띠 두 줄(천 무늬는 그대로 보이게 아주 옅게)
    g.fillStyle=gradient(g,0,0,W*.9,H*.62,[[0,'#fff0'],[.2,'#fff0'],[.25,'#ffffff30'],[.31,'#ffffff12'],[.34,'#fff0'],[.38,'#ffffff1e'],[.395,'#fff0'],[1,'#fff0']]);
    g.fillRect(0,0,W,H);g.restore();
    for(const [x,y,w,h] of [[-3,79,7,19],[-3,115,7,42],[-3,165,7,37],[W-4,133,7,55]]){
      const button=new Path2D();rounded(button,x,y,w,h,3);g.fillStyle=glass+'aa';g.fill(button);
      g.strokeStyle='#ffffffcc';g.lineWidth=.9;g.stroke(button);
    }
    // 범퍼: 둥근 단면을 반투명으로 구워서 두께가 보이게
    g.save();g.globalAlpha=.4;bevel(g,0,0,W,H,41,rimW,glass);bevel(g,10.5,10,124,129,32,11,glass);g.restore();
    const line=(x,y,w,h,r,col,lw)=>{const p=new Path2D();rounded(p,x,y,w,h,r);g.strokeStyle=col;g.lineWidth=lw;g.stroke(p);};
    line(.4,.4,W-.8,H-.8,40.6,'rgba(92,110,124,.42)',.8);
    line(rimW-.4,rimW-.4,W-2*rimW+.8,H-2*rimW+.8,41-rimW,'rgba(255,255,255,.9)',1.1);
    line(rimW+.7,rimW+.7,W-2*rimW-1.4,H-2*rimW-1.4,40-rimW,'rgba(92,118,136,.28)',.8);
    line(10.9,10.4,123.2,128.2,31.6,'rgba(92,110,124,.4)',.8);
    line(21.2,20.6,102.6,107.8,21.5,'rgba(255,255,255,.95)',1.1);
    line(22.4,21.8,100.2,105.4,20.5,'rgba(70,82,92,.35)',.9);
    // 테두리 위 반짝 하이라이트(왼쪽 위·오른쪽 옆)
    g.save();g.lineCap='round';
    const hi=(path,w,a)=>{g.strokeStyle='rgba(255,255,255,'+a+')';g.lineWidth=w;g.stroke(path);};
    let p=new Path2D();p.moveTo(4.2,120);p.lineTo(4.2,44);p.arcTo(4.2,4.2,44,4.2,37);p.lineTo(150,4.2);hi(p,2.4,.85);
    p=new Path2D();p.moveTo(W-4.4,230);p.lineTo(W-4.4,330);hi(p,2,.7);
    p=new Path2D();p.moveTo(W-4.4,350);p.lineTo(W-4.4,372);hi(p,2,.55);
    p=new Path2D();p.moveTo(14.5,70);p.lineTo(14.5,42);p.arcTo(14.5,14,40,14,26);p.lineTo(70,14);hi(p,1.6,.8);
    g.restore();
  }
  function casing(color,finish){
    const c=canvas((W+2*PAD)*RES,(H+2*PAD)*RES),g=c.getContext('2d');
    g.scale(RES,RES);g.translate(PAD,PAD);
    const paint=colors[color],sil=(x,y,w,h,r,fill)=>{const p=new Path2D();rounded(p,x,y,w,h,r);g.fillStyle=fill;g.fill(p);};
    if(finish===1){
      clearCase(g,paint);
    }else{
      const metal=gradient(g,0,0,W,H,[[0,tint(paint,.3)],[.32,tint(paint,-.12)],[.68,tint(paint,.08)],[1,tint(paint,-.33)]]);
      // The little side buttons and layered lip show the silicone wall thickness.
      sil(-2,79,8,19,3,tint(paint,-.14));sil(-2,115,8,42,3,metal);sil(-2,165,8,37,3,metal);sil(W-4,133,8,55,3,metal);
      ring(g,[1,5,W,H,41],[8,12,W-16,H-16,33],metal);
      ring(g,[0,0,W,H,41],[8,8,W-16,H-16,34],gradient(g,0,0,185,440,[[0,tint(paint,.75)],[.16,tint(paint,.28)],[.41,paint],[.7,tint(paint,.38)],[1,tint(paint,-.09)]]));
      const surface=new Path2D();rounded(surface,7,7,W-14,H-14,34);rounded(surface,16,16,116,122,29);
      g.save();g.clip(surface,'evenodd');
      if(finish===0)g.drawImage(glitter(),0,0,W,H);
      if(finish===2){
        g.fillStyle=gradient(g,0,H*.2,W,H*.78,[[0,'#f7ebdd'],[.18,'#efe7ee'],[.35,'#fffaf0'],[.51,'#dce9e7'],[.72,'#f9f0e9'],[.9,'#e6dce9'],[1,'#f7f4ed']]);g.fillRect(0,0,W,H);
        g.globalAlpha=.095;g.drawImage(glitter(),0,0,W,H);g.globalAlpha=1;
      }
      g.fillStyle=gradient(g,0,0,W,H*.7,[[0,'#fffffa55'],[.21,'#fff0'],[.43,'#ffffff08'],[.47,'#ffffff33'],[.54,'#ffffff04'],[.84,'#b3b8ca1b'],[1,'#fff2']]);g.fillRect(0,0,W,H);
      // A soft inner lip casts into the backing.
      const inside=new Path2D();rounded(inside,7,7,W-14,H-14,34);
      g.strokeStyle='#79653b37';g.lineWidth=4;g.stroke(inside);
      g.restore();
      ring(g,[5.3,5.3,W-10.6,H-10.6,35.5],[8.2,8.2,W-16.4,H-16.4,33],gradient(g,0,0,W,H,[[0,tint(paint,-.14)],[.28,tint(paint,-.03)],[.72,tint(paint,-.23)],[1,tint(paint,.3)]]));
      ring(g,[1.5,1.2,W-3,H-3,39.5],[3,3,W-6,H-6,38.5],gradient(g,0,0,W,H,[[0,'#fff9'],[.36,'#fff5'],[.75,'#fff0'],[1,'#fff5']]));
      // Camera opening genuinely reveals the cloth beneath the photo area.
      ring(g,[11.5,14,124,131,32],[24,28,99,102,23],'#7a614640');
      ring(g,[10.5,11,124,131,32],[23,23.5,99,106,22],gradient(g,10,10,120,138,[[0,'#fff5df'],[.34,'#efe0c9'],[.72,'#d4bea2'],[1,'#ac947a']]));
      ring(g,[11.4,10,122,127,31],[22,21,101,106,22],gradient(g,10,12,131,134,[[0,'#fffbee'],[.37,'#f6ead4'],[.67,'#f3e4cc'],[1,'#d8c2a3']]));
      ring(g,[21.5,20.7,102,107,22],[25.5,25,95,101,19],gradient(g,19,20,120,131,[[0,'#a48c71'],[.4,'#c1ac91'],[.85,'#efdfc8'],[1,'#fff4de']]));
      bevel(g,0,0,W,H,41,8.2,paint);
      bevel(g,10.9,10,123.6,128.5,31.5,12.9,'#f2e3ce');
      for(const [x,y] of [[36,16],[106,16],[128,42],[33,132]]){
        g.strokeStyle='#b9a48580';g.lineWidth=.8;g.beginPath();g.arc(x,y,1.75,0,Math.PI*2);g.stroke();
        g.strokeStyle='#fff9';g.beginPath();g.arc(x,y+.65,1.7,.2,2.85);g.stroke();
      }
    }
    const shadow=canvas(c.width,c.height), s=shadow.getContext('2d');
    s.shadowColor=finish===1?'rgba(81,57,42,.16)':'rgba(81,57,42,.29)';s.shadowBlur=9*RES;s.shadowOffsetX=4*RES;s.shadowOffsetY=7*RES;s.drawImage(c,0,0);
    // Keep the clear film optically transparent instead of painting a second copy over it.
    return shadow;
  }
  const sunkChips=[];
  function seatedChip(type){
    if(sunkChips[type])return sunkChips[type];
    const c=canvas(176,176),ctx=c.getContext('2d');
    ctx.drawImage(chipFor(type),0,0);
    // Let the cream show through the bottom lip of an embedded cabochon.
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle=gradient(ctx,0,137,0,168,[[0,'#0000'],[.63,'#0001'],[.9,'#000a'],[1,'#000']]);
    ctx.fillRect(0,137,176,39);
    return sunkChips[type]=c;
  }
  function sticker(g,s,sx=1,sy=1,seated=false){
    if(!typeOk(s.type))return; // 못 불러온 시트의 스티커는 저장본엔 두고 그리지만 않아요
    const chip=chipFor(s.type),glint=glints[s.type];
    const im=seated?seatedChip(s.type):glint&&Math.floor(s.x*3+s.y*5)%7===0?glint:chip;
    g.save();g.translate(s.x,s.y);g.rotate(s.angle);g.scale(sx,seated?sy*.96:sy);
    const d=sizes[s.type]*1.1*(s.k||1);g.drawImage(im,-d/2,-d/2,d,d);g.restore();
  }
  function tweezers(g,x,y,scale,angle,open=0){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
    // Tapered stainless jaws meet at the lower die-cut edge. Rose grip has fine machined grooves.
    function arm(lower){
      const k=lower?1:-1;g.save();g.scale(1,k);
      const p=new Path2D();p.moveTo(0,open);p.bezierCurveTo(19,1.5+open,55,4.6,84,7.8);p.bezierCurveTo(107,8,154,6,182,4);p.quadraticCurveTo(189,4,188,1);p.lineTo(186,.5);p.bezierCurveTo(152,1,120,2,87,2.5);p.bezierCurveTo(57,1.8,19,open,0,open);p.closePath();
      g.fillStyle=gradient(g,0,-1,0,9,[[0,lower?'#3c4145':'#555962'],[.22,'#d1d4d1'],[.42,'#f8f9f4'],[.62,'#abaeb0'],[1,'#696a70']]);g.fill(p);g.strokeStyle=lower?'#474043aa':'#58515c99';g.lineWidth=.62;g.stroke(p);
      g.restore();
    }
    arm(true);arm(false);
    const grip=new Path2D();grip.moveTo(82,-6);grip.quadraticCurveTo(135,-10,182,-5);grip.quadraticCurveTo(194,-2,186,4);grip.quadraticCurveTo(132,9,82,5);grip.quadraticCurveTo(77,0,82,-6);grip.closePath();
    g.fillStyle=gradient(g,0,-8,0,9,[[0,'#865f67'],[.12,'#e9b6b1'],[.34,'#ffdfd6'],[.53,'#edbcb9'],[.85,'#d89c9c'],[1,'#997479']]);g.fill(grip);g.strokeStyle='#a27d8088';g.lineWidth=.6;g.stroke(grip);
    g.save();g.clip(grip);for(let i=88;i<122;i+=3){g.strokeStyle='#a37c8055';g.beginPath();g.moveTo(i,-5);g.lineTo(i-2,5);g.stroke();g.strokeStyle='#fff6';g.beginPath();g.moveTo(i+.8,-5);g.lineTo(i-1.2,5);g.stroke();}g.restore();g.restore();
  }
  return {sheetOk,typeOk,W,H,PAD,RES,starts,counts,firstStone,firstDecoden,isStone,extraSheets,sizes,colors,tiles,drawTile,ready,canvas,rounded,casing,sticker,tweezers};
})();
