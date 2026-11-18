const api = globalThis.browser ?? globalThis.chrome;

const GEO = {
  'united states': '103644278', 'estados unidos': '103644278',
  'brazil': '106057199', 'brasil': '106057199',
  'canada': '101174742', 'united kingdom': '101165590',
  'india': '102713980', 'germany': '101282230'
};

const searchUrl = ({ query = '', location = '' }) => {
  if (!query && !location) return null;
  const p = new URLSearchParams({ origin: 'FACETED_SEARCH' });
  if (query) p.set('keywords', query);
  const g = GEO[location.trim().toLowerCase()];
  if (g) p.set('geoUrn', JSON.stringify([g]));
  return `https://www.linkedin.com/search/results/people/?${p}`;
};

const setStatus = (status) => api.storage.local.set({ state: { running: false, sent: 0, status } });

const MS = { minutes: 6e4, hours: 36e5, days: 864e5 };

async function start(cfg) {
  const endTime = cfg.limitType === 'time' && cfg.limitValue > 0 ? Date.now() + cfg.limitValue * MS[cfg.timeUnit || 'minutes'] : null;
  await api.storage.local.set({ cfg, state: { running: true, sent: 0, pagesProcessed: 0, endTime, status: 'Iniciando...' } });
  const [tab] = await api.tabs.query({ active: true, lastFocusedWindow: true });
  const onLI = /linkedin\.com/.test(tab?.url || '');
  const url = searchUrl(cfg);
  if (url) return onLI ? api.tabs.update(tab.id, { url }) : api.tabs.create({ url });
  if (!onLI) return setStatus('Abra o LinkedIn ou informe um cargo');
  try { await api.tabs.sendMessage(tab.id, { type: 'resume' }); }
  catch { await setStatus('Recarregue a página do LinkedIn (F5)'); }
}

api.runtime.onMessage.addListener((m) => { if (m?.type === 'start') start(m.cfg); });
