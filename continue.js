/* 11/22 사용자 '이어하기 = 광고 또는 젤리, 처음부터는 무료' — 시안 A(아까워요 창).
   게임 끝 화면 전에 SlimeContinue.ask({score, best, n}) → 'ad' | 'jelly' | false
   n = 이 판에서 이미 이어한 횟수. 광고는 횟수 제한 없음(11/26), 젤리로 이어하기는 12/1부터 꺼져 있음(jellyOK=false, 켜면 첫 번째 3개·그 뒤 6개). 광고 없애기(프리미엄)를 산 사람은 광고 없이 횟수·하루 한도 없이 이어해요(12/09 사용자 '광고 없이 이어하기 무제한', 예전엔 게임마다 하루 10번).
   이어한 판은 게임 쪽에서 랭킹·최고 기록에 넣지 않아요. 젤리가 모자라도 상점을 열지 않아요. */
(function () {
  if (window.SlimeContinue) return;
  const P = (() => { try { return window.parent !== window ? window.parent : window; } catch (e) { return window; } })();
  // 11/25 이어하기 창 글 4줄: 공용 사전에 en·ja만 있어서 나머지 37개 언어는 여기서 넣어요. 게임 화면은 i18n-138·139를 안 읽어요.
  const KEYS = ['아까워요!', '젤리 {n}개로 이어하기', '그만하기', '이어한 판은 기록에 안 남아요'], ROWS = {
    'zh-Hans': ["太可惜了！","用{n}个果冻继续","不玩了","继续后的成绩不计入记录"],
    'zh-Hant': ["太可惜了！","用{n}個果凍繼續","不玩了","繼續後的成績不會列入紀錄"],
    'es': ["¡Casi!","Continuar con {n} gelatinas","No, gracias","Las partidas continuadas no cuentan para el récord"],
    'fr': ["Presque !","Continuer avec {n} gelées","Non merci","Les parties continuées ne comptent pas pour le record"],
    'de': ["So knapp!","Mit {n} Gelees weiter","Nein, danke","Fortgesetzte Runden zählen nicht für den Rekord"],
    'pt': ["Quase!","Continuar com {n} gelatinas","Não, obrigado","Partidas continuadas não contam para o recorde"],
    'id': ["Sayang sekali!","Lanjut dengan {n} jeli","Tidak, makasih","Permainan lanjutan tidak masuk rekor"],
    'vi': ["Suýt nữa!","Tiếp tục bằng {n} viên thạch","Thôi","Lượt chơi tiếp không tính kỷ lục"],
    'fil': ["Sayang!","Ituloy gamit ang {n} jelly","Huwag na","Hindi kasama sa record ang itinuloy na laro"],
    'th': ["เสียดายจัง!","เล่นต่อด้วยเยลลี่ {n} ชิ้น","ไม่เล่นต่อ","รอบที่เล่นต่อจะไม่บันทึกเป็นสถิติ"],
    'ru': ["Почти получилось!","Продолжить (желе: {n})","Нет, спасибо","Продолженная игра не идёт в рекорды"],
    'tr': ["Az kalsın!","{n} jöle ile devam et","Hayır, sağ ol","Devam edilen oyunlar rekora sayılmaz"],
    'it': ["Ci eri quasi!","Continua con {n} gelatine","No, grazie","Le partite continuate non valgono per il record"],
    'ms': ["Hampir sahaja!","Sambung dengan {n} jeli","Tidak, terima kasih","Pusingan sambungan tidak dikira dalam rekod"],
    'hi': ["बस ज़रा-सा रह गया!","{n} जेली से जारी रखें","नहीं, रहने दो","जारी रखा गया खेल रिकॉर्ड में नहीं गिना जाता"],
    'pl': ["Było blisko!","Kontynuuj (żelki: {n})","Nie, dziękuję","Kontynuowane gry nie liczą się do rekordu"],
    'nl': ["Bijna!","Doorgaan met {n} geleitjes","Nee, bedankt","Voortgezette rondes tellen niet mee voor het record"],
    'uk': ["Майже вийшло!","Продовжити (желе: {n})","Ні, дякую","Продовжена гра не йде до рекордів"],
    'sv': ["Så nära!","Fortsätt med {n} gelébitar","Nej tack","Fortsatta omgångar räknas inte som rekord"],
    'cs': ["Bylo to těsné!","Pokračovat (želé: {n})","Ne, díky","Pokračované hry se nepočítají do rekordu"],
    'ro': ["Cât pe ce!","Continuă cu {n} jeleuri","Nu, mulțumesc","Jocurile continuate nu intră la recorduri"],
    'el': ["Παραλίγο!","Συνέχεια με {n} ζελεδάκια","Όχι, ευχαριστώ","Οι γύροι με συνέχεια δεν μετράνε στο ρεκόρ"],
    'hu': ["Majdnem!","Folytatás {n} zselével","Nem, köszi","A folytatott játék nem számít a rekordba"],
    'bn': ["একটুর জন্য!","{n}টি জেলি দিয়ে চালিয়ে যাও","থাক","চালিয়ে যাওয়া খেলা রেকর্ডে ধরা হয় না"],
    'ar': ["كدت تنجح!","تابع (قطع الجيلي: {n})","لا، شكرًا","الجولات المستكملة لا تُحسب في الأرقام القياسية"],
    'he': ["כמעט!","להמשיך עם {n} סוכריות ג׳לי","לא, תודה","סיבוב שהומשך לא נספר לשיא"],
    'da': ["Så tæt på!","Fortsæt med {n} geléstykker","Nej tak","Fortsatte runder tæller ikke som rekord"],
    'fi': ["Niin lähellä!","Jatka {n} hyytelöllä","Ei kiitos","Jatkettua peliä ei lasketa ennätykseen"],
    'nb': ["Så nære!","Fortsett med {n} gelébiter","Nei takk","Fortsatte runder teller ikke som rekord"],
    'fa': ["حیف شد!","ادامه با {n} ژله","نه، ممنون","بازی‌های ادامه‌داده‌شده در رکورد ثبت نمی‌شوند"],
    'ur': ["بس تھوڑا سا رہ گیا!","{n} جیلیوں سے جاری رکھو","نہیں، شکریہ","جاری رکھا گیا کھیل ریکارڈ میں شمار نہیں ہوتا"],
    'ta': ["சிறிதில் தவறியது!","{n} ஜெல்லிகளால் தொடர்","வேண்டாம்","தொடர்ந்த ஆட்டம் சாதனையில் சேராது"],
    'te': ["కొద్దిలో పోయింది!","{n} జెల్లీలతో కొనసాగించు","వద్దు","కొనసాగించిన ఆట రికార్డులో చేరదు"],
    'mr': ["थोडक्यात हुकलं!","{n} जेलींनी सुरू ठेवा","नको","सुरू ठेवलेला खेळ विक्रमात धरला जात नाही"],
    'sk': ["Tesne!","Pokračovať (želé: {n})","Nie, ďakujem","Pokračované hry sa nepočítajú do rekordu"],
    'hr': ["Za dlaku!","Nastavi (želei: {n})","Ne, hvala","Nastavljene igre ne ulaze u rekord"],
    'ca': ["Gairebé!","Continuar amb {n} gelatines","No, gràcies","Les partides continuades no compten per al rècord"]
  };
  try { for (const l in window.SLIME_STRINGS || {}) if (ROWS[l]) KEYS.forEach((k, i) => { if (!SLIME_STRINGS[l][k]) SLIME_STRINGS[l][k] = ROWS[l][i]; }); } catch (e) {}
  const T = s => { try { const t = window.I18N && I18N.t ? I18N.t(s) : s; return /[가-힣]/.test(t) && window.I18N && I18N.lang !== 'ko' ? (window.SLIME_STRINGS.en || {})[s] || t : t; } catch (e) { return s; } }; /* 번역이 없으면 한국어 대신 영어 */
  const SECS = 5; /* 12/09 산 사람 하루 10번 세던 것(PREM_DAY·premLeft·premUse, 'slime-continue-prem' 기록)은 이어하기 무제한이라 없앴어요 */
  const isPrem = () => { try { return !!(P.SlimePremium && P.SlimePremium.active); } catch (e) { return false; } };
  const jelly = () => { try { return P.SlimeJelly ? P.SlimeJelly.count : (P.slimeAdPass ? P.slimeAdPass.count : 0); } catch (e) { return 0; } };
  const canSpend = () => { try { return !!(P.SlimeJelly && P.SlimeJelly.spend); } catch (e) { return false; } };
  const adFn = () => { try { return P.slimeRewardAdOnly || P.slimeRewardAd || null; } catch (e) { return null; } };
  const fmt = n => { try { return Number(n).toLocaleString(); } catch (e) { return String(n); } };
  let css = false;
  function style() {
    if (css) return; css = true;
    const s = document.createElement('style');
    s.textContent = `@font-face{font-family:'Galmuri11';font-weight:700;src:url('fonts/Galmuri11-Bold.woff2') format('woff2')}
.sc-dim{position:fixed;inset:0;z-index:2147483000;background:rgba(74,20,52,.45);display:flex;align-items:center;justify-content:center;font-family:'Galmuri11',monospace;color:#7a1f55;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.sc-win{width:min(330px,calc(100vw - 32px));background:#fff7fb;border:3px solid #7a1f55;box-shadow:6px 7px 0 rgba(122,31,85,.35);box-sizing:border-box;animation:scpop .22s ease-out}
@keyframes scpop{from{transform:scale(.86);opacity:0}to{transform:none;opacity:1}}
.sc-bar{height:26px;background:linear-gradient(90deg,#e47c9f,#f8c4d8);color:#fff;font-size:12px;line-height:26px;padding-left:10px;text-shadow:1px 1px 0 #b85a7c;position:relative;text-align:left}
.sc-bar i{position:absolute;right:6px;top:5px;width:14px;height:14px;background:#fff;border:2px solid #7a1f55;box-sizing:border-box}
.sc-in{padding:16px 18px 18px;text-align:center}
.sc-in h2{margin:2px 0 6px;font-size:22px}
.sc-sub{font-size:12px;opacity:.75}
.sc-big{font-size:40px;margin:4px 0}
.sc-ring{width:54px;height:54px;margin:0 auto 8px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.sc-ring span{width:40px;height:40px;border-radius:50%;background:#fff7fb;display:flex;align-items:center;justify-content:center;font-size:20px}
.sc-col{display:flex;flex-direction:column;gap:8px}
.sc-k{display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1;gap:6px;box-sizing:border-box;width:100%;background:#f7eef2 content-box;font:700 15px 'Galmuri11',monospace;color:#7a1f55;padding:0 6px;height:52px;margin:0;border-style:solid;border-width:6px 10px 16px 10px;border-image:url(img/mk/kc-white.png) 40 60 85 60 fill / 6px 10px 16px 10px stretch;image-rendering:pixelated;cursor:pointer}
.sc-k.p{background:#ff9fd0 content-box;border-image:url(img/mk/kc-pink.png) 40 60 95 60 fill / 6px 10px 16px 10px stretch;color:#fff;text-shadow:0 1px 0 #b0306f}
.sc-k:active{transform:translateY(2px)}
.sc-k[disabled]{opacity:.45;cursor:default;transform:none}
.sc-k img{width:20px;height:20px;image-rendering:pixelated}
.sc-cnt{font-size:11px;opacity:.75;margin-left:2px}
.sc-free{background:none;border:0;font:700 13px 'Galmuri11',monospace;color:#7a1f55;text-decoration:underline;margin-top:12px;opacity:.8;padding:6px 10px;cursor:pointer}`;
    document.head.appendChild(s);
  }
  let open = null;
  function ask(o) {
    o = o || {}; const n = +o.n || 0;
    if (open) return open;
    /* 11/26 사용자: 광고로 계속 이어하기(횟수·하루 한도 없음), 프리미엄은 광고 없이 — 12/09 산 사람도 한도 없이(광고 함수가 산 사람에겐 광고 없이 바로 'open') */ const prem = isPrem();
    const cost = n === 0 ? 3 : 6, ad = adFn(), adLeft = ad ? 1 : 0, haveJ = jelly();
    const jellyOK = false; /* 12/1 사용자: 젤리로 이어하기 없앰, 광고 보고만 */
    if (adLeft <= 0 && !jellyOK) return Promise.resolve(false); /* 누를 게 없으면 창을 안 띄워요 */
    style();
    open = new Promise(done => {
      const score = +o.score || 0;
      const d = document.createElement('div'); d.className = 'sc-dim'; d.setAttribute('role', 'dialog');
      d.innerHTML = `<div class="sc-win"><div class="sc-bar">SLIME LAB<i></i></div><div class="sc-in">
<h2></h2><div class="sc-sub"></div><div class="sc-big"></div>
<div class="sc-ring"><span></span></div><div class="sc-col">
${adLeft > 0 ? '<button class="sc-k p" data-a="ad"><img src="img/emo/' + (prem ? 'crown' : 'tv') + '.png" alt=""><b></b><span class="sc-cnt"></span></button>' : ''}
${jellyOK ? '<button class="sc-k' + (adLeft > 0 ? '' : ' p') + '" data-a="jelly"><img src="img/research/jelly.webp" alt="" style="object-fit:contain"><b></b><span class="sc-cnt"></span></button>' : ''}</div>
<button class="sc-free" data-a="no"></button></div></div>`;
      const q = s => d.querySelector(s);
      q('h2').textContent = T('아까워요!'); q('.sc-sub').textContent = T('점수'); q('.sc-big').textContent = fmt(score);
      const adB = q('[data-a=ad]'), jB = q('[data-a=jelly]');
      const adLabel = () => { if (!adB) return; adB.querySelector('b').textContent = T(prem ? '이어하기' : '광고 보고 이어하기'); adB.querySelector('.sc-cnt').textContent = ''; }; /* 12/09 산 사람은 남은 횟수(10/10) 없이 */
      adLabel();
      if (jB) { jB.querySelector('b').textContent = T('젤리 {n}개로 이어하기').replace('{n}', cost); jB.querySelector('.sc-cnt').textContent = '(' + fmt(haveJ) + ')'; if (!jellyOK) jB.disabled = true; }
      q('[data-a=no]').textContent = T('그만하기');
      document.body.appendChild(d);
      /* 12/10 손님: 막 두드리던 손가락이 창이 뜨자마자 버튼을 누르지 않게, 뜬 뒤 0.7초 안에 시작한 터치는 무시해요 */
      const born = performance.now(); let downAt = 0;
      d.addEventListener('pointerdown', () => { downAt = performance.now(); }, true);
      const early = () => downAt ? downAt - born < 700 && performance.now() - downAt < 1500 : performance.now() - born < 700; /* 검토: 키보드·VoiceOver처럼 pointerdown 없는 click은 막히지 않게 */
      /* 5초 동그라미: 화면이 가려지거나 광고 중이면 멈춰요 */
      const ring = q('.sc-ring'), num = q('.sc-ring span');
      let left = SECS * 1000, last = performance.now(), busy = false, raf = 0, fin = false;
      let percent = -1, seconds = -1, visible = !document.hidden;
      const paint = () => {
        const pct = Math.round(Math.max(0, left) / (SECS * 10));
        const sec = Math.max(1, Math.ceil(left / 1000));
        if (pct !== percent) { percent = pct; ring.style.background = `conic-gradient(#ff6fae 0 ${pct}%,#f5d3e3 ${pct}% 100%)`; }
        if (sec !== seconds) { seconds = sec; num.textContent = sec; }
      };
      const step = now => {
        if (fin) return;
        if (visible && !busy) { left -= Math.max(0, now - last); paint(); }
        last = Math.max(now, last);
        if (left <= 0) end(false);
      };
      const visibility = () => { step(performance.now()); visible = !document.hidden; };
      const tick = now => { step(now); if (!fin) raf = requestAnimationFrame(tick); };
      const end = r => { if (fin) return; fin = true; cancelAnimationFrame(raf); clearInterval(iv); document.removeEventListener('visibilitychange', visibility); d.remove(); open = null; done(r); };
      document.addEventListener('visibilitychange', visibility);
      const iv = setInterval(() => step(performance.now()), 250);
      paint(); raf = requestAnimationFrame(tick);
      if (adB) adB.onclick = async () => {
        if (busy || early()) return; step(performance.now()); if (fin) return; busy = true; adB.disabled = true; if (jB) jB.disabled = true; let r = 'open';
        try { r = await ad(); } catch (e) { r = 'open'; }
        busy = false; last = performance.now(); adB.disabled = false; if (jB) jB.disabled = !jellyOK;
        if (r === 'open') { end('ad'); return; }
        if (r === 'skip') { adB.querySelector('b').textContent = T('광고를 끝까지 보면 이어할 수 있어요'); adB.querySelector('.sc-cnt').textContent = ''; left = Math.max(left, 3000); setTimeout(adLabel, 2200); }
        else if (r === 'none' || r === 'busy') { adB.querySelector('b').textContent = T('잠시 후 다시 해 주세요'); adB.querySelector('.sc-cnt').textContent = ''; left = Math.max(left, 3000); setTimeout(adLabel, 2200); } /* 11/26 검토: 광고를 못 받으면 알려줘요 */
      };
      if (jB) jB.onclick = async () => { if (busy || jB.disabled) return; busy = true; let ok = false; try { ok = await P.SlimeJelly.spend(cost); } catch (e) {} busy = false; if (ok) end('jelly'); else jB.disabled = true; };
      q('[data-a=no]').onclick = () => { if (!busy && !early()) end(false); };
    });
    return open;
  }
  /* 게임 한 판 상태: const CR = SlimeContinue.round();
     끝 화면 함수 맨 앞에서 if (CR.gate({score, best}, 되살리기, 끝화면함수)) return;  · 새 판에서 CR.reset()
     CR.n > 0 이면 이어한 판 → 랭킹·최고 기록에 넣지 않아요 */
  function round() {
    const r = { n: 0, declined: false, busy: false,
      reset() { r.n = 0; r.declined = false; },
      gate(info, revive, again) {
        if (r.busy) return true;
        if (r.declined || document.hidden) return false;
        r.busy = true;
        ask(Object.assign({}, info, { n: r.n })).then(v => { r.busy = false; if (v) { r.n++; r.declined = false; try { revive(); } catch (e) { console.warn('continue', e); r.declined = true; again(); } } else { r.declined = true; again(); } });
        return true;
      } };
    return r;
  }
  window.SlimeContinue = { ask, round };
})();
