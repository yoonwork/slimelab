// Consumables share the merge game's wallet, receipt IDs and island write lock.
(() => {
  'use strict';
  const amounts = new Map([
    ['com.clearslimelab.app.energy.small', 100],
    ['com.clearslimelab.app.energy.medium', 250]
  ]);
  // 11/26 사용자 '돈 주고 구매하는 것도 추가': 젤리 팩. 스토어에 등록된 상품만 나와요
  const jellyAmounts = new Map([
    ['com.clearslimelab.app.jelly.small', 100],
    ['com.clearslimelab.app.jelly.medium', 250],
    ['com.clearslimelab.app.jelly.large', 600]
  ]);
  const walletKey = 'slime-starter-trial-v2';
  const limitKey = 'slimelab.energy.purchase-day.v1';
  const cap = window.Capacitor;
  const native = cap?.isNativePlatform?.() && !window.SlimePremium?.offline && cap.Plugins.PremiumStore;
  let packs = [], jellyPacks = [], busy = false, receiver, refreshId = 0, pendingApproval = false;
  const day = () => Math.floor((Date.now() + 9 * 3600000) / 86400000);
  const DAILY = 20; // 11/25 사용자: 계속 살 수 있어. 하루 20팩은 잘못 눌리거나 오류일 때를 위한 안전장치예요
  const todayCount = () => {
    const m = /^(\d+)(?::(\d+))?$/.exec(localStorage.getItem(limitKey) || '');
    if (!m) return localStorage.getItem(limitKey) === null ? 0 : DAILY;
    return Number(m[1]) > day() ? DAILY : Number(m[1]) < day() ? 0 : Number(m[2] || 1);
  };
  const limited = () => todayCount() >= DAILY;
  const locked = (name, action) => navigator.locks ? navigator.locks.request(name, action) : action();

  async function refresh() {
    const version = ++refreshId;
    packs = []; jellyPacks = [];
    try {
      const {products} = await native.getEnergyProducts();
      const pick = map => Array.from(map, ([id, amount]) => {
        const p = products.find(product => product.id === id);
        if (typeof p?.price !== 'string' || !p.price.trim() || typeof p.title !== 'string' || !p.title.trim()) return null;
        return {id, amount, title: p.title, price: p.price};
      });
      const next = pick(amounts), jelly = pick(jellyAmounts);
      if (version === refreshId) { if (next.every(Boolean)) packs = next; jellyPacks = jelly.filter(Boolean); }
    } catch { /* No storefront or incomplete catalogue. */ }
  }

  const delivering = new Map();
  function deliver(row) {
    const key = row.transactionId;
    if (!delivering.has(key)) {
      delivering.set(key, creditAndFinish(row).finally(() => delivering.delete(key)));
    }
    return delivering.get(key);
  }

  async function creditAndFinish(row) {
    const {id, transactionId} = row;
    if (row.ok && jellyAmounts.has(id) && typeof transactionId === 'string' && transactionId.trim()) {
      if (!window.SlimeJelly?.creditReceipt?.(transactionId, jellyAmounts.get(id))) throw new Error('Jelly delivery awaiting wallet');
      try { await native.finishEnergy({transactionId}); } catch { setTimeout(retry, 30000); }
      return {ok: true, transactionId, amount: jellyAmounts.get(id)};
    }
    if (!row.ok || !amounts.has(id) || typeof transactionId !== 'string' || !transactionId.trim()) return;
    const receipt = {ok: true, transactionId, amount: amounts.get(id)};
    if (receiver) {
      await receiver(receipt);
    } else {
      // The app can start on the home screen after a purchase was approved.
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.src = 'slimeresearch.html?energy-recovery';
      try {
        await new Promise((resolve, reject) => {
          frame.onload = resolve;
          frame.onerror = () => reject(new Error('Workbench unavailable'));
          document.body.append(frame);
        });
        await frame.contentWindow.creditLabEnergy(receipt);
      } finally { frame.remove(); }
    }
    if (!JSON.parse(localStorage.getItem(walletKey))?.receipts?.includes(transactionId)) {
      throw new Error('Energy delivery awaiting wallet');
    }
    // 지갑에 들어온 뒤에는 마무리만 실패해도 산 것으로 보고, 다음에 다시 마무리해요(영수증이 있어 두 번 들어오지 않아요)
    try { await native.finishEnergy({transactionId}); } catch { setTimeout(retry, 30000); }
    return receipt;
  }

  async function recover() {
    if (!native) return;
    const {transactions} = await native.pendingEnergy();
    pendingApproval = transactions.some(r => r.pending);
    for (const row of transactions) if (row.ok) await deliver(row);
  }
  const retry = () => recover().catch(() => {});
  async function buyEnergy(id) {
    if (busy || !native) return {ok: false};
    busy = true;
    try {
      return await locked('slimelab.energy.checkout', async () => {
        const pack = packs.concat(jellyPacks).find(p => p.id === id);
        if (!pack || limited()) return {ok: false, limited: limited()};
        await recover();
        if (pendingApproval) return {ok: false, pending: true};
        // Reserve before opening native UI, including crash and Ask to Buy.
        const previous = localStorage.getItem(limitKey);
        localStorage.setItem(limitKey, day() + ':' + (todayCount() + 1));
        function release() {
          if (previous === null) localStorage.removeItem(limitKey);
          else localStorage.setItem(limitKey, previous);
        }
        let row;
        try { row = await native.buyEnergy({id, price: pack.price}); }
        catch (err) {
          if (err.code === 'NOT_FOUND' || err.code === 'BUSY') release();
          if (err.code === 'NOT_FOUND') await refresh();
          throw err;
        }
        if (row.cancelled) { release(); return {ok: false, cancelled: true}; }
        if (row.pending) return {ok: false, pending: true};
        if (row.id !== id) throw new Error('Unexpected energy product');
        return await deliver(row) || {ok: false};
      });
    } finally { busy = false; }
  }
  window.SlimeStore = {
    energyPacks: () => packs.map(p => ({...p})), jellyPacks: () => jellyPacks.map(p => ({...p})), buyEnergy, refresh,
    limited, setReceiver(fn) { receiver = fn; if (fn) retry(); }
  };
  if (native) {
    refresh();
    retry();
    setTimeout(retry, 4000); // 젤리 지갑(jelly.js)이 나중에 준비돼요
    native.addListener('energyChanged', retry).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); retry(); } });
    window.addEventListener('online', () => { refresh(); retry(); });
  }
})();
