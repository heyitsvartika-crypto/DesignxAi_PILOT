/*
 * PIVOT — UI mode switch (lo-fi wireframe ⇄ hi-fi).
 * Loaded synchronously in every page's <head>, so the chosen look applies before first paint.
 * Hi-fi lives entirely in styles/hifi.css (+ fonts); the lo-fi stylesheet (main.css) is never edited.
 * Choose with ?ui=hifi / ?ui=lofi (remembered) or the Lo-fi | Hi-fi switch in the top bar.
 */
(function () {
  const KEY = 'pivot.ui';
  const DEFAULT = 'hifi'; // this branch previews the hi-fi design; the deployed lo-fi build has no switch at all
  const q = new URLSearchParams(location.search).get('ui');
  let mode = q === 'hifi' || q === 'lofi' ? q : null;
  try { if (mode) localStorage.setItem(KEY, mode); else mode = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  if (mode !== 'lofi' && mode !== 'hifi') mode = DEFAULT;

  const root = document.documentElement;
  root.dataset.ui = mode;
  const me = document.currentScript;
  const base = me ? me.src.replace(/scripts\/ui-mode\.js.*$/, '') : '';

  if (mode === 'hifi') {
    const pre = document.createElement('link'); pre.rel = 'preconnect'; pre.href = 'https://fonts.gstatic.com'; pre.crossOrigin = '';
    const fonts = document.createElement('link'); fonts.rel = 'stylesheet';
    fonts.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Urbanist:wght@500;600;700;800&display=swap';
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${base}styles/hifi.css`;
    document.head.append(pre, fonts, css);
  }

  function set(m) {
    try { localStorage.setItem(KEY, m); } catch (e) { /* ignore */ }
    const u = new URL(location.href); u.searchParams.delete('ui');
    location.replace(u.href);
  }
  window.PIVOT_UI = { mode, set };

  // The top bar is re-rendered by main.js, so keep the switch in it with an observer.
  function mount() {
    const bar = document.querySelector('#pivot-topbar .topbar-actions');
    if (!bar || bar.querySelector('.ui-switch')) return;
    const s = document.createElement('div');
    s.className = 'seg ui-switch';
    s.setAttribute('role', 'group');
    s.setAttribute('aria-label', 'Design fidelity');
    s.innerHTML = ['lofi', 'hifi'].map((m) => `<button type="button" data-ui-set="${m}" aria-pressed="${mode === m}">${m === 'lofi' ? 'Lo-fi' : 'Hi-fi'}</button>`).join('');
    bar.prepend(s);
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ui-set]'); if (b && b.dataset.uiSet !== mode) set(b.dataset.uiSet); });
  document.addEventListener('DOMContentLoaded', () => {
    mount();
    const top = document.getElementById('pivot-topbar');
    if (top) new MutationObserver(mount).observe(top, { childList: true, subtree: true });
  });
})();
