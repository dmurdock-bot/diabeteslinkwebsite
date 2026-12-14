(() => {
  'use strict';
  const screens = document.querySelector('.screens');
  const tabs = [...document.querySelectorAll('.app-tabs button')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const stories = document.querySelectorAll('[data-story]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;

  function select(index) {
    active = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].inert = i !== index;
    });
    stories.forEach(story => story.hidden = story.dataset.story !== panels[index].id);
  }

  function go(index, animate = true) {
    select(index);
    screens.scrollTo({ left: panels[index].offsetLeft, behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant' });
  }

  // Native snapping handles swipes and trackpads. Wait for the landing panel
  // so intervening tabs aren't announced when moving across several screens.
  let settled;
  function sync() {
    if (drag) return;
    const index = panels.findIndex(p => Math.abs(p.offsetLeft - screens.scrollLeft) < 2);
    if (index < 0 || index === active) return;
    const onTab = document.activeElement === tabs[active];
    select(index);
    if (onTab) tabs[index].focus({preventScroll:true});
  }
  screens.addEventListener('scroll', () => {
    clearTimeout(settled);
    settled = setTimeout(sync, 100);
  }, {passive:true});
  screens.addEventListener('scrollend', sync);
  new ResizeObserver(() => go(active, false)).observe(screens);
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      if (active === i) panels[i].scrollTop = 0;
      go(i);
    });
  });
  document.querySelectorAll('[data-jump]').forEach(button => {
    button.addEventListener('click', () => {
      const i = panels.findIndex(panel => panel.id === button.dataset.jump);
      panels[i].scrollTop = 0;
      go(i);
      panels[i].focus({preventScroll:true});
    });
  });
  document.querySelector('.device').addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('.segments')) return;
    const inTabs = e.target.closest('[role=tablist]');
    if (!inTabs && !e.key.startsWith('Arrow')) return;
    const index = {ArrowLeft:active-1, ArrowRight:active+1, Home:0, End:tabs.length-1}[e.key];
    if (index == null) return;
    e.preventDefault();
    go((index + tabs.length) % tabs.length);
    (inTabs ? tabs : panels)[active].focus({preventScroll:true});
  });

  // Mouse drag mirrors touch without taking over vertical or trackpad scrolling.
  let drag;
  screens.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = {id:e.pointerId, start:e.clientX, y:e.clientY, left:screens.scrollLeft, index:active};
  });
  screens.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    if (!e.buttons) { drag = null; screens.classList.remove('dragging'); return; }
    const dx = drag.start - e.clientX;
    if (!drag.moved) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }
      // Capture only after movement, so an ordinary click still opens details.
      screens.setPointerCapture(e.pointerId);
      screens.classList.add('dragging');
      drag.moved = true;
    }
    screens.scrollLeft = drag.left + dx;
  });
  function finishDrag(e) {
    if (drag?.id !== e.pointerId) return;
    const {index, moved, start} = drag;
    drag = null;
    if (!moved) return;
    const dx = start - e.clientX;
    const step = e.type === 'pointerup' && Math.abs(dx) >= 42 ? Math.sign(dx) : 0;
    screens.classList.remove('dragging');
    go(Math.max(0, Math.min(tabs.length - 1, index + step)));
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  const previous = document.getElementById('previous-day');
  const following = document.getElementById('following-day');
  function showDay(today) {
    document.getElementById('today').hidden = !today;
    document.getElementById('yesterday').hidden = today;
    document.getElementById('day-summary').hidden = !today;
    document.querySelector('.date-nav strong').textContent = today ? 'Saturday, 12 December' : 'Friday, 11 December';
    document.querySelector('.date-nav small').textContent = today ? 'Today' : 'Yesterday';
    previous.disabled = !today;
    following.disabled = today;
    document.getElementById('diary').scrollTop = 0;
  }
  previous.addEventListener('click', () => showDay(false));
  following.addEventListener('click', () => showDay(true));

  const careTabs = document.querySelectorAll('#care .segments button');
  careTabs.forEach(button => button.addEventListener('click', () => {
    careTabs.forEach(tab => {
      tab.setAttribute('aria-pressed', String(tab === button));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== button;
    });
    document.getElementById('care').scrollTop = 0;
  }));

  const pin = document.querySelector('.meal-pin');
  const lunch = document.getElementById('chart-lunch');
  pin.addEventListener('click', () => {
    lunch.hidden = !lunch.hidden;
    pin.setAttribute('aria-expanded', String(!lunch.hidden));
    if (!lunch.hidden) lunch.scrollIntoView({block:'nearest',inline:'nearest'});
  });
  // The two views crop the same fixed illustration, not the 24-hour summary.
  const windows = document.querySelectorAll('[data-hours]');
  windows.forEach(button => button.addEventListener('click', () => {
    const hour = button.dataset.hours === '1';
    windows.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    document.getElementById('trace').setAttribute('viewBox', hour ? '180 0 60 140' : '0 0 240 140');
    document.getElementById('window-label').textContent = hour ? 'Last hour' : 'Last 4 hours';
    pin.style.left = hour ? '33.333%' : '83.333%';
    const labels = hour ? ['12:14','12:29','12:44','12:59','13:14'] : ['09:14','10:14','11:14','12:14','13:14'];
    document.querySelectorAll('.x-axis span').forEach((tick,i) => tick.textContent = labels[i]);
  }));

  const topic = new URLSearchParams(location.search).get('tab');
  go(Math.max(0,panels.findIndex(panel => panel.id === topic)), false);
})();
