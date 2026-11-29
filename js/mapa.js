/* Planta da feira e cálculo da rota.
   A geometria vem de data/evento.json ("mapa"): cada espaço é uma faixa com três fileiras de
   estandes (R em cima, M no meio, L embaixo) e dois corredores entre elas. O visitante entra
   pela esquerda do primeiro espaço e sai pela direita do último. */
import { esc, pad } from './util.js';

const ALTURA = 405;                       // altura de cada espaço no desenho
const X = y => 20 + (y - 270) * 0.432;    // converte a coordenada da planta em x do desenho
const FILEIRA = { R: [50, 108], M: [141, 245], L: [278, 336], MR: [50, 245] };
const A2 = 124, A1 = 261, MEIO = 193;     // corredor de cima, de baixo e linha de entrada
const CORREDORES = { R: [A2], L: [A1], M: [A2, A1], MR: [A1, A2] };
const FIM = 1935, INICIO = 270;

export function criarMapa(evento) {
  const espacos = evento.espacos.map(e => e.id);
  const BY = Object.fromEntries(espacos.map((s, i) => [s, i * ALTURA]));
  const GAP = evento.mapa.passagens;
  const ED = evento.editorasPorEstande;
  const nomeEsp = Object.fromEntries(evento.espacos.map(e => [e.id, e.nome]));

  /* posição de um estande: [espaço, y no centro, corredores de onde se alcança] */
  const posicoes = {};
  for (const [s, f, lista] of evento.mapa.fileiras)
    for (const [id, y0, y1] of lista) posicoes[id] = { s, y: Math.round((y0 + y1) / 2), al: CORREDORES[f], f, y0, y1 };

  const altura = (espacos.length - 1) * ALTURA + 385;

  function desenhar(svg) {
    svg.setAttribute('viewBox', `0 0 760 ${altura}`);
    let g = '';
    espacos.forEach((s, i) => {
      const y = BY[s], x0 = X(INICIO), x1 = X(FIM);
      g += `<rect x="${x0}" y="${y + 36}" width="${x1 - x0}" height="312" rx="10" style="fill:var(--floor)"/>`;
      g += `<text x="${x0}" y="${y + 26}" font-family="Archivo" font-weight="800" font-size="24" style="fill:var(--c-${s})">${esc(nomeEsp[s].toUpperCase())}</text>`;
      if (i < espacos.length - 1) g += `<text x="${x0}" y="${y + 372}" font-size="15" style="fill:var(--soft)">↓ segue para o ${esc(nomeEsp[espacos[i + 1]])}</text>`;
    });
    g += `<text x="6" y="${BY[espacos[0]] + MEIO - 12}" font-size="14" font-weight="600" style="fill:var(--ink)">${esc(evento.mapa.entrada || 'Entrada')}</text>`;
    for (const [id, p] of Object.entries(posicoes)) {
      const [a, b] = FILEIRA[p.f], x = X(p.y0), w = X(p.y1) - x, yo = BY[p.s], nome = ED[id] || '';
      g += `<g class="st" data-i="${id}" data-s="${p.s}" tabindex="0" role="button" aria-label="Estande ${id}: ${esc(nome)}"><title>Estande ${pad(id)}: ${esc(nome)}</title>`
        + `<rect x="${x}" y="${a + yo}" width="${w}" height="${b - a}" rx="4"/>`
        + `<text x="${x + w / 2}" y="${(a + b) / 2 + yo + 8}" text-anchor="middle" font-family="Archivo" font-weight="800">${pad(id)}</text></g>`;
    }
    const ult = BY[espacos[espacos.length - 1]];
    g += `<text x="752" y="${ult + 372}" text-anchor="end" font-size="14" font-weight="600" style="fill:var(--ink)">${esc(evento.mapa.saida || 'Saída →')}</text>`;
    g += '<g id="route"></g>';
    svg.innerHTML = g;
  }

  /* Liga a entrada às paradas, na ordem dada, e segue até a saída.
     paradas: lista de números de estande já em ordem de visita. */
  function rota(paradas) {
    const pts = [[2, BY[espacos[0]] + MEIO]], marcas = [];
    let s = espacos[0], y = 400, Y = MEIO;
    const vai = (ns, ny, nY) => { pts.push([X(ny), BY[ns] + nY]); s = ns; y = ny; Y = nY; };
    const muda = (destino, al) => {
      const ns = espacos[espacos.indexOf(s) + 1];
      if (Y === MEIO) vai(s, y, A2);
      vai(s, FIM, Y);
      const tY = (ns === destino && al && !al.includes(Y)) ? al[0] : Y;
      const linha = BY[s] + 382;
      pts.push([748, BY[s] + Y], [748, linha], [8, linha], [8, BY[ns] + tY]);
      s = ns; y = INICIO; Y = tY; vai(ns, INICIO, tY);
    };
    vai(s, 400, MEIO);
    for (const id of paradas) {
      const p = posicoes[id];
      while (s !== p.s) muda(p.s, p.al);
      if (Y === MEIO) { Y = p.al[0]; vai(s, y, Y); }
      if (!p.al.includes(Y)) {
        const tY = p.al[0];
        let melhor = GAP[s][0], md = 1e9;
        for (const gp of GAP[s]) { const d = Math.abs(y - gp) + Math.abs(gp - p.y); if (d < md) { md = d; melhor = gp; } }
        vai(s, melhor, Y); vai(s, melhor, tY);
      }
      vai(s, p.y, Y);
      marcas.push([id, pts[pts.length - 1]]);
    }
    if (Y === MEIO) vai(s, y, A1);
    while (s !== espacos[espacos.length - 1]) muda(null, null);
    vai(s, FIM, Y);
    pts.push([758, BY[s] + Y]);
    return { pts, marcas };
  }

  /* ordena estandes na ordem natural de caminhada: espaço a espaço, da esquerda para a direita */
  const ordenar = ids => [...ids].filter(id => posicoes[id]).sort((a, b) =>
    espacos.indexOf(posicoes[a].s) - espacos.indexOf(posicoes[b].s) || posicoes[a].y - posicoes[b].y);

  return { desenhar, rota, ordenar, posicoes, espacoDe: id => posicoes[id] && posicoes[id].s };
}
