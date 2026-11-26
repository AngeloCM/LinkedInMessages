const api = globalThis.browser ?? globalThis.chrome;

const GEO = {
  'united states': '103644278', 'estados unidos': '103644278',
  'brazil': '106057199', 'brasil': '106057199',
  'canada': '101174742', 'united kingdom': '101165590',
  'india': '102713980', 'germany': '101282230'
};
const MS = { minutes: 6e4, hours: 36e5, days: 864e5 };

const clean = (a) => (a || []).map((s) => s.trim()).filter(Boolean);
const quote = (t) => (/["()]|\b(OR|AND|NOT)\b/.test(t) ? `(${t})` : `"${t}"`);

const searchUrl = ({ queries, locations }) => {
  const qs = clean(queries), locs = clean(locations);
  if (!qs.length && !locs.length) return null;
  const ids = [], pending = [];
  for (const l of locs) { const g = GEO[l.toLowerCase()]; g ? ids.push(g) : pending.push(l); }
  const p = new URLSearchParams({ origin: 'FACETED_SEARCH' });
  if (qs.length) p.set('keywords', qs.length > 1 ? qs.map(quote).join(' OR ') : qs[0]);
  if (ids.length) p.set('geoUrn', JSON.stringify(ids));
  return { url: `https://www.linkedin.com/search/results/people/?${p}`, pending };
};

const setStatus = (status) => api.storage.local.set({ state: { running: false, sent: 0, status } });

async function start(cfg) {
  const endTime = cfg.limitType === 'time' && cfg.limitValue > 0 ? Date.now() + cfg.limitValue * MS[cfg.timeUnit || 'minutes'] : null;
  const s = searchUrl(cfg);
  await api.storage.local.set({
    cfg,
    state: { running: true, sent: 0, pagesProcessed: 0, endTime, pendingLocs: s?.pending || [], status: 'Iniciando...' }
  });
  const [tab] = await api.tabs.query({ active: true, lastFocusedWindow: true });
  const onLI = /linkedin\.com/.test(tab?.url || '');
  if (s) return onLI ? api.tabs.update(tab.id, { url: s.url }) : api.tabs.create({ url: s.url });
  if (!onLI) return setStatus('Abra o LinkedIn ou informe um cargo');
  try { await api.tabs.sendMessage(tab.id, { type: 'resume' }); }
  catch { await setStatus('Recarregue a página do LinkedIn (F5)'); }
}

api.runtime.onMessage.addListener((m) => { if (m?.type === 'start') start(m.cfg); });
