(() => {
  if (!/^\/(?:en|es)\/(concept|community|future)\/?$/.test(location.pathname)) return;

  const key = 'dwc-newsletter-about-time';
  const dismiss = 'dwc-newsletter-dismissed';
  const dialog = document.querySelector('.newsletter-dialog');
  let total = 0;
  try { total = Number(sessionStorage.getItem(key)) || 0; } catch {}
  let active = 0;
  let last = performance.now();

  // Concept also contributes reading time even though it has no invitation.
  function tick() {
    const now = performance.now();
    if (document.visibilityState === 'visible') {
      const delta = Math.min(now - last, 2000);
      total += delta;
      active += delta;
      try { sessionStorage.setItem(key, String(total)); } catch {}
    }
    last = now;
    let dismissed = 0;
    try { dismissed = Number(localStorage.getItem(dismiss)) || 0; } catch {}
    if (dialog && !dialog.open && total > 60000 && active >= 10000 && Date.now() - dismissed > 30 * 86400000) {
      // Keep focus on the page when the invitation appears automatically.
      dialog.open = true;
      clearInterval(timer);
    }
  }

  const timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  if (!dialog) return;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && dialog.open && !document.querySelector(':modal')) {
      dialog.close();
    }
  });
  dialog.querySelector('.newsletter-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    try { localStorage.setItem(dismiss, String(Date.now())); } catch {}
  });
})();
