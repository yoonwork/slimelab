(() => {
  'use strict';
  const t = s => window.I18N?.t?.(s) || s;
  const key = 'slimelab.myroom.theme.v1';
  const names = {pink:'핑크', classic:'클래식98', aqua:'아쿠아', aero:'프루티거 에어로', cozy:'눈 오는 저녁'};
  const valid = v => Object.hasOwn(names, v);
  const thumb = id => (id === 'pink' ? 'slime-myroom-floral-' : 'slime-myroom-topdown3-') + id + '-thumb';
  const layout = id => 'slimelab.topdown.' + id + '.v2';

  function choice() {
    let record = null;
    try { record = JSON.parse(localStorage.getItem(key)); } catch {}
    return valid(record?.room) ? record : null;
  }
  function finish(record) {
    const from = record?.clear;
    if (!valid(from) || from === record.room) return;
    // An empty v2 record prevents a retired layout from being re-imported from the old isometric save.
    localStorage.setItem(layout(from), JSON.stringify({version:2, room:from, items:{}}));
    localStorage.removeItem(thumb(from));
    localStorage.setItem(key, JSON.stringify({room:record.room}));
  }
  function active() { return choice()?.room || null; }
  function choose(expected, next) {
    window.MyRoomSlots?.recover();
    if ([expected,next].some(room => room && window.MyRoomUpgrade?.status(room) === 'protected')) throw Error('protected layout');
    if (!valid(next) || active() !== expected) throw new Error('theme changed');
    const record = expected && expected !== next ? {room:next, clear:expected} : {room:next};
    // Persist intent first, so an interrupted confirmed switch can finish on the next launch.
    localStorage.setItem(key, JSON.stringify(record));
    finish(record);
  }
  try { finish(choice()); } catch {}
  function previewPath(room) {
    return room === 'cozy' ? 'approved-v1/cozy/preview-s.webp' : 'preview-' + room + '.jpg?v=room49';
  }
  // 12/15 아이폰: 분홍 말고 다른 테마 그림은 팩으로 나중에 받아요. 테마를 바꾸거나 보관한 방을 불러오기 전에 먼저 받아요
  // (먼저 바꾸면 이전 배치는 지워졌는데 새 방은 못 여는 일이 생겨요). 안드로이드·웹은 바로 true.
  const PACK = {aero:'roomaero', aqua:'roomaqua', classic:'roomclassic', cozy:'roomcozy'};
  async function ensurePack(room, show) {
    const P = PACK[room], L = window.__slimePacks;
    if (!P || !Array.isArray(L) || L.includes(P)) return true;
    let SP = null; // 마이룸은 홈 화면 iframe 안에서 열려요. Capacitor 는 맨 위 창에만 있어서 부모 창을 따라 올라가 찾아요
    for (let w = window, i = 0; i < 6 && w; i++) { try { SP = w.Capacitor?.Plugins?.SlimePack || SP; } catch {} if (w === w.parent) break; w = w.parent; }
    if (!SP) return true;
    try { const st = await SP.status(); if (st?.available?.includes(P)) return true; } catch {}
    let h = null;
    try { h = await SP.addListener('progress', e => { if (e?.pack === P && e.total) show(Math.min(100, Math.floor(e.done * 100 / e.total)) + '%'); }); } catch {}
    show('0%');
    try { await SP.download({pack:P}); return true; } catch { return false; } finally { try { h?.remove(); } catch {} }
  }
  window.MyRoomTheme = {active, thumb, layout, key, valid, previewPath, ensurePack};

  window.pickMyRoomTheme = function pickMyRoomTheme(onSelected) {
    if (document.querySelector('#room-theme-dialog')) return;
    const current = active();
    const d = document.createElement('dialog'); d.id = 'room-theme-dialog';
    d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
    d.setAttribute('aria-labelledby','room-theme-title');
    d.innerHTML = '<h2 id="room-theme-title"></h2><p class="room-theme-prompt"></p><div class="room-choices"></div>' +
      '<p class="room-theme-notice" role="status" hidden></p><footer>' +
      '<button type="button" data-theme-cancel></button><button type="button" data-theme-apply disabled></button></footer>';
    const h = d.querySelector('h2'), list = d.querySelector('.room-choices');
    const note = d.querySelector('.room-theme-notice'), cancel = d.querySelector('[data-theme-cancel]'), apply = d.querySelector('[data-theme-apply]');
    h.textContent = t('마이룸');
    const prompt = d.querySelector('.room-theme-prompt');
    prompt.textContent = t(current ? '마이룸 테마 바꾸기' : '첫 마이룸 고르기');
    cancel.textContent = t('취소'); apply.textContent = t(current ? '테마 바꾸기' : '이 방으로 시작');
    let selected = null, confirming = false;
    for (const [room, title] of Object.entries(names)) {
      const opt = document.createElement('label'), input = document.createElement('input');
      input.type='radio'; input.name='room-theme'; input.value=room; input.checked=room===current;
      const img = document.createElement('img'); img.alt=''; img.src='myroom-topdown/art/'+previewPath(room);
      const caption = document.createElement('span'); caption.textContent=t(title);
      if (room===current) { const check = document.createElement('small'); check.textContent=t('현재 방'); caption.append(' ',check); }
      opt.append(input,img,caption); list.append(opt);
      input.addEventListener('change',()=>{ selected=room; apply.disabled=room===current; });
    }
    cancel.onclick=()=>d.close();
    let fetching=false;
    apply.onclick=async()=>{
      if (!selected || selected===current || fetching) return;
      if (current && !confirming) {
        confirming=true; list.hidden=true; prompt.textContent=t(names[selected]);
        note.hidden=false; note.textContent=t('테마를 바꾸면 이전 방의 가구 배치는 저장되지 않아요.')+' '+t('보관한 배치는 남아요.');
        apply.textContent=t('변경 확인'); cancel.focus(); return;
      }
      const label=apply.textContent; fetching=true; apply.disabled=true;
      const room=selected;
      for (const radio of list.querySelectorAll("input")) radio.disabled=true;
      const ok=await ensurePack(room,p=>{apply.textContent=p;});
      if (!d.open || room !== selected) return;
      fetching=false; apply.disabled=false; apply.textContent=label;
      for (const radio of list.querySelectorAll("input")) radio.disabled=false;
      if (!ok) { note.hidden=false; note.textContent='\u21bb'; return; }
      try { choose(current,selected); }
      catch { note.hidden=false;note.textContent=t('테마 선택을 저장하지 못했어요. 창을 닫고 다시 시도해 주세요.');return; }
      d.close(); window.__hsSetPic?.(); onSelected(selected);
    };
    d.addEventListener('close',()=>d.remove(),{once:true});
    document.body.append(d);d.showModal();
  };
  const artBase = new URL('art/', document.currentScript.src);
  function slotsDialog(mode, input, onRestored) {
    const saving = mode === 'save';
    if (document.querySelector('#room-slots-dialog')) return Promise.resolve(false);
    return new Promise(resolve => {
      const dialog = document.createElement('dialog');
      dialog.id = 'room-slots-dialog';
      dialog.setAttribute('aria-labelledby', 'room-slots-title');
      dialog.innerHTML = '<h2 id="room-slots-title"></h2><p data-role="prompt"></p><div class="room-slots-list"></div>' +
        '<form class="room-slot-detail" hidden><p data-role="notice"></p><label data-role="name-label"><span></span><input name="roomName" type="text" autocomplete="off"></label>' +
        '<p data-role="error" role="alert"></p><footer><button type="button" data-action="back"></button><button type="submit" data-action="confirm"></button></footer></form>' +
        '<footer><button type="button" data-action="cancel"></button></footer>';
      const el = selector => dialog.querySelector(selector);
      const list = el('.room-slots-list'), prompt = el('[data-role="prompt"]'), form = el('form');
      const notice = el('[data-role="notice"]'), error = el('[data-role="error"]'), name = el('[name="roomName"]');
      const confirm = el('[data-action="confirm"]'), back = el('[data-action="back"]'), cancel = el('[data-action="cancel"]');
      el('h2').textContent = t('마이룸');
      el('[data-role="name-label"] span').textContent = t('마이룸의 이름을 정해 주세요');
      el('[data-role="name-label"]').hidden = !saving;
      back.textContent = t('목록으로'); cancel.textContent = t('취소');
      let entries = [], selected = null, done = false;
      function imageUrl(entry) {
        return entry.preview || new URL(previewPath(entry.room), artBase).href;
      }
      function details(slot) {
        const entry = entries.find(item => item.slot === slot);
        selected = {slot, expected: entry?.updatedAt ?? null, room: entry?.room};
        list.hidden = true; form.hidden = false; error.textContent = '';
        if (entry) prompt.dataset.notr = '1'; else delete prompt.dataset.notr; prompt.textContent = entry ? entry.name : t('빈 보관칸') + ' ' + (slot + 1);
        if (saving) {
          notice.textContent = entry ? t('이 칸에 보관한 배치를 새 배치로 바꿔요.') : '';
          name.value = '';
          confirm.textContent = t(entry ? '덮어쓰기' : '보관하기');
          confirm.disabled = true; name.focus();
        } else {
          notice.textContent = t('현재 배치를 보관하지 않았다면 사라져요. 보관한 배치는 남아요.');
          confirm.textContent = t('불러오기'); confirm.disabled = false; cancel.focus();
        }
      }
      function refresh() {
        selected = null; list.hidden = false; form.hidden = true; list.replaceChildren();
        try { entries = window.MyRoomSlots.list(); }
        catch { prompt.textContent = t('보관 목록을 열 수 없어요. 잠시 뒤 다시 시도해 주세요.'); return; }
        prompt.textContent = saving ? t('배치를 보관할 칸을 골라 주세요.') : t('보관한 마이룸');
        for (let i = 0; i < 5; i++) {
          const entry = entries.find(item => item.slot === i), tile = document.createElement('button');
          tile.type = 'button'; tile.dataset.slot = i; tile.disabled = !entry && !saving;
          const cover = document.createElement('span'); cover.className = 'room-slot-cover';
          const lines = document.createElement('span'); lines.className = 'room-slot-lines';
          const title = document.createElement('strong'), sub = document.createElement('small');
          if (entry) {
            const img = document.createElement('img'); img.alt = ''; img.src = imageUrl(entry); cover.append(img);
            title.dataset.notr = '1'; title.textContent = entry.name;
            const time = new Date(entry.updatedAt);
            sub.textContent = t(names[entry.room] || entry.room) + (Number.isFinite(time.getTime()) ? ' · ' + time.toLocaleDateString(document.documentElement.lang || 'ko') : '');
          } else {
            cover.textContent = String(i + 1); title.textContent = t('빈 보관칸') + ' ' + (i + 1);
          }
          lines.append(title, sub); tile.append(cover, lines); list.append(tile);
          tile.onclick = () => details(i);
        }
      }
      function dismiss() { dialog.close(); dialog.remove(); resolve(done); }
      cancel.onclick = dismiss;
      back.onclick = () => { const i = selected.slot; refresh(); el('[data-slot="' + i + '"]')?.focus(); };
      const cleanName = () => name.value.trim().normalize('NFC');
      name.oninput = () => {
        const count = [...cleanName()].length;
        confirm.disabled = !count || count > 24;
        error.textContent = count > 24 ? t('이름은 24자까지 입력할 수 있어요.') : '';
      };
      form.onsubmit = async e => {
        e.preventDefault();
        if (!selected || confirm.disabled || done) return;
        if (!saving) {
          const label = confirm.textContent, sel = selected; confirm.disabled = true;
          const ok = await ensurePack(sel.room, p => { if (dialog.open && selected === sel) confirm.textContent = p; });
          if (!dialog.open || selected !== sel || done) return;
          confirm.disabled = false; confirm.textContent = label;
          if (!ok) { error.textContent = '\u21bb'; return; }
        }
        let restored;
        try {
          if (saving) {
            window.MyRoomSlots.save(selected.slot, {room:input.room, layout:input.layout, preview:input.preview ?? input.image, name:cleanName()}, selected.expected);
          } else {
            const request = selected;
            confirm.disabled = true;
            restored = await window.MyRoomSlots.restore(request.slot, request.expected,
              () => dialog.open && selected === request && !done);
            if (!restored) return;
          }
        } catch (err) {
          confirm.disabled = false;
          error.textContent = t('저장 공간이나 보관칸 상태를 확인해 주세요. 목록으로 돌아가 다시 시도할 수 있어요.'); return;
        }
        done = true; dismiss();
        if (!saving) { window.__hsSetPic?.(); onRestored?.(restored); }
      };
      dialog.addEventListener('close', () => { dialog.remove(); resolve(done); }, {once:true});
      refresh(); document.body.append(dialog); dialog.showModal();
    });
  }
  window.MyRoomSlotsUI = {save: input => slotsDialog('save', input), open: onRestored => slotsDialog('restore', null, onRestored)};
})();
