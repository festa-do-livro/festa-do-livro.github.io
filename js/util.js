/* Funções pequenas usadas por todos os módulos. */
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const brl = v => v == null ? 'Sem preço' : 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = v => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%';
export const nrm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const pad = n => String(n).padStart(2, '0');
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/* Cor que pode ter uma versão clara e outra escura: "#abc" ou ["#claro", "#escuro"]. */
export const cor = c => Array.isArray(c) ? `light-dark(${c[0]},${c[1]})` : c;
