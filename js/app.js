/* Rota na Festa do Livro: monta a lista, desenha a rota e cuida da interface. */
import { esc, brl, nrm, pad, plural, cor } from './util.js';
import { criarLoja, idDoLivro } from './store.js';
import { criarMapa } from './mapa.js';
import { renderAnalises } from './analises.js';

const $ = id => document.getElementById(id);
/* títulos que vêm todos em maiúsculas no catálogo ficam mais legíveis assim */
const titulo = t => (t === t.toUpperCase() && /[A-ZÀ-Ý]/.test(t)) ? t.charAt(0) + t.slice(1).toLowerCase() : t;

const evento = await fetch('data/evento.json').then(r => r.json());
const ED = evento.editorasPorEstande;
const ESP = evento.espacos;
const NOME = Object.fromEntries(ESP.map(e => [e.id, e.nome]));
const loja = criarLoja('rota-festa-livro:' + evento.api.flag);
const mapa = criarMapa(evento);

/* ---------- identidade do evento ---------- */
document.title = 'Rota na ' + evento.nomeCurto;
$('titulo').textContent = evento.nome;
for (const e of ESP) {
  document.documentElement.style.setProperty('--c-' + e.id, cor(e.cor));
  document.documentElement.style.setProperty('--l-' + e.id, cor(e.corClara));
}
const dataCat = new Date(evento.catalogoConsultadoEm + 'T12:00:00').toLocaleDateString('pt-BR');
$('legend').innerHTML = `<span><i style="background:var(--route)"></i>Rota e ordem das paradas</span><span>${ESP.map(e => `<i style="background:var(--c-${e.id})"></i>`).join('')}Estandes com seus livros</span><span><i style="background:var(--l-${ESP[ESP.length - 1].id})"></i>Outros estandes</span><span>Toque ou passe o mouse num estande para ver as editoras</span>`;
$('nota').textContent = `Preços com desconto do catálogo oficial da feira, consultado em ${dataCat}. "Sem preço" quer dizer que a editora não informou o valor. A ★ marca seus favoritos. A lista fica salva só neste aparelho: use "Lista ▾" para guardar uma cópia ou abri-la em outro aparelho.`;
$('rodape').innerHTML = `Projeto independente e de código aberto, feito por visitantes para visitantes. Dados do <a href="${esc(evento.site)}" target="_blank" rel="noopener">catálogo oficial da ${esc(evento.nomeCurto)}</a>. Confirme preços e estandes no local.`;
mapa.desenhar($('map'));

/* ---------- catálogo (carregado só quando a busca abre) ---------- */
let CAT = null, catP = null;
function carregarCatalogo() {
  if (CAT) return Promise.resolve(CAT);
  if (!catP) catP = fetch('data/catalogo.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    CAT = d.livros.map(r => {
      const l = { t: String(r[0] || ''), a: String(r[1] || ''), p: String(d.editoras[r[2]] || ''), isbn: String(r[3] || ''),
        pc: typeof r[4] === 'number' ? r[4] : null, pr: typeof r[5] === 'number' ? r[5] : null, e: d.estandeDaEditora[r[2]] || 0 };
      l.id = idDoLivro(l); l.k = nrm(l.t + ' ' + l.a + ' ' + l.p + ' ' + l.isbn); l.nt = nrm(l.t);
      return l;
    });
    return CAT;
  }).catch(e => { catP = null; throw e; });
  return catP;
}

/* ---------- estado derivado ---------- */
let soFav = false;
const vis = l => !soFav || loja.favorito(l.id);
const marca = l => loja.marca(l.id);

