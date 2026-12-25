(() => {
  'use strict';
  const button = id => document.getElementById(id);
  const map = button('map');
  const scale = button('room-scale');
  const grid = button('room-grid');
  const bag = button('room-bag');
  const wardrobe = button('room-wardrobe');
  const edit = button('edit');

  function scaleLabel() {
    const compact = map.dataset.compact === 'true';
    const name = compact ? '원래 크기' : '축소';
    scale.setAttribute('aria-label', name);
    scale.title = name;
    scale.setAttribute('aria-pressed', String(compact));
    scale.querySelector('use').setAttribute('href', compact ? '#ri-plus' : '#ri-minus');
  }
  function sync() {
    const editing = map.dataset.mode === 'edit';
    const ready = map.dataset.ready === '1';
    grid.disabled = !ready || editing;
    grid.setAttribute('aria-pressed', String(editing || map.dataset.guide === 'on'));
    bag.disabled = edit.disabled || !ready || Boolean(window.reviewingRoomUpdate);
    wardrobe.disabled = !ready || editing;
    edit.setAttribute('aria-pressed', String(editing));
  }

  scale.addEventListener('click', () => {
    map.dataset.compact = String(map.dataset.compact !== 'true');
    scaleLabel();
  });
  grid.addEventListener('click', () => {
    map.dataset.guide = map.dataset.guide === 'on' ? 'off' : 'on';
    sync();
    wake();
  });
  bag.addEventListener('click', () => {
    if (map.dataset.mode !== 'edit' && !edit.hidden) edit.click();
    const target = button('room-bag-title');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  });
  wardrobe.addEventListener('click', () => {
    if (window.RoomWardrobe) window.RoomWardrobe.open();
    else button('hint').textContent = '미니미 옷장을 불러오지 못했어요.';
  });
  let previous = '';
  new MutationObserver(() => {
    const value = map.dataset.ready + '/' + map.dataset.mode;
    if (value === previous) return;
    previous = value;
    sync();
  }).observe(map, {attributes:true, attributeFilter:['data-ready','data-mode']});
  scaleLabel();
  sync();
})();
