const api = globalThis.browser ?? globalThis.chrome;
const $ = (id) => document.getElementById(id);

const read = () => ({
  query: $('query').value.trim(),
  location: $('location').value.trim(),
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

(async () => {
  const { cfg = {}, state } = await api.storage.local.get(['cfg', 'state']);
  $('query').value = cfg.query || '';
  $('location').value = cfg.location || '';
  $('note').value = cfg.note || '';
  $('otw').checked = !!cfg.onlyOpenToWork;
  $('limitType').value = cfg.limitType || 'unlimited';
  $('limitValue').value = cfg.limitValue || 10;
  $('timeUnit').value = cfg.timeUnit || 'minutes';
  count();
  toggle();
  render(state);
})();

const sync = () => { count(); toggle(); api.storage.local.set({ cfg: read() }); };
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