function paradas() {
  const por = new Map();
  for (const l of loja.livros) {
    const e = mapa.posicoes[l.e] ? l.e : 0;
    if (!por.has(e)) por.set(e, []);
    por.get(e).push(l);
  }
  const lista = mapa.ordenar([...por.keys()].filter(Boolean)).map(e => ({ e, s: mapa.espacoDe(e), livros: por.get(e) }));
  if (por.has(0)) lista.push({ e: 0, s: null, livros: por.get(0) });
  return lista;
}
const visiveis = p => p.livros.filter(vis);
const naRota = p => p.e && visiveis(p).some(l => !marca(l));
const tudoIgnorado = p => { const v = visiveis(p); return v.length > 0 && v.every(l => marca(l) === 'i'); };
const concluida = p => { const v = visiveis(p); return v.length > 0 && v.every(l => marca(l)); };

/* ---------- desenho da lista ---------- */
const box = $('stops');
let P = [];
function render() {
  P = paradas();
  let n = 0;
  const nums = P.map(p => naRota(p) ? ++n : 0);
  $('boasVindas').innerHTML = '';
  if (!loja.livros.length) {
    box.innerHTML = '';
    $('boasVindas').innerHTML = `<div class="welcome"><h3>Monte sua lista para a feira</h3><ol><li>Toque na lupa e busque livros por título, autor, editora ou ISBN.</li><li>Adicione os que quer comprar: o app mostra em qual estande cada um está.</li><li>Siga a rota numerada no mapa e marque o que comprou.</li></ol><div class="row"><button class="primary" data-acao="buscar">Buscar um livro</button><button class="ghost" data-acao="exemplo">Ver um exemplo</button></div></div>`;
  } else {
    box.innerHTML = P.map((p, k) => {
      const ls = visiveis(p);
      if (!ls.length) return '';
      const fora = tudoIgnorado(p), feito = concluida(p);
      const eds = [...new Set(ls.map(l => l.p))].join(', ');
      return `<article class="stop${fora ? ' out' : feito ? ' done' : ''}" style="--c:${p.s ? `var(--c-${p.s})` : 'var(--soft)'}"><div class="sh"><span class="num">${fora || !p.e ? '–' : feito ? '✓' : nums[k]}</span><div><h3>${esc(eds)}</h3><small>${p.e ? `Estande ${pad(p.e)} · ${esc(NOME[p.s])}` : 'Estande não identificado: confirme no balcão de informações'}${fora ? ' · <b>fora da rota</b>' : feito ? ' · <b>concluído, fora da rota</b>' : ''}</small></div></div><ul>${ls.map(linha).join('')}</ul></article>`;
    }).join('');
    if (soFav && !box.innerHTML.trim()) box.innerHTML = '<p class="empty">Nenhum favorito ainda. Toque na ☆ ao lado de um livro para favoritá-lo.</p>';
  }
  resumo(); desenharRota(nums);
  if (!$('vAna').hidden) analises();
}
function linha(l) {
  const m = marca(l), fav = loja.favorito(l.id);
  return `<li class="${m}" data-bid="${esc(l.id)}"><label><input type="checkbox" data-id="${esc(l.id)}"${m === 'c' ? ' checked' : ''} aria-label="Comprado"><span class="t">${esc(titulo(l.t))}<span class="au">${esc([l.a, l.p].filter(Boolean).join(' · '))}</span>${m === 'i' ? '<span class="tag">ignorado</span>' : ''}</span><span class="p">${brl(l.pr)}${l.pc && l.pc !== l.pr ? `<s class="pc">${brl(l.pc)}</s>` : ''}</span></label>`
    + `<button class="fav" data-fav="${esc(l.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Tirar dos favoritos' : 'Favoritar'}">${fav ? '★' : '☆'}</button>`
    + `<button class="ign" data-ign="${esc(l.id)}" aria-pressed="${m === 'i'}">${m === 'i' ? 'Desfazer' : 'Ignorar'}</button>`
    + `<button class="rm" data-rm="${esc(l.id)}">Remover</button></li>`;
}

