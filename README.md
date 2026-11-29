# Rota na Festa do Livro

App gratuito para planejar a visita à **28ª Festa do Livro da USP**. Você monta a sua lista com livros do catálogo oficial da feira. O app mostra em qual estande está cada livro e desenha no mapa a rota mais curta pelos três espaços da feira. Durante a visita, é só marcar o que já comprou.

O app funciona direto no navegador, no computador ou no celular. Não pede cadastro, e a sua lista fica salva só no seu aparelho.

**Abra o app:** https://festa-do-livro.github.io/

![Tela final do vídeo, com o app no celular](docs/capa.jpg)

**Vídeo de demonstração (1min18s, com narração):** [docs/video-demonstracao.mp4](docs/video-demonstracao.mp4)

---

## O que dá para fazer

- **Buscar no catálogo oficial:** são cerca de 32 mil livros. A lupa no topo busca por título, autor, editora ou ISBN e mostra o preço com desconto da feira e o número do estande.
- **Montar a sua lista:** "+ Adicionar" põe o livro na lista. A mesma busca acha um livro que já está na lista e leva até ele.
- **Seguir a rota no mapa:** os livros ficam agrupados por estande, na ordem de caminhada. O mapa mostra a rota numerada da entrada à saída, passando só pelos estandes que interessam.
- **Ver as editoras de cada estande:** toque em um estande no mapa, ou passe o mouse por cima, para ver as editoras dele e a posição dele na sua rota.
- **Marcar durante a visita:**
  - ☑ marca o livro como comprado.
  - **Ignorar** guarda o livro na lista, mas tira o valor dele da conta.
  - ☆ **favorita** o livro.
  - **Remover** tira o livro da lista, depois de pedir confirmação.
- **Rota que se ajusta sozinha:** um estande sai da rota quando todos os livros dele foram comprados ou ignorados. O filtro **Favoritos** faz a rota passar só pelos estandes que têm favoritos.
- **Resumo da compra:** o painel de cima mostra o valor previsto, quanto você já gastou, quanto falta e quantos estandes já visitou.
- **Aba Análises:** traz gráficos com a situação dos livros, o orçamento, os estandes que mais pesam, as faixas de preço, os maiores descontos, os livros mais caros e os autores mais presentes. Eles se atualizam a cada marcação.
- **Funciona sem internet na feira:** depois da primeira visita, o app e o catálogo ficam guardados no aparelho.
- **Cópia da lista:** o menu **Lista ▾** salva uma cópia da lista em um arquivo `.json`. A mesma cópia pode ser aberta em outro aparelho ou guardada como backup.

| Busca | Rota | Análises |
|---|---|---|
| ![Busca no catálogo](docs/tela-busca.jpg) | ![Mapa e lista](docs/tela-rota.jpg) | ![Gráficos](docs/tela-analises.jpg) |

---

## Como usar no computador

1. Abra **https://festa-do-livro.github.io/** no Chrome, Edge, Firefox ou Safari.
2. Clique na lupa, busque um livro e clique em **+ Adicionar**. Repita para os outros livros. Para ver como o app funciona antes, clique em **Ver um exemplo**.
3. A rota aparece no mapa à esquerda. Os estandes aparecem na lista à direita, na ordem da rota.
4. Para levar a lista ao celular, abra **Lista ▾ › Salvar cópia da lista** e envie o arquivo para você mesmo (por e-mail ou WhatsApp, por exemplo). No celular, abra **Lista ▾ › Abrir cópia da lista…** e escolha o arquivo.

## Como usar no celular (iPhone ou Android)

1. Abra **https://festa-do-livro.github.io/** no navegador do celular.
2. Instale o app na tela inicial para abri-lo como um app comum, em tela cheia:
   - **iPhone (Safari):** toque em **Compartilhar** (o quadrado com a seta para cima) › **Adicionar à Tela de Início**.
   - **Android (Chrome):** toque no menu **⋮** › **Instalar app** ou **Adicionar à tela inicial**.
3. Abra o app uma vez com internet antes de ir à feira. Assim, o catálogo fica guardado no celular e o app funciona mesmo com sinal fraco no local.
4. Na feira, siga a rota numerada. Arraste o mapa para o lado para ver todos os estandes. Marque cada livro comprado ou ignorado.

> A lista fica salva só no navegador em que foi criada. Se você limpar os dados do navegador ou trocar de aparelho, use **Lista ▾ › Salvar cópia da lista** antes.

