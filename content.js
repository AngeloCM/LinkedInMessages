(() => {
  if (globalThis.__lca) return;
  globalThis.__lca = 1;
  const api = globalThis.browser ?? globalThis.chrome;

  const CONNECT_TXT = /^(connect|conectar)$/i;
  const CONNECT_ARIA = /^(invite .+ to connect|convidar .+ para se conectar)/i;
  const ADD = /^(add a note|adicionar nota)/i;
  const SEND = /^(send|enviar)/i;
  const PENDING = /^(pending|pendente)/i;
  const CLOSE = /^(dismiss|close|fechar|descartar|cancel|cancelar)/i;
  const OTW = /open[\s_-]*to[\s_-]*work|dispon[ií]vel para trabalhar|aberto a oportunidades/i;
  const LIMIT = /weekly invitation limit|invitation limit|limite (semanal )?de convites/i;
  const DLG = '[role="dialog"],[role="alertdialog"],.artdeco-modal';

  let running = false, loop = false, cfg = null, sent = 0, minIdx = -1, lastListUrl = null, pages = 0, endTime = null;
  const seen = new Set();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const sleep = async (a, b = a) => {
    const end = Date.now() + rnd(a, b) * 1000;
    while (running && Date.now() < end) await new Promise((r) => setTimeout(r, 150));
  };
  const getState = async () => (await api.storage.local.get('state')).state || {};
  const setState = async (p) => api.storage.local.set({ state: { ...(await getState()), ...p } });
  const pageNo = () => +new URLSearchParams(location.search).get('page') || 1;
  const fmt = (ms) => {
    const m = Math.max(0, Math.ceil(ms / 6e4));
    return m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
  };
  const prog = () => {
    const { limitType: t, limitValue: v } = cfg, pg = pages + 1;
    if (t === 'people') return `Enviados: ${sent}/${v} pessoas`;
    if (t === 'pages') return `Pág: ${pg}/${v} | Enviados: ${sent}`;
    if (t === 'time' && endTime) return `Enviados: ${sent} | Restante: ${fmt(endTime - Date.now())}`;
    return `Enviados: ${sent} | Pág: ${pg}`;
  };
  const status = () => setState({ sent, pagesProcessed: pages, status: prog() });
  const finish = async (msg) => { running = false; await setState({ running: false, sent, pagesProcessed: pages, status: msg }); };
  const limitHit = () => {
    const { limitType: t, limitValue: v } = cfg;
    if (t === 'people' && v > 0 && sent >= v) return `meta de ${v} pessoas atingida`;
    if (t === 'pages' && v > 0 && pages >= v) return `meta de ${v} páginas atingida`;
    if (t === 'time' && endTime && Date.now() >= endTime) return 'tempo limite atingido';
  };
  const sameList = (a, b) => {
    const x = new URL(a), y = new URL(b);
    return x.pathname === y.pathname && x.searchParams.get('page') === y.searchParams.get('page');
  };
  const offList = () => !!lastListUrl && !sameList(location.href, lastListUrl);
  const leave = (url) => { running = false; location.href = url; };
  const profKeys = () => [...new Set([...(document.querySelector('main') || document).querySelectorAll('a[href*="/in/"]')].map((a) => a.href.split('?')[0]))];

  const waitFor = (fn, ms = 8000) => new Promise((res) => {
    let mo, iv, to;
    const end = (r) => { mo.disconnect(); clearInterval(iv); clearTimeout(to); res(r); };
    const chk = () => { if (!running) return end(null); const r = fn(); if (r) end(r); };
    mo = new MutationObserver(chk);
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
    iv = setInterval(chk, 400);
    to = setTimeout(() => end(null), ms);
    chk();
  });

  const setVal = (el, v) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };
  const press = (el) => {
    el.focus?.();
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, composed: true, view: window }));
  };

  let rc = [document], rt = 0;
  const roots = () => {
    if (Date.now() - rt > 1000) {
      rt = Date.now();
      rc = [document, ...[...document.querySelectorAll('*')].map((e) => e.shadowRoot).filter(Boolean)];
    }
    return rc;
  };
  const qa = (sel) => roots().flatMap((r) => [...r.querySelectorAll(sel)]);
  const visible = (e) => e.getClientRects().length > 0;
  const enabled = (b) => b && !b.disabled && b.getAttribute('aria-disabled') !== 'true';
  const norm = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const btn = (root, rx) => [...root.querySelectorAll('button,[role=button],a')].find((e) => {
    const t = norm(e), a = e.getAttribute('aria-label') || '';
    return (rx.test(t) || rx.test(a)) && !/without|sem nota/i.test(t + a) && visible(e);
  });
  const findBtn = (rx) => { for (const r of roots()) { const b = btn(r, rx); if (b) return b; } };
  const dialog = () => qa(DLG).filter(visible).pop();
  const modalOf = (el) => el.closest(DLG) || el.parentElement?.parentElement?.parentElement?.parentElement || document;

  const isConnect = (b) => !b.closest('[role="dialog"]') &&
    (CONNECT_TXT.test(norm(b)) || CONNECT_ARIA.test(b.getAttribute('aria-label') || ''));
  const cardOf = (b) => {
    let e = b;
    for (let i = 0; i < 10 && e.parentElement; i++) {
      e = e.parentElement;
      if (e.tagName === 'LI' || e.getAttribute('role') === 'listitem' ||
        (e.querySelector('a[href*="/in/"]') && e.querySelector('img'))) return e;
    }
    return b.parentElement;
  };
  const keyOf = (card) => card.querySelector('a[href*="/in/"]')?.href.split('?')[0] || (card.innerText || '').slice(0, 80);
  const isOTW = (card) => [...card.querySelectorAll('img,svg,[aria-label],[title]')].some((e) =>
    OTW.test(e.alt || e.getAttribute('aria-label') || e.getAttribute('title') || (e.localName === 'svg' ? e.textContent : '')));
  const nameOf = (b, card) => {
    const m = (b.getAttribute('aria-label') || '').match(/invite\s+(.+?)\s+to connect|convidar\s+(.+?)\s+para/i);
    const n = m?.[1] || m?.[2] || card.querySelector('a[href*="/in/"] span[aria-hidden="true"]')?.innerText || card.querySelector('img')?.alt || '';
    return (n.trim().split(/\s+/)[0] || '').replace(/[^\p{L}'-]/gu, '') || 'there';
  };

  const nextCandidate = () => {
    const keys = profKeys();
    for (const b of (document.querySelector('main') || document).querySelectorAll('button,a')) {
      if (!isConnect(b)) continue;
      const card = cardOf(b), key = keyOf(card), idx = keys.indexOf(key);
      if (seen.has(key) || (idx >= 0 && idx <= minIdx)) continue;
      if (cfg.onlyOpenToWork && !isOTW(card)) { seen.add(key); continue; }
      return { b, card, key, idx };
    }
  };

  const dismiss = async (scope) => {
    const s = scope || dialog();
    (s && btn(s, CLOSE))?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(0.6);
  };

  async function connect(b, name, card) {
    b.scrollIntoView({ block: 'center' });
    await sleep(0.5, 1);
    b.click();
    const add = await waitFor(() => findBtn(ADD) || (offList() && !/custom-invite/.test(location.pathname) && 'redirect'), 10000);
    if (add === 'redirect') return 'redirect';
    if (!add) {
      const lim = LIMIT.test(dialog()?.textContent || '');
      await dismiss();
      return lim ? 'limit' : 'nonote';
    }
    await sleep(1.5, 3);
    const getTa = () => qa('textarea[name="message"],textarea#custom-message,[role="dialog"] textarea,.artdeco-modal textarea').find(visible) || qa('textarea').find(visible);
    (findBtn(ADD) || add).click();
    let ta = await waitFor(getTa, 3000);
    if (!ta) { press(findBtn(ADD) || add); ta = await waitFor(getTa, 4000); }
    if (!ta) { await dismiss(modalOf(add)); return 'notebox'; }
    const box = modalOf(ta);
    let note = cfg.note.replaceAll('{firstName}', name).trim();
    if (ta.maxLength > 0) note = note.slice(0, ta.maxLength);
    ta.focus();
    setVal(ta, note);
    await sleep(2, 4);
    const send = await waitFor(() => { const s = btn(box, SEND); return enabled(s) ? s : null; }, 6000);
    if (!send) { await dismiss(box); return 'nosend'; }
    send.click();
    const done = await waitFor(() => !ta.isConnected || !visible(ta) || (card.isConnected && btn(card, PENDING)), 10000);
    if (!done) {
      const lim = LIMIT.test(dialog()?.textContent || '');
      await dismiss(box);
      return lim ? 'limit' : 'stuck';
    }
    return 'ok';
  }

  async function applyLocations(locs) {
    const before = location.search;
    const fb = [...document.querySelectorAll('button')].find((b) => /^(locations|locais|localidades?)\b/i.test((b.innerText || '').trim()));
    if (!fb) return false;
    fb.click();
    for (const loc of locs) {
      const inp = await waitFor(() => document.querySelector('input[placeholder*="location" i],input[placeholder*="local" i]'));
      if (!inp) return false;
      inp.focus();
      setVal(inp, loc);
      const pre = loc.slice(0, 3).toLowerCase();
      const opt = await waitFor(() => [...document.querySelectorAll('[role="option"]')].find((o) => norm(o).toLowerCase().includes(pre)));
      if (!opt) return false;
      opt.click();
      await sleep(0.8, 1.5);
    }
    const show = await waitFor(() => [...document.querySelectorAll('button')].find((b) => /show results|mostrar resultados/i.test(b.innerText || '')));
    show?.click();
    return !!(await waitFor(() => location.search !== before, 10000));
  }

  async function ensureScope() {
    const u = new URL(location.href);
    if (!u.pathname.startsWith('/search/results/')) { await finish('Abra uma busca ou informe um cargo'); return false; }
    if (!u.pathname.startsWith('/search/results/people')) {
      u.pathname = '/search/results/people/';
      location.href = u.href;
      return false;
    }
    const st = await getState();
    if (st.pendingLocs?.length && !st.locTried) {
      await setState({ locTried: true });
      if (!(await applyLocations(st.pendingLocs))) { await finish('Falha ao aplicar localidade'); return false; }
    }
    return true;
  }

  async function scrollAll() {
    for (let i = 0; i < 8 && running; i++) { scrollBy({ top: innerHeight * 0.8 }); await sleep(0.4, 0.7); }
    scrollTo({ top: 0 });
    await sleep(0.5);
  }

  const firstKey = () => document.querySelector('main a[href*="/in/"]')?.href;
  const NEXT = 'button[aria-label="Next"],button[aria-label="Avançar"],button[aria-label="Próxima"],button[data-testid="pagination-controls-next-button-visible"],button.artdeco-pagination__button--next';
  const findNext = () => document.querySelector(NEXT) ||
    [...document.querySelectorAll('main button,main a')].find((e) => /^(next|avançar|próxima|seguinte)$/i.test(norm(e)));
  async function nextPage() {
    scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    const n = await waitFor(findNext, 12000);
    if (!n || !enabled(n)) return false;
    n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    await sleep(0.8, 1.5);
    const first = firstKey(), p0 = pageNo();
    lastListUrl = null;
    minIdx = -1;
    await setState({ lastListUrl: null, currentIndex: null });
    const moved = () => pageNo() !== p0 || firstKey() !== first;
    n.click();
    if (!(await waitFor(moved, 10000))) {
      press(n);
      if (!(await waitFor(moved, 8000))) return false;
    }
    scrollTo({ top: 0 });
    return true;
  }

  async function run() {
    if (loop) return;
    loop = true;
    try {
      const st = await getState();
      cfg = (await api.storage.local.get('cfg')).cfg;
      running = !!st.running;
      if (!running || !cfg) return;
      sent = st.sent || 0;
      pages = st.pagesProcessed || 0;
      endTime = st.endTime ?? null;
      (st.processed || []).forEach((k) => seen.add(k));
      if (st.lastListUrl) {
        if (!sameList(location.href, st.lastListUrl)) return leave(st.lastListUrl);
        lastListUrl = st.lastListUrl;
        minIdx = st.currentIndex ?? -1;
      }
      if (!(await ensureScope())) return;
      while (running) {
        await status();
        await waitFor(() => document.querySelector('main a[href*="/in/"]'), 15000);
        await scrollAll();
        let c;
        while (running && (c = nextCandidate())) {
          const l = limitHit();
          if (l) return await finish(`Concluído: ${l}`);
          seen.add(c.key);
          lastListUrl = location.href;
          const name = nameOf(c.b, c.card);
          await setState({ lastListUrl, currentIndex: c.idx, processed: [...seen], status: `Processando ${name} | Total: ${sent}` });
          const r = await connect(c.b, name, c.card);
          if (r === 'ok') {
            sent++;
            await setState({ sent, processed: [...seen], status: `Enviado para ${name} | ${prog()}` });
          }
          if (r === 'limit') { await finish(`Limite de convites do LinkedIn atingido | Enviados: ${sent}`); break; }
          await sleep(1);
          if (running && offList()) return leave(lastListUrl);
          if (r === 'ok') await sleep(8, 15); else await sleep(3, 6);
        }
        if (!running) break;
        pages++;
        await status();
        const lim = limitHit();
        if (lim) return await finish(`Concluído: ${lim}`);
        if (!(await nextPage())) { await finish(`Concluído: sem mais resultados | Enviados: ${sent}`); break; }
        await sleep(10, 20);
      }
    } finally { loop = false; }
  }

  api.storage.onChanged.addListener((c) => { if (c.state && !c.state.newValue?.running) running = false; });
  api.runtime.onMessage.addListener((m) => { if (m?.type === 'resume') run(); });
  run();
})();