function resumo() {
  let prev = 0, gasto = 0, nL = 0, nC = 0, nI = 0;
  for (const l of loja.livros) {
    const m = marca(l);
    if (m === 'i') { nI++; continue; }
    nL++; prev += l.pr || 0;
    if (m === 'c') { nC++; gasto += l.pr || 0; }
  }
  const comPos = P.filter(p => p.e), ativos = comPos.filter(p => !(p.livros.length && p.livros.every(l => marca(l) === 'i')));
  const vistos = ativos.filter(p => p.livros.every(l => marca(l))).length;
  $('stats').innerHTML = `<div class="tile t"><div class="lab">Previsto</div><b>${brl(prev)}</b><div class="sub">em ${plural(nL, 'livro', 'livros')}${nI ? `<br>${plural(nI, 'ignorado', 'ignorados')}, fora da conta` : ''}</div></div>`
    + `<div class="tile g"><div class="lab">Já gasto</div><b>${brl(gasto)}</b><div class="sub">${plural(nC, 'livro comprado', 'livros comprados')}</div></div>`
    + `<div class="tile t"><div class="lab">Falta gastar</div><b>${brl(prev - gasto)}</b><div class="sub">${plural(nL - nC, 'livro a comprar', 'livros a comprar')}</div></div>`
    + `<div class="tile"><div class="lab">Estandes</div><b>${vistos} de ${ativos.length}</b><div class="sub">já visitados na rota${comPos.length - ativos.length ? `<br>${comPos.length - ativos.length} fora da rota` : ''}</div></div>`;
  $('prog').innerHTML = loja.livros.length ? `<span class="count"><span><b>${nC}</b> comprados (${brl(gasto)})</span><span><b>${nI}</b> ignorados</span><span><b>${nL - nC}</b> faltando (${brl(prev - gasto)})</span></span>` : '';
}

function desenharRota(nums) {
  const ativos = P.filter((p, k) => nums[k]).map(p => p.e);
  const R = mapa.rota(ativos);
  let g = !ativos.length ? '' : `<polyline class="routeLine" points="${R.pts.map(p => p.join(',')).join(' ')}" style="fill:none;stroke:var(--route);stroke-width:5;stroke-linejoin:round;stroke-linecap:round"/>`;
  R.marcas.forEach(([, [x, y]], q) => {
    g += `<g class="mk"><circle cx="${x}" cy="${y}" r="13" style="fill:var(--route);stroke:var(--card);stroke-width:3"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="14" fill="#fff">${q + 1}</text></g>`;
  });
  $('route').innerHTML = g;
  document.querySelectorAll('#map .st').forEach(el => {
    const id = +el.dataset.i, s = el.dataset.s, p = P.find(z => z.e === id);
    const on = !!p && visiveis(p).length > 0 && !tudoIgnorado(p), feito = on && concluida(p);
    const r = el.querySelector('rect'), t = el.querySelector('text');
    r.style.fill = on ? `var(--c-${s})` : `var(--l-${s})`;
    r.style.stroke = on ? 'var(--ink)' : 'none'; r.style.strokeWidth = on ? '2px' : '0';
    t.style.fill = on ? '#fff' : 'var(--soft)'; t.setAttribute('font-size', on ? 23 : 16);
    el.style.opacity = feito ? .3 : 1;
  });
}