---

## Privacidade

O app não tem servidor, cadastro nem rastreamento. A lista, as marcações e os favoritos ficam no `localStorage` do seu navegador. Os únicos arquivos baixados são os do próprio app e as fontes do Google Fonts.

---

## Para a organização da feira, ou para adaptar a outro evento

O app foi escrito para ser reaproveitado. Tudo o que é específico da edição fica em arquivos de dados, separado do código.

### Estrutura

```
index.html              página do app
css/app.css             visual
js/app.js               interface: lista, busca, diálogos, abas
js/store.js             onde a lista é guardada (localStorage) e cópias .json
js/mapa.js              desenho da planta e cálculo da rota
js/analises.js          gráficos da aba Análises
js/util.js              funções auxiliares
data/evento.json        nome da edição, espaços, cores, planta e editoras de cada estande
data/catalogo.json      catálogo oficial (gerado pelo script abaixo)
data/exemplo.json       lista usada em "Ver um exemplo"
scripts/atualizar_catalogo.py   baixa o catálogo da API da feira e associa editoras a estandes
sw.js, manifest.webmanifest, icones/   funcionamento sem internet e instalação no celular
```

### Atualizar para uma nova edição

1. **Dados do evento:** em `data/evento.json`, troque `nome`, `site`, a `flag` da API e a data em `catalogoConsultadoEm`.
2. **Planta:** em `mapa.fileiras`, cada linha descreve uma fileira de estandes: `[espaço, fileira, [[número do estande, início, fim], ...]]`.
   - O espaço é o `id` em `espacos`. A fileira é `R` (de cima), `M` (do meio), `L` (de baixo) ou `MR` (meio e baixo juntos).
   - O início e o fim são medidos ao longo do espaço, de 270 a 1935, na escala da planta oficial.
   - `mapa.passagens` lista os vãos da fileira do meio por onde se passa de um corredor para o outro.
   - A quantidade de espaços pode mudar: o desenho e a rota se ajustam.
3. **Editoras por estande:** atualize `editorasPorEstande` com a lista oficial.
4. **Catálogo:** rode o script, que só usa o Python 3, sem instalar nada:

   ```bash
   python3 scripts/atualizar_catalogo.py
   ```

   No fim, o script lista as editoras que ele não conseguiu associar a um estande. Acrescente um apelido para cada uma em `apelidosDeEditoras` (por exemplo, `"sesc sp": 38`) e rode de novo.
5. **Cache:** se mudar arquivos depois de publicar, troque o nome do cache em `sw.js` (`rota-festa-livro-v1` → `v2`), para que os celulares baixem a versão nova.

### Rodar no seu computador

O app precisa ser aberto por um servidor web: abrir o `index.html` direto do disco não funciona, porque o navegador bloqueia a leitura dos arquivos de dados. Qualquer servidor simples resolve:

```bash
git clone https://github.com/festa-do-livro/festa-do-livro.github.io.git
cd festa-do-livro.github.io
python3 -m http.server 8000
```

Depois, abra http://localhost:8000 no navegador.

### Publicar a sua própria cópia

Faça um *fork* deste repositório e, em **Settings › General**, renomeie a sua cópia (por exemplo, para `rota-festa-do-livro`). Em **Settings › Pages**, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`. Em um ou dois minutos, o app fica disponível em `https://SEU-USUARIO.github.io/rota-festa-do-livro/`. Também funciona em qualquer hospedagem de arquivos estáticos (Netlify, Cloudflare Pages, o servidor da própria universidade etc.).

---

## Limitações

- Os preços e os estandes vêm do catálogo oficial consultado em 28/11/2026. Eles podem mudar: confirme no local.
- Algumas editoras não informam o preço. Esses livros aparecem como "Sem preço" e não entram nos totais.
- A rota segue os corredores da planta oficial. Ela é uma boa ordem de visita, mas não leva em conta filas nem eventos.

## Licença

O código está sob a licença MIT (veja [LICENSE](LICENSE)). O catálogo de livros, a planta e a lista de editoras são da organização da Festa do Livro da USP e da Edusp. Eles estão aqui só para o app funcionar.

Este é um projeto independente de visitantes. Ele não tem vínculo oficial com a USP nem com a Edusp. Sugestões e correções são bem-vindas em *issues* e *pull requests*.
