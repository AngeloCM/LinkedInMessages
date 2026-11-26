const api = globalThis.browser ?? globalThis.chrome;
const $ = (id) => document.getElementById(id);
const MAX = 10;
const LISTS = {
  queries: { count: 'qCount', first: 'Software Engineer', label: 'Cargo' },
  locations: { count: 'lCount', first: 'United States', label: 'Localidade' }
};

const list = (id) => [...document.querySelectorAll(`#${id} input`)].map((i) => i.value.trim());
const build = (id, n, vals) => {
  const { first, label } = LISTS[id];
  $(id).replaceChildren(...Array.from({ length: n }, (_, i) => {
    const e = document.createElement('input');
    e.type = 'text';
    e.placeholder = i ? `${label} ${i + 1}` : first;
    e.value = vals[i] || '';
    return e;
  }));
};
const resize = (id, vals = list(id)) => {
  const c = $(LISTS[id].count);
  const n = Math.min(MAX, Math.max(1, +c.value || 1));
  c.value = n;
  build(id, n, vals);
};

const read = () => ({
  queries: list('queries'),
  locations: list('locations'),
  note: $('note').value,
  onlyOpenToWork: $('otw').checked,
  limitType: $('limitType').value,
  limitValue: +$('limitValue').value || 0,
  timeUnit: $('timeUnit').value
});
const count = () => {
  const n = $('note').value.length;
  $('cnt').textContent = `${n}/300 (grátis: 200)`;
  $('cnt').classList.toggle('over', n > 200);
};
const toggle = () => {
  const t = $('limitType').value;
  $('limitValue').hidden = t === 'unlimited';
  $('timeUnit').hidden = t !== 'time';
};
const render = (s) => {
  $('st').textContent = s?.status || 'Parado';
  $('go').disabled = !!s?.running;
  $('stop').disabled = !s?.running;
};
const sync = () => { count(); toggle(); api.storage.local.set({ cfg: read() }); };

(async () => {
  const { cfg = {}, state } = await api.storage.local.get(['cfg', 'state']);
  const qs = cfg.queries ?? (cfg.query ? [cfg.query] : []);
  const ls = cfg.locations ?? (cfg.location ? [cfg.location] : []);
  $('qCount').value = Math.max(1, qs.length);
  $('lCount').value = Math.max(1, ls.length);
  build('queries', Math.min(MAX, Math.max(1, qs.length)), qs);
  build('locations', Math.min(MAX, Math.max(1, ls.length)), ls);
  $('note').value = cfg.note || '';
  $('otw').checked = !!cfg.onlyOpenToWork;
  $('limitType').value = cfg.limitType || 'unlimited';
  $('limitValue').value = cfg.limitValue || 10;
  $('timeUnit').value = cfg.timeUnit || 'minutes';
  count();
  toggle();
  render(state);
})();

$('qCount').onchange = () => { resize('queries'); sync(); };
$('lCount').onchange = () => { resize('locations'); sync(); };
document.addEventListener('input', sync);
document.addEventListener('change', sync);

$('go').onclick = () => {
  const cfg = read();
  if (!cfg.note.trim()) return ($('st').textContent = 'Escreva a nota do convite');
  if (cfg.limitType !== 'unlimited' && cfg.limitValue <= 0) return ($('st').textContent = 'Informe o valor do limite');
  api.runtime.sendMessage({ type: 'start', cfg });
};

$('stop').onclick = async () => {
  const { state = {} } = await api.storage.local.get('state');
  api.storage.local.set({ state: { ...state, running: false, status: `Parado | Enviados: ${state.sent || 0}` } });
};

api.storage.onChanged.addListener((c) => c.state && render(c.state.newValue));