/* ---------- ações na lista ---------- */
box.addEventListener('change', e => { const id = e.target.dataset.id; if (id) loja.marcar(id, e.target.checked ? 'c' : null); });
$('boasVindas').addEventListener('click', e => {
  const a = e.target.closest('[data-acao]');
  if (a) { if (a.dataset.acao === 'buscar') abrirBusca(true); else carregarExemplo(); }
});
box.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (f) { loja.alternarFavorito(f.dataset.fav); return; }
  const i = e.target.closest('[data-ign]'); if (i) { const id = i.dataset.ign; loja.marcar(id, loja.marca(id) === 'i' ? null : 'i'); return; }
  const r = e.target.closest('[data-rm]');
  if (r) {
    const l = loja.livros.find(x => x.id === r.dataset.rm); if (!l) return;
    confirmar('Remover este livro da lista?', `"${titulo(l.t)}" sai da sua lista${l.pr ? ` e ${brl(l.pr)} saem da conta` : ''}. Para trazê-lo de volta, busque o livro e adicione de novo.`, 'Sim, remover', () => loja.remover(l.id));
  }
});
$('favF').addEventListener('click', e => { soFav = !soFav; e.currentTarget.setAttribute('aria-pressed', soFav); e.currentTarget.textContent = (soFav ? '★' : '☆') + ' Favoritos'; render(); });
$('reset').addEventListener('click', () => {
  const ms = loja.livros.map(marca).filter(Boolean); if (!ms.length) { aviso('Nenhum livro marcado ainda.'); return; }
  const c = ms.filter(m => m === 'c').length, i = ms.length - c;
  confirmar('Limpar todas as marcações?', `Isso desmarca ${plural(c, 'livro comprado', 'livros comprados')} e ${plural(i, 'livro ignorado', 'livros ignorados')}. A lista continua. Não dá para desfazer.`, 'Sim, limpar', () => loja.limparMarcas());
});

/* menu "Lista": cópia de segurança, exemplo e apagar */
const menu = $('mais');
$('exp').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([loja.exportar()], { type: 'application/json' }));
  a.download = 'minha-lista-festa-do-livro.json'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); menu.open = false; aviso('Cópia da lista salva.');
});
$('imp').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; menu.open = false; if (!f) return;
  try { const n = loja.importar(await f.text()); aviso(`Lista aberta: ${plural(n, 'livro', 'livros')}.`); }
  catch (err) { aviso('Esse arquivo não parece uma lista deste app.'); }
});
$('demo').addEventListener('click', () => { menu.open = false; carregarExemplo(); });
$('apagar').addEventListener('click', () => {
  menu.open = false; if (!loja.livros.length) return;
  confirmar('Apagar a lista inteira?', `Os ${loja.livros.length} livros, as marcações e os favoritos saem deste aparelho. Se quiser, salve uma cópia antes.`, 'Sim, apagar', () => loja.apagarTudo());
});
document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
async function carregarExemplo() {
  const go = async () => {
    const d = await fetch('data/exemplo.json').then(r => r.json());
    loja.substituir({ livros: d.livros, marcas: {}, favs: [] }); aviso('Lista de exemplo carregada.');
  };
  if (loja.livros.length) confirmar('Trocar pela lista de exemplo?', 'A sua lista atual sai deste aparelho. Se quiser, salve uma cópia antes.', 'Sim, trocar', go); else go();
}

/* ---------- diálogo e aviso ---------- */
const dlg = $('dlg'); let acaoDlg = null;
function confirmar(t, txt, sim, f) {
  $('dTitle').textContent = t; $('dText').textContent = txt; $('dYes').textContent = sim; acaoDlg = f;
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}
const fechar = () => { acaoDlg = null; if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
$('dNo').addEventListener('click', fechar);
$('dYes').addEventListener('click', () => { const f = acaoDlg; fechar(); if (f) f(); });
dlg.addEventListener('click', e => { if (e.target === dlg) fechar(); });
let tAviso = null;
function aviso(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => el.hidden = true, 2600); }

