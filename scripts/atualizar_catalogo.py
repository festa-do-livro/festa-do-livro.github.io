#!/usr/bin/env python3
"""Baixa o catálogo oficial da feira e gera data/catalogo.json.

Uso:
    python3 scripts/atualizar_catalogo.py            # usa data/evento.json
    python3 scripts/atualizar_catalogo.py --por-pagina 500 --pausa 1.5

Também associa cada editora ao número do estande, usando a lista
"editorasPorEstande" e os "apelidosDeEditoras" de data/evento.json.
As editoras que não forem encontradas aparecem no fim da execução:
acrescente um apelido para cada uma em evento.json e rode de novo.
Só usa a biblioteca padrão do Python 3.
"""
import argparse, json, re, sys, time, unicodedata, urllib.parse, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def norm(t):
    t = unicodedata.normalize('NFD', t or '')
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn').lower()
    t = re.sub(r'\(grupo\)|\(autor\)', ' ', t)
    t = re.sub(r'\b(ed|editora|edicoes|editorial|livros|selo)\b\.?', ' ', t)
    t = re.sub(r'[^a-z0-9& ]+', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def montar_associacao(evento):
    nomes = []
    for estande, texto in evento['editorasPorEstande'].items():
        for parte in texto.split(', '):
            for sub in [parte] + parte.split(' / ') + parte.split(' - '):
                n = norm(sub)
                if len(n) >= 2:
                    nomes.append((n, int(estande)))
    apelidos = {norm(k): v for k, v in evento.get('apelidosDeEditoras', {}).items()}

    def estande_de(editora):
        n = norm(editora)
        if not n:
            return 0
        if n in apelidos:
            return apelidos[n]
        for nm, est in nomes:
            if n == nm:
                return est
        cands = [(len(nm), est) for nm, est in nomes
                 if len(nm) >= 3 and (n.startswith(nm + ' ') or nm.startswith(n + ' '))]
        if cands:
            return max(cands)[1]
        for nm, est in nomes:
            if len(nm) >= 5 and (' ' + nm + ' ') in (' ' + n + ' '):
                return est
        return 0
    return estande_de


def preco(txt):
    m = re.search(r'([\d.]+,\d{2})', txt or '')
    return float(m.group(1).replace('.', '').replace(',', '.')) if m else None


def baixar(api, flag, por_pagina, pausa):
    pagina, ultima, itens = 1, 1, []
    while pagina <= ultima:
        q = urllib.parse.urlencode({'flag': flag, 'page': pagina, 'column': 'name',
                                    'order': 'asc', 'per_page': por_pagina})
        for tentativa in range(6):
            try:
                req = urllib.request.Request(f'{api}?{q}', headers={'Accept': 'application/json',
                                                                    'User-Agent': 'rota-festa-do-livro'})
                with urllib.request.urlopen(req, timeout=60) as r:
                    dados = json.load(r)
                break
            except urllib.error.HTTPError as e:
                if e.code != 429 or tentativa == 5:
                    raise
                time.sleep(5 * (tentativa + 1))
        itens += dados['data']
        ultima = int(dados['meta']['last_page'])
        print(f'página {pagina}/{ultima}: {len(itens)} livros', file=sys.stderr)
        pagina += 1
        time.sleep(pausa)
    return itens


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--evento', default=RAIZ / 'data' / 'evento.json')
    ap.add_argument('--saida', default=RAIZ / 'data' / 'catalogo.json')
    ap.add_argument('--por-pagina', type=int, default=1000)
    ap.add_argument('--pausa', type=float, default=1.0)
    a = ap.parse_args()

    evento = json.loads(Path(a.evento).read_text(encoding='utf-8'))
    estande_de = montar_associacao(evento)
    itens = baixar(evento['api']['url'], evento['api']['flag'], a.por_pagina, a.pausa)

    editoras, idx, livros = [], {}, []
    for it in itens:
        ed = (it.get('publisher') or '').strip()
        if ed not in idx:
            idx[ed] = len(editoras)
            editoras.append(ed)
        autor = re.sub(r'\s*\|\s*$', '', it.get('authors') or '').replace(' | ', ', ').replace('|', ',').strip()
        livros.append([(it.get('name') or '').strip(), autor, idx[ed], (it.get('isbn') or '').strip(),
                       preco(it.get('price')), preco(it.get('price_discount'))])

    estandes = [estande_de(e) for e in editoras]
    hoje = time.strftime('%d/%m/%Y')
    saida = {'_fonte': f"Catálogo oficial de {evento['nome']}, consultado em {hoje}. "
                       'Linhas: [título, autor, índice da editora, ISBN, preço de capa, preço na feira].',
             'editoras': editoras, 'estandeDaEditora': estandes, 'livros': livros}
    texto = json.dumps(saida, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[')
    Path(a.saida).write_text(texto, encoding='utf-8')

    faltam = [e for e, s in zip(editoras, estandes) if not s]
    print(f'{len(livros)} livros de {len(editoras)} editoras salvos em {a.saida}')
    if faltam:
        print('Editoras sem estande identificado (acrescente em "apelidosDeEditoras"):')
        for e in faltam:
            print('  -', e)
    print(f'Lembre de atualizar "catalogoConsultadoEm" em {a.evento}.')


if __name__ == '__main__':
    main()
