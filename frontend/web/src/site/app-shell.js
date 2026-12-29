// Demo account controls in the shared App header.
(() => {
  const header = document.querySelector('.app-public-header');
  if (!header) return;
  const connect = header.querySelector('.app-connect');
  const profile = header.querySelector('.app-profile');
  const disconnect = header.querySelector('.app-disconnect');
  const key = 'dwc-demo-wallet-connected';
  let connected = false;
  try { connected = sessionStorage.getItem(key) === 'true'; } catch {}
  const render = () => {
    document.body.toggleAttribute('data-demo-wallet-connected', connected);
    header.querySelector('.app-account').toggleAttribute('data-connected', connected);
    connect.textContent = connected ? 'Alan Li · 0x7A12…B93F' : 'Connect';
    connect.setAttribute('aria-label', connected ? 'Demo wallet connected: Alan Li, 0x7A12…B93F' : 'Connect wallet (demo)');
    profile.hidden = disconnect.hidden = !connected;
  };
  connect.addEventListener('click', () => {
    if (connected) return;
    connected = true;
    try { sessionStorage.setItem(key, 'true'); } catch {}
    render();
  });
  disconnect.addEventListener('click', () => {
    if (!connected || !window.confirm('Disconnect the demo wallet?')) return;
    connected = false;
    try { sessionStorage.removeItem(key); } catch {}
    render();
    connect.focus();
  });
  render();
})();
