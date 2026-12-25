/* 앱을 다시 깔아서 폰 안 기록이 비었을 때, 랭킹 서버에 남은 내 최고 기록으로 다시 채워요 (사용자 11/15 '숫자도 저장하게').
   같은 설치 ID(slime-rank-id)일 때만 서버가 내 기록을 알아요. 한 번 다 받으면 다시 묻지 않아요. 폰 기록이 더 좋으면 그대로 둬요. */
(function () {
  const FLAG = 'slime-rank-restored-v1';
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const get = k => { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  const set = (k, v) => { try { ls && ls.setItem(k, String(v)); } catch (e) {} };
  // 서버 판 이름 → 폰에 저장하는 곳 (rank.html CATS 와 같아요)
  const SIMPLE = { keycap10s_best: 'keycap-10s-best', egg_tap_total: 'egg-tap-total', jellyfish_best: 'jelly-fish-best', breadfish_best: 'bread-fish-best', snowball_best: 'snow-ball-best', gameat_best: 'gam-eat-best', breadmerge_best: 'bread-merge-best', slimemerge_best: 'slimedrop-merge-best', jellymerge_best: 'jelly-merge-best',
    jellyblock_best: 'jelly-block-best', jellyworm_best: 'jelly-worm-best', jellystack_best: 'jelly-stack-best', waterstack_best: 'water-stack-best',
    jellybrick_best: 'jelly-brick-best', jellyfly_best: 'jelly-fly-best', jellymatch_best: 'jelly-match-best', nyamface_best: 'nyamface-best' };
  const BOARDS = ['toy_key_total', 'tower_wax_time'].concat(Object.keys(SIMPLE));
  function apply(board, s) {
    if (!(s > 0)) return;
    if (SIMPLE[board]) { const k = SIMPLE[board]; if ((+get(k) || 0) < s) set(k, s); return; }
    if (board === 'toy_key_total') { try { window.ToyCount && ToyCount.restoreTotal('key', s); } catch (e) {} return; }
    if (board === 'tower_wax_time') { // 서버는 1/100초, 폰은 ms 목록(빠를수록 좋아요)
      const t = s * 10; let l = []; try { l = JSON.parse(get('slime-asmr-tower-best') || '[]'); } catch (e) {} if (!Array.isArray(l)) l = [];
      if (!l.some(e => e && e.t <= t)) { l.push({ t, s: 0, d: Date.now() }); l.sort((a, b) => a.t - b.t); set('slime-asmr-tower-best', JSON.stringify(l.slice(0, 10))); }
    }
  }
  async function run() {
    const SR = window.SlimeRank; if (get(FLAG) || !SR || !SR.configured || SR.offline || false) return;
    let okAll = true;
    for (const b of BOARDS) {
      let r = null; try { r = await SR.me(b, 'all'); } catch (e) {}
      if (!r || !r.ok) { okAll = false; continue; }
      if (r.score != null) apply(b, +r.score);
      await new Promise(res => setTimeout(res, 150));
    }
    if (okAll) set(FLAG, '1');
  }
  setTimeout(() => { run().catch(() => {}); }, 4000);
})();
