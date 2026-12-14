(() => {
  'use strict';
  const screens = document.querySelector('.screens');
  const tabs = [...document.querySelectorAll('.app-tabs button')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const stories = document.querySelectorAll('[data-story]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;

  // Original iPhone captures: 1320 x 2868. The header and tabs remain fixed.
  const headerEnd = 366, tabStart = 2562;
  const frames = {
    home: 'Alex’s glucose is stable at 6.1 mmol/L. Jamie logged lunch at 12:34. Grandma packed the PE kit.',
    diary: 'Monday, 14 December. Today’s timeline includes the lunch note, the meal and the morning’s events.',
    previous: 'Sunday, 13 December. Finger prick entry by Sam Taylor.',
    glucose: 'Alex’s 24-hour summary and glucose trend. Lunch is marked at 12:34. This example includes one day of readings.',
    carbs: 'Lunch: penne with tomato and basil, 48 g carbs. Usual foods include porridge, yoghurt, toast and fruit salad.',
    care: 'Four supplies tracked, one low. Sensors, finger prick strips, lancets and pods.',
    travel: 'Portugal, 23 to 30 December. Seven of eleven items packed.',
    docs: 'Documents. No documents added for this example family.',
    blood: 'Blood test results and history, including finger prick readings, HbA1c and vitamin D.',
    meal: 'Record carbs preview. Penne pasta 42 g and tomato and basil sauce 6 g. Total 48 g. No changes can be made.',
    note: 'Add a Note preview. Writing, photos and saving are unavailable in the tour.',
    other: 'Add to Diary preview. Reading, health metric, insulin log and activity mode options.',
    packing: 'Portugal packing list. Four items still need packing.',
    history: 'Supplies history. Recorded stock changes with dates and authors.',
    sensor: 'Fictional finger prick history and sensor comparisons.',
    tests: 'All results. Example laboratory history by date.',
    vitamin: 'Vitamin D history with three fictional results.'
  };
  // Y positions in the original pixels. Each continuation is the same screen
  // scrolled down; cut in blank space and subtract the measured scroll offset.
  const strips = {
    home: [[null, 366, 1800], ['home-275', 975, 2562]],
    carbs: [[null, 366, 2350], ['carbs-275', 1887, 2340]],
    care: [[null, 366, 1520], ['care-275', 926, 2330]],
    blood: [[null, 366, 2150], ['blood-275', 1325, 2140], ['blood-650', 1015, 2556]],
    history: [[null, 0, 2400], ['history-275', 1944, 2760]],
    tests: [[null, 0, 2370], ['tests-350', 1550, 2500]],
    sensor: [[null, 0, 2400], ['sensor-480', 1420, 2868]],
    packing: [[null, 0, 2380], ['packing-550', 1241, 2868]]
  };
  const ranges = ['1hr','4hr','8hr','12hr','24hr','72hr'];
  const careViews = ['care','travel','docs','blood'];
  const details = document.querySelector('.detail-view');
  const detailScroll = details.querySelector('.detail-scroll');
  const back = details.querySelector('.detail-back');
  const tabBar = document.querySelector('.app-tabs');
  const stack = [];
  const root = document.documentElement;

  function imageURL(key) {
    const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
    return 'assets/tour/' + theme + '/' + key + '.webp';
  }
  function strip(key, top, bottom) {
    const slot = document.createElement('div');
    slot.className = 'native-strip';
    slot.style.aspectRatio = '1320 / ' + (bottom - top);
    const img = new Image(1320,2868);
    img.alt = '';
    img.draggable = false;
    img.dataset.frame = key;
    img.src = imageURL(key);
    img.style.transform = 'translateY(' + (-100 * top / 2868) + '%)';
    slot.append(img);
    return slot;
  }
  new MutationObserver(() => {
    for (const img of document.querySelectorAll('[data-frame]')) img.src = imageURL(img.dataset.frame);
  }).observe(root, {attributes:true,attributeFilter:['data-theme']});
  document.querySelector('.device-header').append(strip('home', 0, headerEnd));

  function showDetail(key, trigger) {
    stack.push({key, trigger, scroll: detailScroll.scrollTop});
    tabBar.inert = screens.inert = true;
    details.hidden = false;
    renderDetail(key);
  }
  function renderDetail(key, top = 0) {
    document.getElementById('detail-title').textContent = frames[key];
    render(detailScroll, key, true);
    detailScroll.scrollTop = top;
    back.hidden = ['meal','other','packing'].includes(key);
    (back.hidden ? detailScroll.querySelector('button') : back).focus({preventScroll:true});
  }
  function closeDetail() {
    const prior = stack.pop();
    if (!prior) return;
    if (stack.length) {
      renderDetail(stack.at(-1).key, prior.scroll);
      detailScroll.querySelector('[aria-label="' + prior.trigger.getAttribute('aria-label') + '"]')?.focus({preventScroll:true});
    } else {
      details.hidden = true;
      detailScroll.replaceChildren();
      tabBar.inert = screens.inert = false;
      prior.trigger.focus({preventScroll:true});
    }
  }
  back.addEventListener('click',closeDetail);
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && stack.length && !document.querySelector('dialog[open],#navigation.visible')) closeDetail();
  });

  function render(panel, key, full = false) {
    const barHeight = !full ? 0 : key === 'other' ? 428 : 356;
    const start = full ? barHeight : headerEnd;
    const rows = (strips[key] || [[null,start,full ? 2868 : tabStart]])
      .map(([src,y,end],i) => [src, i === 0 ? start : y, end]);
    const height = rows.reduce((sum,[,a,b]) => sum+b-a,0);
    const page = document.createElement('div');
    page.className = 'native-page';
    page.dataset.view = key;
    const description = document.createElement('span');
    description.className = 'visually-hidden';
    description.textContent = frames[key] || frames.glucose;
    page.append(description);
    for (const [src,top,bottom] of rows) page.append(strip(src || key,top,bottom));

    // Hit areas are measured on a 330-point preview of the unscaled capture.
    function target(label,x,y,w,h,action,pressed) {
      const button = document.createElement('button');
      button.className = 'hotspot';
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label',label);
      if (pressed !== undefined) button.setAttribute('aria-pressed',String(pressed));
      Object.assign(button.style,{
        left: x/330*100+'%', top:(4*y-start)/height*100+'%',
        width:w/330*100+'%',height:h*4/height*100+'%'
      });
      button.addEventListener('click',()=>action(button));
      page.append(button);
      return button;
    }
    function preview(id,label,...rect) {
      return target(label,...rect,btn=>showDetail(id,btn));
    }
    function switchView(id,focusLabel) {
      const y = panel.scrollTop;
      render(panel,id);
      panel.scrollTop = y;
      const selected = [...panel.querySelectorAll('button')].find(b=>b.title===focusLabel);
      (selected || panel).focus({preventScroll:true});
    }
    const lunch = 'View lunch breakdown';
    if (key === 'home') {
      target('Open glucose trend',15,104,300,320,()=>go(2));
      preview('note','Preview Add a Note',275,427,44,39);
      target('Open Jamie’s note in Diary',15,467,300,85,()=>go(1));
      preview('meal',lunch,15,560,300,64);
      target('Open the diary timeline',15,631,300,207,()=>go(1));
    }
    if (key === 'diary' || key === 'previous') {
      const today = key === 'diary';
      target(today?'Previous day':'Return to today',today?16:270,159,44,51,()=>switchView(today?'previous':'diary'));
      preview('note','Preview Add a Note',15,225,144,36);
      preview('other','Preview Add Other',170,225,145,36);
      if (today) preview('meal',lunch,88,335,227,101);
      else preview('sensor','View finger prick readings',88,268,227,64);
    }
    if (key === 'glucose' || ranges.includes(key)) {
      const current = key === 'glucose' ? 1 : ranges.indexOf(key);
      ranges.forEach((range,i)=>{
        const label = 'Chart: '+range;
        target(label,15+50*i,254,50,42,()=>switchView(i===1?'glucose':range,label),current===i);
      });
      const marker = [109,241,261,272,278,282][current];
      preview('meal',lunch,marker-20,335,40,52);
    }
    if (key === 'carbs') {
      preview('meal','Preview Record carbs',15,201,300,42);
      preview('meal',lunch,15,252,300,62);
      preview('meal','View recent meal',15,614,300,70);
    }
    if (careViews.includes(key)) {
      careViews.forEach((id,i)=>{
        const label = ['Supplies','Travel','Documents','Blood Tests'][i];
        target(label,15+i*75,150,75,40,()=>switchView(id,label),id===key);
      });
      if (key === 'care') preview('history','View stock history',236,104,36,43);
      if (key === 'travel') preview('packing','Open Portugal packing list',15,230,300,145);
      if (key === 'blood') {
        preview('sensor','View finger prick readings',15,228,300,54);
        preview('tests','View all results',15,439,300,46);
        preview('vitamin','View vitamin D history',15,741,300,50);
      }
    }
    if (key === 'tests') preview('vitamin','View vitamin D history',15,222,265,78);
    if (key === 'other') preview('sensor','View sample finger prick readings',15,150,300,54);
    if (full) {
      const bar = document.createElement('div');
      bar.className = 'detail-head';
      bar.append(strip(key,0,barHeight));
      if (['meal','other','packing'].includes(key)) {
        const done = document.createElement('button');
        done.type = 'button';
        done.className = 'native-back';
        done.setAttribute('aria-label','Back');
        done.title = 'Back';
        done.addEventListener('click',closeDetail);
        bar.append(done);
      }
      panel.replaceChildren(bar,page);
    } else {
      panel.replaceChildren(page);
    }
  }

  panels.forEach(panel=>render(panel,panel.id));

  function select(index) {
    active = index;
    document.querySelector('.tab-art').replaceChildren(strip(['home-275','diary','glucose','carbs-275','care-275'][index],tabStart,2868));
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
  document.querySelector('.device').addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || stack.length) return;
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

  const topic = new URLSearchParams(location.search).get('tab');
  go(Math.max(0,panels.findIndex(panel => panel.id === topic)), false);
})();
