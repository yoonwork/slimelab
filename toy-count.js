/* 장난감 누른 횟수: 왁뿌볼·키캡·말랑이를 몇 번 눌렀는지 세서 '이번 주'와 '전체' 랭킹에 올려요.
   이번 주는 월요일 00:00(UTC)에 0부터 다시 세요 — 게임 센터의 '매주 반복' 리더보드(toy_<grp>_week)도 같은 시각에 새로 시작하게 만들어요.
   게임 센터에는 이미 로그인된 경우에만 올려요(장난감을 나갈 때마다 로그인 창이 뜨지 않게). 아직 못 올린 숫자는 저장해 두었다가 다음에 올려요.
   ToyCount.add(grp)  grp: 'wax' | 'key' | 'char' | 'pop' | 'cut' | 'slime'
   ToyCount.get(grp)  → { total, week }
   ToyCount.flush()   → 게임 센터로 올리기(바뀐 것만)
   리더보드 id: toy_<grp>_week(매주 반복), toy_<grp>_total */
(function () {
  const K = 'slime-toy-count', GRPS = { wax: '왁뿌볼', key: '키캡', char: '말랑이', pop: '뽁뽁이', cut: '썰기', slime: '슬라임', egg: '계란', bread: '붕어빵 물고기', snow: '눈덩이 굴리기', gam: '곶감 먹기', bmerge: '붕어빵 합치기', smerge: '슬라임 합치기', fish: '젤리 물고기', merge: '젤리 합치기', stack: '젤리 쌓기', water: '물풍선 쌓기' }, TOTAL_ONLY = { pop: 1, cut: 1, slime: 1 }, NO_GC = { egg: 1, bread: 1, snow: 1, gam: 1, bmerge: 1, smerge: 1, fish: 1, merge: 1, stack: 1, water: 1 }; /* 12/23 이번 주 대회용: 계란 두드린 횟수, 물고기·합치기와 쌓기 두 게임의 이번 주 최고 점수(게임 센터에는 안 올려요) */ // 새 그룹은 누적 랭킹만 있어요(이번 주 리더보드 없음)
  const monday = () => { const d = new Date(), day = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10); };
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { st = {}; }
  let saveT = 0;
  const saveNow = () => { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} };
  const save = () => { if (!saveT) saveT = setTimeout(saveNow, 1500); }; // 누를 때마다 쓰지 않고 1.5초에 한 번 묶어서 저장해요
  const row = g => { const r = st[g] || (st[g] = { total: 0, week: 0, wk: monday(), sentT: 0, sentW: 0 }); if (r.wk !== monday()) { if (r.week > 0) { r.pwk = r.wk; r.pn = r.week; } /* 12/23 지난주 숫자는 대회 결과 창이 써요 */ r.wk = monday(); r.week = 0; r.sentW = 0; } return r; };
  window.ToyCount = {
    GRPS,
    add(g, n = 1) { if (!GRPS[g]) return; const r = row(g); r.total += n; r.week += n; save(); },
    get(g) { const r = row(g); return { total: r.total, week: r.week }; },
    best(g, n) { if (!GRPS[g] || !(n > 0)) return; const r = row(g); if (n > r.week) { r.week = n; r.total = Math.max(r.total, n); saveNow(); } }, // 한 판 최고 점수로 겨루는 대회
    prev(g) { const r = row(g); return r.pwk ? { wk: r.pwk, n: r.pn } : null; }, // 가장 최근에 끝난 주의 횟수
    restoreTotal(g, n) { if (!GRPS[g] || !(n > 0)) return; const r = row(g); if (n > r.total) { r.total = n; r.sentT = Math.max(r.sentT || 0, n); saveNow(); } }, // 다시 깐 뒤 서버 기록으로 채우기(11/15)
    flush() { return (flushing = flushing.then(() => doFlush(), () => doFlush())); } // 겹쳐 불러도 차례로(같은 숫자를 두 번 올리지 않게)
  };
  let flushing = Promise.resolve();
  function doFlush() { const gc = window.SlimeGC; if (!gc || !gc.signedIn) { saveNow(); return Promise.resolve(0); } // 끝나면 올린 개수를 알려줘요(랭킹 화면이 기다렸다가 불러와요)
      const jobs = [];
      Object.keys(GRPS).forEach(g => { if (NO_GC[g]) return; const r = row(g), wk = r.wk;
        if (r.total > (r.sentT || 0)) { const v = r.total; jobs.push(gc.submit('toy_' + g + '_total', v).then(ok => { if (ok) { r.sentT = Math.max(r.sentT || 0, v); save(); } return ok; })); }
        if (!TOTAL_ONLY[g] && r.week > (r.sentW || 0)) { const v = r.week; jobs.push(gc.submit('toy_' + g + '_week', v).then(ok => { if (ok && row(g).wk === wk) { r.sentW = Math.max(r.sentW || 0, v); save(); } return ok; })); } }); // 그사이 새 주가 됐으면 새 주 표시는 건드리지 않아요
      saveNow(); return Promise.all(jobs).then(a => a.filter(Boolean).length); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.ToyCount.flush(); });
  addEventListener('pagehide', saveNow);
})();
