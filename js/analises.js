/* Aba de análises: gráficos feitos em HTML e SVG, calculados no aparelho. */
import { esc, brl, pct as pctF, pad } from './util.js';
const STL = { c: 'Comprado', i: 'Ignorado', '': 'A comprar' };
function hbar(label, segs, max, val) {
  const w = s => max > 0 ? Math.max(0, s.v / max * 100) : 0;
  return `<div class="hb"><span class="hl" title="${esc(label)}">${esc(label)}</span><span class="tr">${segs.map(s => `<i style="width:${w(s).toFixed(2)}%;background:${s.c}"></i>`).join('')}</span><span class="v">${val}</span></div>`;
}
export function renderAnalises(aBox,R,ESP){const A=R.filter(r=>r.st!=='i');const NAME=Object.fromEntries(ESP.map(e=>[e.id,e.nome]));
 if(!R.length){aBox.innerHTML='<p class="empty">A lista está vazia. Adicione livros pela busca para ver as análises.</p>';return}
 const sum=(a,f)=>a.reduce((s,r)=>s+(f(r)||0),0);
 const tot=sum(A,r=>r.pr),bought=A.filter(r=>r.st==='c'),spent=sum(bought,r=>r.pr),noP=A.filter(r=>r.pr==null).length;
 const dis=A.filter(r=>r.pr!=null&&r.pc!=null&&r.pc>r.pr),save=sum(dis,r=>r.pc-r.pr),capa=sum(dis,r=>r.pc);
 const nR=R.filter(r=>r.w==='r').length,nN=R.length-nR,ign=R.length-A.length;
 const kpi=`<div class="tiles"><div class="tile t"><div class="lab">Livros na lista</div><b>${R.length}</b><div class="sub">${ign?`${ign} ${ign===1?'ignorado':'ignorados'}`:'nenhum ignorado'}</div></div>
 <div class="tile t"><div class="lab">Orçamento previsto</div><b>${brl(tot)}</b><div class="sub">sem os ignorados${noP?`<br>${noP} ${noP===1?'livro':'livros'} sem preço no catálogo`:''}</div></div>
 <div class="tile g"><div class="lab">Economia na feira</div><b>${brl(save)}</b><div class="sub">${capa?`${pctF(save/capa)} abaixo do preço de capa`:'sem preço de capa para comparar'}<br>em ${dis.length} ${dis.length===1?'livro':'livros'} com os dois preços</div></div>
 <div class="tile t"><div class="lab">Já comprado</div><b>${bought.length} de ${A.length}</b><div class="sub">${brl(spent)} gastos · falta ${brl(tot-spent)}</div><div class="pb" role="progressbar" aria-valuemin="0" aria-valuemax="${A.length}" aria-valuenow="${bought.length}"><i style="width:${A.length?bought.length/A.length*100:0}%"></i></div></div></div>`;
 /* status (rosca) */
 const cnt={c:bought.length,i:ign,'':A.length-bought.length},SC={c:'var(--verde)','':'var(--route)',i:'var(--soft)'};let acc=0;const C=2*Math.PI*44;
 const ring=['c','','i'].map(k=>{const f=cnt[k]/R.length,s=`<circle cx="60" cy="60" r="44" style="fill:none;stroke:${SC[k]};stroke-width:20" stroke-dasharray="${(f*C).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-acc*C).toFixed(2)}" transform="rotate(-90 60 60)"/>`;acc+=f;return f?s:''}).join('');
 const cStatus=`<section class="acard"><h3>Situação dos livros</h3><p class="fd">${pctF(bought.length/R.length)} da lista já foi comprada.</p><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="Comprados ${cnt.c}, a comprar ${cnt['']}, ignorados ${cnt.i}"><circle cx="60" cy="60" r="44" style="fill:none;stroke:var(--bg);stroke-width:20"/>${ring}<text x="60" y="58" text-anchor="middle" style="fill:var(--ink);font:800 22px Archivo,sans-serif">${R.length}</text><text x="60" y="75" text-anchor="middle" style="fill:var(--soft);font:500 10px Inter,sans-serif">livros</text></svg>
 <ul class="key col">${['c','','i'].map(k=>`<li><i style="background:${SC[k]}"></i>${STL[k]}<b>${cnt[k]}</b></li>`).join('')}</ul></div></section>`;
 /* orçamento */
 const cPer=`<section class="acard"><h3>Para onde vai o orçamento</h3><p class="fd">${tot?`${pctF(spent/tot)} do previsto já foi gasto.`:'Nenhum livro com preço ainda.'}</p>${hbar('Já gasto',[{v:spent,c:'var(--verde)'}],Math.max(tot,1),brl(spent))}${hbar('A comprar',[{v:tot-spent,c:'var(--route)'}],Math.max(tot,1),brl(tot-spent))}${hbar('Ignorados',[{v:sum(R.filter(r=>r.st==='i'),r=>r.pr),c:'var(--soft)'}],Math.max(tot,1),brl(sum(R.filter(r=>r.st==='i'),r=>r.pr)))}<p class="fd" style="margin-top:12px">Os ignorados não entram no previsto.</p></section>`;
 /* espaços */
 const sp=ESP.map(e=>e.id).map(s=>{const a=A.filter(r=>r.isl&&r.sp===s);return {s,v:sum(a,r=>r.pr),n:a.length}});const mS=Math.max(...sp.map(x=>x.v),1),topS=sp.reduce((a,b)=>b.v>a.v?b:a);
 const cSp=`<section class="acard"><h3>Valor por espaço da feira</h3><p class="fd">${topS.v?`O ${NAME[topS.s]} concentra ${pctF(topS.v/tot)} do orçamento.`:'Sem valores por espaço.'}</p>${sp.map(x=>hbar(NAME[x.s].replace('Espaço ',''),[{v:x.v,c:`var(--c-${x.s})`}],mS,`${brl(x.v)} · ${x.n}`)).join('')}</section>`;
 /* estandes */
 const st8=new Map();A.forEach(r=>{const k=r.stand;const o=st8.get(k)||{k,isl:r.isl,r:0,n:0,c:0};o.r+=r.pr||0;o.c++;st8.set(k,o)});
 const sl=[...st8.values()].sort((a,b)=>(b.r+b.n)-(a.r+a.n)).slice(0,8),mE=Math.max(...sl.map(o=>o.r+o.n),1);
 const cSt=`<section class="acard wide"><h3>Estandes que mais pesam no orçamento</h3><p class="fd">${sl[0]?`${esc(sl[0].k)} lidera, com ${brl(sl[0].r+sl[0].n)} em ${sl[0].c} ${sl[0].c===1?'livro':'livros'}.`:''}</p>${sl.map(o=>hbar((o.isl?pad(o.isl)+' · ':'')+o.k,[{v:o.r,c:'var(--route)'}],mE,`${brl(o.r+o.n)} · ${o.c}`)).join('')}
</section>`;
 /* faixas de preço */
 const B=[['até 30',0,30],['30–50',30,50],['50–80',50,80],['80–120',80,120],['120+',120,1e9]];
 const hb=B.map(([l,a,b])=>({l,r:A.filter(r=>r.pr!=null&&r.pr>=a&&r.pr<b).length,n:0}));
 const mH=Math.max(...hb.map(h=>h.r+h.n),1),avg=A.filter(r=>r.pr!=null);const med=(()=>{const v=avg.map(r=>r.pr).sort((a,b)=>a-b);return v.length?(v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2):0})();
 const cH=`<section class="acard"><h3>Faixas de preço (R$)</h3><p class="fd">Preço mediano de ${brl(med)} por livro.</p><div class="hist">${hb.map(h=>`<div class="c"><span class="n">${h.r+h.n}</span><div class="bar" style="height:${((h.r+h.n)/mH*100).toFixed(1)}%"><i style="flex:1;background:var(--route)"></i></div><span class="l">${h.l}</span></div>`).join('')}</div>
 ${noP?`<ul class="key"><li>${noP} sem preço fora do gráfico</li></ul>`:''}</section>`;
 /* listas */
 const li=(r,right)=>`<li><span><b>${esc(r.t)}</b><small>${esc(r.a||'Autor não informado')}</small></span><span class="v">${right}</span></li>`;
 const dsc=dis.map(r=>({...r,d:1-r.pr/r.pc})).sort((a,b)=>b.d-a.d).slice(0,6);
 const cD=`<section class="acard"><h3>Maiores descontos</h3><p class="fd">${dsc[0]?`Até ${pctF(dsc[0].d)} abaixo do preço de capa.`:'Sem preço de capa para comparar.'}</p><ul class="lst">${dsc.map(r=>li(r,`<b>−${pctF(r.d)}</b><small>${brl(r.pr)} <s>${brl(r.pc)}</s></small>`)).join('')}</ul></section>`;
 const exp=A.filter(r=>r.pr!=null).sort((a,b)=>b.pr-a.pr).slice(0,6),top6=sum(exp,r=>r.pr);
 const cE=`<section class="acard"><h3>Livros mais caros</h3><p class="fd">${exp.length?`Os ${exp.length} mais caros somam ${pctF(tot?top6/tot:0)} do orçamento.`:''}</p><ul class="lst">${exp.map(r=>li(r,`<b>${brl(r.pr)}</b>${r.st==='c'?'<small>comprado</small>':''}`)).join('')}</ul></section>`;
 const am=new Map();A.forEach(r=>{if(!r.a)return;r.a.split(/\s+e\s+|,\s*/).forEach(a=>{a=a.trim();if(a)am.set(a,(am.get(a)||0)+1)})});
 const au=[...am].filter(a=>a[1]>1).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8),mA=Math.max(...au.map(a=>a[1]),1);
 const cA=`<section class="acard"><h3>Autores que mais aparecem</h3><p class="fd">${au.length?`${esc(au[0][0])} tem ${au[0][1]} livros na lista.`:'Nenhum autor com mais de um livro.'}</p>${au.map(([a,n])=>hbar(a,[{v:n,c:'var(--ink)'}],mA,n+(n===1?' livro':' livros'))).join('')}</section>`;
 const fv=A.filter(r=>r.fav),fb=fv.filter(r=>r.st==='c');
 const cP=`<section class="acard"><h3>Favoritos</h3><p class="fd">${fv.length?`${fb.length} de ${fv.length} favoritos já comprados.`:'Nenhum livro favoritado ainda.'}</p>
 ${hbar('Favoritos',[{v:fb.length,c:'var(--verde)'},{v:fv.length-fb.length,c:'var(--route)'}],Math.max(fv.length,1),`${fb.length}/${fv.length}`)}
 <p class="fd" style="margin-top:12px">Falta gastar com favoritos: ${brl(sum(fv.filter(r=>r.st!=='c'),r=>r.pr))}.</p>
 <ul class="key"><li><i style="background:var(--verde)"></i>Comprado</li><li><i style="background:var(--route)"></i>A comprar</li></ul></section>`;
 aBox.innerHTML=kpi+`<div class="agrid">${cStatus}${cPer}${cSt}${cH}${cSp}${cD}${cE}${cA}${cP}</div>`}

