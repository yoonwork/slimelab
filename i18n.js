/* Runtime localisation: the app is authored in Korean; this swaps every Korean string the page shows
   (text, screen-reader labels, toasts, confirm dialogs) for the device language. Pixel-art titles are
   drawn English glyphs and stay as they are. Strings live in i18n-strings.js (window.SLIME_STRINGS). */
(()=>{
 const all=window.SLIME_STRINGS||{};
 const DIR=((document.currentScript&&document.currentScript.src)||'').replace(/[^/]*$/,''); // 11/26: 하위 폴더(dalgona/) 화면에서도 번역 파일을 같은 곳에서 읽어요
 const LOCALES={en:'en-US',ja:'ja-JP','zh-Hans':'zh-CN','zh-Hant':'zh-TW',es:'es-ES',fr:'fr-FR',de:'de-DE',pt:'pt-BR',id:'id-ID',vi:'vi-VN',fil:'fil-PH',th:'th-TH',ru:'ru-RU',tr:'tr-TR',it:'it-IT',ms:'ms-MY',hi:'hi-IN',pl:'pl-PL',nl:'nl-NL',uk:'uk-UA',sv:'sv-SE',cs:'cs-CZ',ro:'ro-RO',el:'el-GR',hu:'hu-HU',bn:'bn-BD',ar:'ar-SA',he:'he-IL',da:'da-DK',fi:'fi-FI',nb:'nb-NO',fa:'fa-IR',ur:'ur-PK',ta:'ta-IN',te:'te-IN',mr:'mr-IN',sk:'sk-SK',hr:'hr-HR',ca:'ca-ES'};
 // 뒤에 더한 언어는 파일이 따로라 필요할 때만 읽어요(기본 번역표 크기를 안 키우려고)
 const LAZY={fil:1,th:1,ru:1,tr:1,it:1,ms:1,hi:1,pl:1,nl:1,uk:1,sv:1,cs:1,ro:1,el:1,hu:1,bn:1,ar:1,he:1,da:1,fi:1,nb:1,fa:1,ur:1,ta:1,te:1,mr:1,sk:1,hr:1,ca:1},ALIAS={tl:'fil',no:'nb',nn:'nb',iw:'he',in:'id'};
 // 12/16 아이폰은 이 29개 언어를 앱에 안 넣고 '언어 팩'(lang-<언어>)으로 받아요. 받기 전·오프라인이면 영어로 보여요
 // window.__slimePacks 는 아이폰 앱만 있어요(받아 둔 팩 이름). 안드로이드·웹은 파일이 앱 안에 그대로 있어요
 // 첫 실행 홈은 영어로 시작하고 다음 실행부터 받은 언어로 보여요(12/16: 받자마자 홈을 다시 열면 알림·추적 허용 창이 겹치고 출석 창이 사라져서 안 해요)
 function askPack(l){
  const go=()=>{let SP=null;for(let w=window,i=0;i<6&&w;i++){try{SP=w.Capacitor&&w.Capacitor.Plugins&&w.Capacitor.Plugins.SlimePack||SP}catch(e){}if(w===w.parent)break;w=w.parent}
   if(SP&&SP.download)try{Promise.resolve(SP.download({pack:'lang-'+l})).catch(()=>{})}catch(e){}};
  setTimeout(go,1500);
 }
 function loadLazy(l){
  const extra=all[l]; // 나중에 더한 몇 줄만 먼저 들어와 있어도 본 번역 파일은 꼭 읽어요(11/25: 29개 언어가 한국어로 나오던 것)
  if(extra&&Object.keys(extra).length>600)return true;
  const P=window.__slimePacks;if(Array.isArray(P)&&P.indexOf('lang-'+l)<0){askPack(l);return false}
  try{const x=new XMLHttpRequest();x.open('GET',DIR+'i18n-'+l+'.js',false);x.send();
   if((x.status===0||x.status===200)&&x.responseText){const before=window.SLIME_STRINGS[l];(new Function(x.responseText))();if(window.SLIME_STRINGS[l]===before)return false;if(extra)window.SLIME_STRINGS[l]=Object.assign({},window.SLIME_STRINGS[l],extra);return !!window.SLIME_STRINGS[l]}}catch(e){}
  return false; // 본 번역 파일을 못 읽으면 영어(몇 줄만 있는 번역표로 한국어가 섞여 나오지 않게)
 }
 function pick(){
  let forced=null;try{forced=new URLSearchParams(location.search).get('lang')||localStorage.getItem('slime-lang')}catch(e){}
  const prefs=forced?[forced]:(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en']);
  for(const raw of prefs){
   const l=String(raw).toLowerCase();
   const b0=l.split('-')[0]; // 12/16 'kok'(콘칸어)를 한국어로 보지 않게 앞 조각이 꼭 ko·zh 일 때만
   if(b0==='ko')return null;
   if(b0==='zh')return /-hans/.test(l)?'zh-Hans':/hant|tw|hk|mo/.test(l)?'zh-Hant':'zh-Hans';
   let base=l.split('-')[0];base=ALIAS[base]||base;if(LAZY[base])return loadLazy(base)?base:'en';else if(all[base])return base;
  }
  return 'en';
 }
 const lang=pick(),dict=lang&&window.SLIME_STRINGS[lang];
 document.documentElement.lang=lang||'ko';
 if(lang==='ar'||lang==='he'||lang==='fa'||lang==='ur')document.documentElement.dir='rtl';
 window.I18N=Object.freeze({lang:lang||'ko',locale:lang?LOCALES[lang]:'ko-KR',t:s=>tr(s)});
 if(!dict)return;
 // 12/21 전체 검사에서 한글로 남던 낱말(모든 화면에서 쓰게 여기에)
 {const K=["모두 지우기","폰에 저장","비즈만","클레이","물","보물상자","풍선","밀기 취소"],W={"en":["Clear all","Save to phone","Beads only","Clay","Water","Treasure chest","Balloons","Undo push"],"ja":["すべて消す","スマホに保存","ビーズだけ","ねんど","水","宝箱","風船","戻す"],"zh-Hans":["全部清除","保存到手机","只有珠子","黏土","水","宝箱","气球","撤销"],"zh-Hant":["全部清除","儲存到手機","只有珠子","黏土","水","寶箱","氣球","復原"],"es":["Borrar todo","Guardar en el móvil","Solo cuentas","Arcilla","Agua","Cofre del tesoro","Globos","Deshacer"],"fr":["Tout effacer","Enregistrer","Perles seules","Argile","Eau","Coffre au trésor","Ballons","Annuler"],"de":["Alles löschen","Auf dem Handy speichern","Nur Perlen","Knete","Wasser","Schatztruhe","Ballons","Rückgängig"],"pt":["Limpar tudo","Salvar no celular","Só miçangas","Argila","Água","Baú do tesouro","Balões","Desfazer"],"id":["Hapus semua","Simpan ke ponsel","Manik saja","Clay","Air","Peti harta","Balon","Urungkan"],"vi":["Xóa tất cả","Lưu vào điện thoại","Chỉ hạt","Đất sét","Nước","Rương kho báu","Bóng bay","Hoàn tác"],"fil":["Burahin lahat","I-save sa phone","Beads lang","Clay","Tubig","Baul ng kayamanan","Mga lobo","I-undo"],"th":["ล้างทั้งหมด","บันทึกลงมือถือ","ลูกปัดล้วน","ดินปั้น","น้ำ","หีบสมบัติ","ลูกโป่ง","เลิกทำ"],"ru":["Очистить всё","Сохранить","Только бусины","Глина","Вода","Сундук с сокровищами","Шарики","Отменить"],"tr":["Tümünü sil","Telefona kaydet","Yalnızca boncuk","Kil","Su","Hazine sandığı","Balonlar","Geri al"],"it":["Cancella tutto","Salva sul telefono","Solo perline","Argilla","Acqua","Scrigno del tesoro","Palloncini","Annulla"],"ms":["Padam semua","Simpan ke telefon","Manik sahaja","Tanah liat","Air","Peti harta","Belon","Buat asal"],"hi":["सब मिटाएँ","फ़ोन में सेव करें","सिर्फ़ मोती","क्ले","पानी","ख़ज़ाने का संदूक","गुब्बारे","वापस लें"],"pl":["Wyczyść wszystko","Zapisz w telefonie","Same koraliki","Glina","Woda","Skrzynia skarbów","Balony","Cofnij"],"nl":["Alles wissen","Opslaan op telefoon","Alleen kralen","Klei","Water","Schatkist","Ballonnen","Ongedaan maken"],"uk":["Очистити все","Зберегти","Лише намистини","Глина","Вода","Скриня скарбів","Кульки","Скасувати"],"sv":["Rensa allt","Spara i mobilen","Bara pärlor","Lera","Vatten","Skattkista","Ballonger","Ångra"],"cs":["Smazat vše","Uložit do telefonu","Jen korálky","Hlína","Voda","Truhla s pokladem","Balónky","Zpět"],"ro":["Șterge tot","Salvează pe telefon","Doar mărgele","Lut","Apă","Cufăr cu comori","Baloane","Anulează"],"el":["Διαγραφή όλων","Αποθήκευση","Μόνο χάντρες","Πηλός","Νερό","Σεντούκι θησαυρού","Μπαλόνια","Αναίρεση"],"hu":["Összes törlése","Mentés a telefonra","Csak gyöngyök","Agyag","Víz","Kincsesláda","Lufik","Visszavonás"],"bn":["সব মুছুন","ফোনে সেভ করুন","শুধু পুঁতি","ক্লে","পানি","গুপ্তধনের সিন্দুক","বেলুন","ফিরিয়ে নিন"],"ar":["مسح الكل","حفظ في الهاتف","خرز فقط","طين","ماء","صندوق الكنز","بالونات","تراجع"],"he":["מחק הכול","שמירה בטלפון","רק חרוזים","חימר","מים","תיבת אוצר","בלונים","ביטול"],"da":["Ryd alt","Gem på telefonen","Kun perler","Ler","Vand","Skattekiste","Balloner","Fortryd"],"fi":["Tyhjennä kaikki","Tallenna puhelimeen","Vain helmiä","Savi","Vesi","Aarrearkku","Ilmapallot","Kumoa"],"nb":["Fjern alt","Lagre på telefonen","Bare perler","Leire","Vann","Skattekiste","Ballonger","Angre"],"fa":["پاک کردن همه","ذخیره در گوشی","فقط مهره","خمیر","آب","صندوق گنج","بادکنک‌ها","واگرد"],"ur":["سب مٹائیں","فون میں محفوظ کریں","صرف موتی","مٹی","پانی","خزانے کا صندوق","غبارے","واپس لیں"],"ta":["அனைத்தையும் அழி","ஃபோனில் சேமி","மணிகள் மட்டும்","களிமண்","தண்ணீர்","புதையல் பெட்டி","பலூன்கள்","செயல்தவிர்"],"te":["అన్నీ తొలగించు","ఫోన్‌లో సేవ్ చేయి","పూసలు మాత్రమే","క్లే","నీరు","నిధి పెట్టె","బెలూన్లు","రద్దు చేయి"],"mr":["सर्व पुसा","फोनमध्ये सेव्ह करा","फक्त मणी","क्ले","पाणी","खजिन्याची पेटी","फुगे","पूर्ववत करा"],"sk":["Vymazať všetko","Uložiť do telefónu","Len korálky","Hlina","Voda","Truhlica s pokladom","Balóny","Späť"],"hr":["Izbriši sve","Spremi na telefon","Samo perle","Glina","Voda","Škrinja s blagom","Baloni","Poništi"],"ca":["Esborra-ho tot","Desa al mòbil","Només boletes","Argila","Aigua","Cofre del tresor","Globus","Desfés"]}[lang];if(W)K.forEach((k,i)=>{if(!dict[k])dict[k]=W[i]})}

 const HANGUL=/[가-힣]/;
 const fill=(tpl,vals)=>tpl.replace(/\{(\w+)\}/g,(m,k)=>k in vals?vals[k]:m);
 const T=(key,vals)=>fill(dict[key]||key,vals||{});
 const word=s=>dict[s]||s;
 // 1개일 때 복수 꼴이 다른 언어(1 pcs → 1 pc)는 번역표의 '...:one' 항목을 써요
 const sing=(key,n)=>n==='1'&&dict[key+':one']?key+':one':key;
 // 보관함 이름의 앞말: 클리어·밀키뿐 아니라 모든 질감·재질(예전엔 '버터 슬라임 · 캔디 · 빨강+파랑'이 한글로 남았어요)
 const FINISH_RE=tail=>new RegExp('^(클리어|밀키|젤리|버터|클라우드|크런치|글리터|아이싱|글로우|메탈릭) (슬라임|퍼티)'+tail+'$');
 // Dynamic strings the app builds by concatenation, matched after exact lookups fail.
 const patterns=[
  [/^(.+?) · (\d[\d,]*)$/,m=>dict[m[1]]?word(m[1])+' · '+m[2]:null],
  [/^(\d[\d,]*) \/ 5,000개$/,m=>T('{n} / 5,000개',{n:m[1]})],
  [/^(\d[\d,]*) \/ ([12]\d\d)개$/,m=>T('{n} / 100개',{n:m[1]}).replace('100',m[2])],
  [/^(\d[\d,]*)개$/,m=>T(sing('{n}개',m[1]),{n:m[1]})],
  [/^(\d[\d,]*)개만 넣었어요$/,m=>T('{n}개만 넣었어요',{n:m[1]})],
  [/^파츠 크기 (\d+)단계 (.+)$/,m=>T('파츠 크기 {n}단계 {label}',{n:m[1],label:word(m[2])})],
  [/^(\d+)단계 · (.+)$/,m=>T('{n}단계 · {label}',{n:m[1],label:word(m[2])})],
  [/^(.+?)(?:으로|로) 바꾸기$/,m=>T('{name}로 바꾸기',{name:word(m[1])})],
  [/^(.+) 추가했어요$/,m=>T('{name} 추가했어요',{name:word(m[1])})],
  [/^(.+) 쏟았어요$/,m=>T('{name} 쏟았어요',{name:word(m[1])})],
  [/^방금 넣은 (\d[\d,]*)개를 뺐어요$/,m=>T(sing('방금 넣은 {n}개를 뺐어요',m[1]),{n:m[1]})],
  [/^(.+) 열었어요$/,m=>T('{name} 열었어요',{name:word(m[1])})],
  [/^(.+) 선택$/,m=>T('{name} 선택',{name:word(m[1])})],
  [FINISH_RE(' · (?:(\\d+)색|무색)'),m=>T('{finish} {material} · {colors}',{finish:word(m[1]),material:word(m[2]),colors:m[3]?T(sing('{n}색',m[3]),{n:m[3]}):word('무색')})],
  [/^(\d[\d,]*)개 파츠 · (.+)$/,m=>T(sing('{n}개 파츠 · {date}',m[1]),{n:m[1],date:m[2]})],
  [/^(.+) \/ 월$/,m=>T('{price} / 월',{price:m[1]})], // 프리미엄 한 달 가격
  [FINISH_RE(' · (.+) · (.+)'),m=>T('{finish} {material} · {pack} · {colors}',{finish:word(m[1]),material:word(m[2]),pack:word(m[3]),colors:m[4]==='무색'?word('무색'):m[4].split('+').map(word).join('+')})], // 보관함 이름
  [/^.+ · .+$/,m=>{const parts=m[0].split(' · ').map(x=>x.split(' + '));return parts.every(a=>a.every(x=>dict[x]))?parts.map(a=>a.map(word).join(' + ')).join(' · '):null}], // 낱말마다 번역이 있을 때만(색 요약·배지)
 ];
 function tr(s){
  if(!dict||typeof s!=='string'||!HANGUL.test(s))return s;
  const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0],core=s.trim();
  if(dict[core])return lead+dict[core]+trail;
  for(const [re,fn] of patterns){const m=core.match(re);if(m){const out=fn(m);if(out)return lead+out+trail}}
  return s;
 }

 const ATTRS=['aria-label','title','alt','placeholder'];
 function fixText(n){const p=n.parentNode;if(p&&p.closest&&p.closest('.notranslate'))return;const v=n.nodeValue;if(v&&HANGUL.test(v)){const t=tr(v);if(t!==v)n.nodeValue=t}}
 function fixAttrs(el){for(const a of ATTRS){const v=el.getAttribute&&el.getAttribute(a);if(v&&HANGUL.test(v)){const t=tr(v);if(t!==v)el.setAttribute(a,t)}}}
 function sweep(root){
  if(root.nodeType===3){fixText(root);return}
  if(root.nodeType!==1)return;
  if(root.tagName==='SCRIPT'||root.tagName==='STYLE')return;
  fixAttrs(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){if(n.nodeType===3){const p=n.parentNode;if(p&&p.tagName!=='SCRIPT'&&p.tagName!=='STYLE')fixText(n)}else fixAttrs(n)}
 }
 new MutationObserver(list=>{for(const r of list){
  if(r.type==='characterData')fixText(r.target);
  else if(r.type==='attributes')fixAttrs(r.target);
  else r.addedNodes.forEach(sweep);
 }}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
 if(document.body)sweep(document.body);
 document.addEventListener('DOMContentLoaded',()=>sweep(document.body));
 const confirm0=window.confirm.bind(window);window.confirm=m=>confirm0(tr(m));
 const alert0=window.alert.bind(window);window.alert=m=>alert0(tr(m));
})();