/* ---------- dica sobre os estandes do mapa ---------- */
const tip = $('tip'), mb = $('mapbox'), svg = $('map'); let tipDe = null;
function mostrarDica(g, cx, cy) {
  const id = +g.dataset.i, k = P.findIndex(p => p.e === id); let extra = '';
  if (k >= 0) {
    const p = P[k];
    if (!visiveis(p).length) extra = 'Sem livros no filtro atual';
    else if (tudoIgnorado(p)) extra = 'Fora da rota: todos os livros foram ignorados';
    else if (concluida(p)) extra = 'Concluído: todos os livros comprados ou ignorados';
    else { let q = 0; for (let z = 0; z <= k; z++) if (naRota(P[z])) q++; extra = `Parada ${q} da rota · ${plural(visiveis(p).filter(l => !marca(l)).length, 'livro a ver', 'livros a ver')}`; }
  }
  tip.innerHTML = `<b>Estande ${pad(id)}</b>${esc(ED[id] || '')}${extra ? `<span class="rt">${esc(extra)}</span>` : ''}`; tip.hidden = false;
  document.querySelectorAll('.st.hl').forEach(e => e.classList.remove('hl')); g.classList.add('hl'); tipDe = g;
  const r = mb.getBoundingClientRect();
  if (cx == null) { const gr = g.getBoundingClientRect(); cx = gr.left + gr.width / 2; cy = gr.top; }
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = cx - r.left - tw / 2, y = cy - r.top - th - 12;
  x = Math.max(8, Math.min(x, r.width - tw - 8)); if (y < 4) y = cy - r.top + 18;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
function esconderDica() { tip.hidden = true; tipDe = null; document.querySelectorAll('.st.hl').forEach(e => e.classList.remove('hl')); }
svg.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const g = e.target.closest('.st'); if (g) mostrarDica(g, e.clientX, e.clientY); else if (tipDe) esconderDica(); });
svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') esconderDica(); });
svg.addEventListener('click', e => { const g = e.target.closest('.st'); if (!g) { esconderDica(); return; } if (tipDe === g && e.pointerType !== 'mouse') esconderDica(); else mostrarDica(g, e.clientX, e.clientY); });
svg.addEventListener('keydown', e => { const g = e.target.closest('.st'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); mostrarDica(g); } });
$('mapScroll').addEventListener('scroll', esconderDica, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tipDe) esconderDica(); });

/* ---------- busca ---------- */
const qEl = $('q'), resEl = $('results'), hint = $('shint'), sBtn = $('sBtn'), sPanel = $('sPanel');
let ultimos = [];
function buscar() {
  const q = nrm(qEl.value).trim();
  if (q.length < 2) { resEl.innerHTML = ''; ultimos = []; return; }
  const termos = q.split(/\s+/);
  const meus = loja.livros.filter(l => { const k = nrm(l.t + ' ' + l.a + ' ' + l.p + ' ' + l.isbn); return termos.every(t => k.includes(t)); }).slice(0, 15);
  let html = '';
  if (meus.length) html += '<li class="rh">Na sua lista</li>' + meus.map(l => { const m = marca(l); return `<li><span class="rt"><b>${esc(titulo(l.t))}</b><small>${esc(l.a || 'Autor não informado')} · ${esc(l.p)} · ${l.e ? 'estande ' + pad(l.e) : 'estande não identificado'}</small>${m ? `<small><span class="tag">${m === 'c' ? 'comprado' : 'ignorado'}</span></small>` : ''}</span><span class="p">${brl(l.pr)}</span><button class="addb go" data-goto="${esc(l.id)}">Ver na lista</button></li>`; }).join('');
  ultimos = [];
  if (CAT) {
    const hits = [];
    for (const r of CAT) if (termos.every(t => r.k.includes(t))) { hits.push(r); if (hits.length >= 3000) break; }
    const sc = r => r.nt === q ? 0 : r.nt.startsWith(q) ? 1 : r.nt.includes(q) ? 2 : termos.every(t => r.nt.includes(t)) ? 3 : 4;
    hits.sort((a, b) => sc(a) - sc(b) || a.nt.length - b.nt.length);
    ultimos = hits.slice(0, 50);
    if (ultimos.length) html += '<li class="rh">No catálogo da feira</li>' + ultimos.map((r, n) => { const tem = loja.tem(r.id); return `<li><span class="rt"><b>${esc(titulo(r.t))}</b><small>${esc(r.a || 'Autor não informado')} · ${esc(r.p)} · ${r.e ? 'estande ' + pad(r.e) : 'estande não identificado'}</small></span><span class="p">${brl(r.pr)}</span><button class="addb" data-add="${n}" aria-pressed="${tem}">${tem ? '✓ Na lista' : '+ Adicionar'}</button></li>`; }).join('');
  } else html += '<li class="ask">Carregando o catálogo da feira…</li>';
  resEl.innerHTML = html || '<li class="ask">Nenhum livro encontrado.</li>';
}
let qT = null; qEl.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(buscar, 160); });
function abrirBusca(abrir) {
  sPanel.hidden = !abrir; sBtn.setAttribute('aria-expanded', abrir); sBtn.setAttribute('aria-label', abrir ? 'Fechar busca' : 'Buscar livros');
  if (abrir) {
    if (!CAT) { hint.textContent = 'Carregando o catálogo da feira…'; carregarCatalogo().then(c => { hint.textContent = `${c.length.toLocaleString('pt-BR')} livros no catálogo de ${dataCat}.`; buscar(); }).catch(() => { hint.textContent = 'Não consegui carregar o catálogo. Confira a conexão e abra a busca de novo.'; }); }
    buscar(); setTimeout(() => qEl.focus(), 30);
  }
}
sBtn.addEventListener('click', () => abrirBusca(sPanel.hidden));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sPanel.hidden) { abrirBusca(false); sBtn.focus(); } });
resEl.addEventListener('click', e => {
  const g = e.target.closest('[data-goto]'); if (g) { irPara(g.dataset.goto); return; }
  const b = e.target.closest('[data-add]'); if (!b) return;
  const r = ultimos[+b.dataset.add]; if (!r) return;
  if (loja.tem(r.id)) loja.remover(r.id);
  else { loja.adicionar({ id: r.id, t: r.t, a: r.a, p: r.p, isbn: r.isbn, pr: r.pr, pc: r.pc, e: r.e }); aviso(r.e ? `Adicionado: estande ${pad(r.e)}.` : 'Adicionado. Estande não identificado.'); }
  buscar();
});
function irPara(id) {
  abrirBusca(false); mostrarAba('rota');
  if (soFav && !loja.favorito(id)) $('favF').click();
  const el = [...box.querySelectorAll('li[data-bid]')].find(l => l.dataset.bid === id); if (!el) return;
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600);
}

