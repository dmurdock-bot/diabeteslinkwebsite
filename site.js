(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const menu = $('#navigation');
  const toggle = $('#nav-toggle');
  const theme = $('.theme');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try { preference = localStorage.getItem('diabeteslink.theme'); } catch {}

  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label', theme.title);
    $('meta[name=theme-color]').content = dark ? '#101b25' : '#ffffff';
  }
  setTheme(preference ? preference === 'dark' : systemTheme.matches);
  systemTheme.addEventListener('change', e => { if (!preference) setTheme(e.matches); });
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    preference = root.dataset.theme;
    try { localStorage.setItem('diabeteslink.theme', preference); } catch {}
  });

  const narrow = matchMedia('(max-width:425px)');
  function placeSwitch() {
    if (narrow.matches) menu.append(theme);
    else $('.tools').prepend(theme);
  }
  placeSwitch();
  narrow.addEventListener('change', placeSwitch);

  function setMenu(open) {
    menu.classList.toggle('visible', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('visible')));
  document.addEventListener('click', e => {
    if (!e.target.closest('#nav-toggle, .theme')) setMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.mast')) setMenu(false);
  });
  matchMedia('(max-width:960px)').addEventListener('change', () => setMenu(false));

  const viewer = $('#viewer');
  const invite = $('#invite');
  const buttons = all('[data-screen]');
  const screen = $('#screen');
  const enlarged = $('#full-screen');
  let index = 0;
  const play = $('#play');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  let timer;
  function playback(playing) {
    clearInterval(timer);
    play.classList.toggle('playing', playing);
    play.title = playing ? 'Pause tour' : 'Play tour';
    play.setAttribute('aria-label', play.title);
    if (playing) {
      timer = setInterval(() => {
        if (index === buttons.length - 1) playback(false);
        else choose(index + 1, true);
      }, 6500);
    }
  }
  play.addEventListener('click', () => {
    const start = !play.classList.contains('playing');
    if (start && index === buttons.length - 1) choose(0);
    playback(start);
  });
  viewer.addEventListener('close', () => playback(false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) playback(false);
  });

  function choose(i, automatic = false) {
    if (!automatic) playback(false);
    index = (i + buttons.length) % buttons.length;
    const current = buttons[index];
    for (const button of buttons) {
      const active = button === current;
      button.setAttribute('aria-pressed', String(active));
      document.getElementById(button.dataset.screen).hidden = !active;
    }
    const id = current.dataset.screen;
    screen.alt = document.getElementById(id).dataset.alt;
    screen.src = 'assets/' + id + '.webp';
    $('#slide-name').textContent = current.textContent;
    enlarged.src = screen.src;
    enlarged.alt = screen.alt;
    for (const count of all('.count')) count.textContent = (index + 1) + ' / ' + buttons.length;
  }
  buttons.forEach((btn, i) => btn.addEventListener('click', () => choose(i)));
  for (const shortcut of all('[data-topic]')) {
    shortcut.addEventListener('click', () => choose(buttons.findIndex(b => b.dataset.screen === shortcut.dataset.topic)));
  }
  for (const step of all('[data-step]')) {
    step.addEventListener('click', () => choose(index + Number(step.dataset.step)));
  }
  for (const launch of all('[data-tour]')) {
    launch.addEventListener('click', e => {
      if (!viewer.showModal) return;
      e.preventDefault();
      choose(launch.closest('.hero') ? 0 : index);
      viewer.showModal();
      if (launch.closest('.hero') && !reducedMotion.matches) playback(true);
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('visible')) {
      setMenu(false);
      toggle.focus();
    }
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    if (viewer.open || e.target.closest('.screen-options')) {
      e.preventDefault();
      choose(index + (e.key === 'ArrowLeft' ? -1 : 1));
      if (!viewer.open) buttons[index].focus();
    }
  });
  let swipe;
  enlarged.addEventListener('touchstart', e => {
    swipe = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  enlarged.addEventListener('touchend', e => {
    if (!swipe || e.touches.length) return;
    const dx = swipe.clientX - e.changedTouches[0].clientX;
    const dy = swipe.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > Math.max(50,Math.abs(dy))) choose(index + Math.sign(dx));
    swipe = null;
  }, {passive:true});

  for (const link of all('[data-invite]')) {
    link.addEventListener('click', e => {
      if (!invite.showModal) return;
      e.preventDefault();
      $('#copied').textContent = '';
      invite.showModal();
    });
  }
  $('#copy').addEventListener('click', async () => {
    const address = $('#address');
    try {
      await navigator.clipboard.writeText(address.textContent);
      $('#copied').textContent = 'Email address copied';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      $('#copied').textContent = 'Email address selected';
    }
  });
  for (const dialog of [invite, viewer]) {
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }
})();
