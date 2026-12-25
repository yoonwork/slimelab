/* 게임 센터: 닫힌 게임의 점수도 부모 창이 맡아요 */
(function () {
  const P = (() => { try { return window.parent !== window ? window.parent : window; } catch (e) { return window; } })();
  if (P !== window && P.SlimeGC) { window.SlimeGC = P.SlimeGC; return; }
  const plug = () => { try { const C = P.Capacitor; return C?.getPlatform?.() === 'ios' ? C.Plugins?.GameCenter : null; } catch (e) { return null; } };
  const KEY = 'slime-gc-pending-v1', DONE = 'slime-gc-sent-v1';
  const read = key => { try { return JSON.parse(P.localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; } };
  const pending = read(KEY), sent = read(DONE), inFlight = new Map();
  let signed = null, native = null;
  const active = () => !P.document.hidden && P.__slimeNativeActive !== false;
  const save = () => { try { P.localStorage.setItem(KEY, JSON.stringify(pending)); P.localStorage.setItem(DONE, JSON.stringify(sent)); } catch (e) {} };
  const forget = () => { signed = null; P.__gcOk = false; };
  function send(key) {
    if (inFlight.has(key)) return inFlight.get(key);
    if (!P.__gcOk || !plug() || !pending[key]) return Promise.resolve(false);
    const entry = pending[key];
    const task = Promise.resolve().then(() => plug().submitScore({ id: entry.id, score: entry.score })).then(r => {
      if (r?.signedIn === false) forget();
      if (!r?.ok) return false;
      sent[key] = true; delete pending[key]; save(); return true;
    }).catch(() => false).finally(() => inFlight.delete(key));
    inFlight.set(key, task); return task;
  }
  function flush() { return Promise.all(Object.keys(pending).map(send)); }
  function accepted(r) { if (r?.ok) { P.__gcOk = true; signed = Promise.resolve(true); flush(); } return r; }
  const nativeSign = () => native || (native = Promise.resolve().then(() => plug().signIn()).then(accepted).finally(() => { native = null; }));
  function sign() {
    if (!active() || !plug()) return Promise.resolve(false);
    if (P.__gcOk) return Promise.resolve(true);
    return signed || (signed = Promise.race([nativeSign(), new Promise(ok => setTimeout(() => ok({ ok: false }), 8000))]).then(r => {
      const good = !!r?.ok || !!P.__gcOk; if (!good) signed = null; return good;
    }).catch(() => { signed = null; return false; }));
  }
  window.SlimeGC = {
    get on() { return !!plug(); },
    get signedIn() { return !!P.__gcOk && !!plug(); },
    rankOnly(id, score) { try { P.SlimeRank && P.SlimeRank.report(id, score); } catch (e) {} }, // 게임 센터에 없는 판(기간제 게임)
    async submit(id, score, options = {}) {
      try { P.SlimeRank && P.SlimeRank.report(id, score); } catch (e) {} // 닉네임 랭킹(아이폰·안드로이드)에도 올려요
      if (!plug() || !Number.isFinite(score) || !(score > 0)) return false;
      const runId = options.runId || Date.now().toString(36) + Math.random().toString(36).slice(2), key = id + ':' + runId;
      if (sent[key]) return true;
      if (!pending[key]) { pending[key] = { id, score: Math.round(score), runId }; save(); }
      if (!P.__gcOk && (options.quiet || !active())) return false;
      if (!P.__gcOk && !(await sign())) return false;
      return send(key);
    },
    async load(id, scope, count) { if (!plug()) return { ok: false, native: false }; if (!(await sign())) return { ok: false, signedIn: false }; try { const r = await plug().loadScores({ id, scope: scope || 'all', count: count || 30 }); if (r?.signedIn === false) forget(); return r; } catch (e) { return { ok: false }; } },
    async quiet() { const p = plug(); if (!p?.quietSignIn) return false; try { const r = accepted(await p.quietSignIn()); return !!r?.ok; } catch (e) { return false; } },
    async show(id) { if (!plug() || !(await sign()) || !active()) return; try { await plug().showLeaderboard({ id }); } catch (e) {} },
    flush
  };
  P.document.addEventListener('visibilitychange', () => { if (active()) window.SlimeGC.quiet(); });
  P.document.addEventListener('slimeappstate', () => { if (active()) window.SlimeGC.quiet(); });
})();