/* ---------- barra do topo ---------- */
const topbar = $('topbar');
let compacta = false;
/* margem entre ligar e desligar evita que a barra fique trocando de tamanho sem parar */
const aoRolar = () => { const c = compacta ? scrollY > 8 : scrollY > 72; if (c !== compacta) { compacta = c; topbar.classList.toggle('compact', c); } };
addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
const altura = () => document.documentElement.style.setProperty('--hh', topbar.querySelector('.tb-in').offsetHeight + 'px');
new ResizeObserver(altura).observe(topbar); altura();

/* ---------- abas ---------- */
const abas = [...document.querySelectorAll('.tabs button')];
function analises() {
  const eds = {};
  for (const l of loja.livros) (eds[l.e] = eds[l.e] || new Set()).add(l.p);
  const rows = loja.livros.map(l => ({ id: l.id, t: titulo(l.t), a: l.a, pr: l.pr, pc: l.pc, st: marca(l), fav: loja.favorito(l.id),
    stand: l.e ? [...eds[l.e]].join(', ') : 'Estande não identificado', isl: mapa.posicoes[l.e] ? l.e : 0, sp: mapa.espacoDe(l.e) }));
  renderAnalises($('ana'), rows, ESP);
}
function mostrarAba(t) {
  const ana = t === 'analises';
  $('vRota').hidden = ana; $('vAna').hidden = !ana;
  abas.forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  if (ana) analises();
  try { if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); } catch (e) { }
}
abas.forEach(b => b.addEventListener('click', () => { mostrarAba(b.dataset.tab); scrollTo(0, 0); }));
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'analises' || h === 'rota') mostrarAba(h); });

/* ---------- início ---------- */
loja.aoMudar(render);
addEventListener('storage', e => { if (e.key && e.key.startsWith('rota-festa-livro:')) location.reload(); });
render();
if (location.hash === '#analises') mostrarAba('analises');
/* funciona sem internet depois da primeira visita */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
