/* Lista do visitante, guardada só no aparelho (localStorage).
   Estado: livros (o que está na lista), marcas (c = comprado, i = ignorado) e favoritos. */
import { nrm } from './util.js';

const VERSAO = 1;

export function criarLoja(chave) {
  const vazio = () => ({ v: VERSAO, livros: [], marcas: {}, favs: [] });
  let estado = vazio();
  try {
    const salvo = JSON.parse(localStorage.getItem(chave) || 'null');
    if (salvo && Array.isArray(salvo.livros)) estado = limpar(salvo);
  } catch (e) { /* sem armazenamento: a lista vale só nesta aba */ }

  const ouvintes = new Set();
  const gravar = () => {
    try { localStorage.setItem(chave, JSON.stringify(estado)); } catch (e) { }
    ouvintes.forEach(f => f());
  };

  return {
    get livros() { return estado.livros; },
    marca: id => estado.marcas[id] || '',
    favorito: id => estado.favs.includes(id),
    tem: id => estado.livros.some(l => l.id === id),
    aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f); },

    adicionar(livro) {
      if (estado.livros.some(l => l.id === livro.id)) return;
      estado.livros.push(livro); gravar();
    },
    remover(id) {
      estado.livros = estado.livros.filter(l => l.id !== id);
      delete estado.marcas[id];
      estado.favs = estado.favs.filter(f => f !== id);
      gravar();
    },
    marcar(id, v) { if (v) estado.marcas[id] = v; else delete estado.marcas[id]; gravar(); },
    alternarFavorito(id) {
      estado.favs = estado.favs.includes(id) ? estado.favs.filter(f => f !== id) : [...estado.favs, id];
      gravar();
    },
    limparMarcas() { estado.marcas = {}; gravar(); },
    apagarTudo() { estado = vazio(); gravar(); },

    exportar() { return JSON.stringify({ ...estado, salvoEm: new Date().toISOString() }, null, 1); },
    importar(texto) { estado = limpar(JSON.parse(texto)); gravar(); return estado.livros.length; },
    substituir(novo) { estado = limpar(novo); gravar(); },
  };
}

/* Aceita só o formato esperado: dados de arquivo importado nunca viram código nem HTML. */
function limpar(d) {
  const txt = (v, n) => String(v ?? '').slice(0, n);
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : null);
  const livros = [];
  const ids = new Set();
  for (const l of Array.isArray(d.livros) ? d.livros.slice(0, 2000) : []) {
    if (!l || typeof l.t !== 'string') continue;
    const id = txt(l.id || idDoLivro(l), 200);
    if (ids.has(id)) continue;
    ids.add(id);
    livros.push({ id, t: txt(l.t, 300), a: txt(l.a, 300), p: txt(l.p, 120), isbn: txt(l.isbn, 20),
      pr: num(l.pr), pc: num(l.pc), e: Number.isInteger(l.e) && l.e > 0 && l.e < 1000 ? l.e : 0 });
  }
  const marcas = {};
  for (const [k, v] of Object.entries(d.marcas || {})) if (ids.has(k) && (v === 'c' || v === 'i')) marcas[k] = v;
  const favs = (Array.isArray(d.favs) ? d.favs : []).filter(f => ids.has(f));
  return { v: VERSAO, livros, marcas, favs };
}

export const idDoLivro = l => l.isbn ? 'isbn-' + String(l.isbn).replace(/[^0-9Xx]/g, '')
  : 't-' + nrm(l.t + '-' + l.p).replace(/[^a-z0-9]+/g, '-').slice(0, 150);
