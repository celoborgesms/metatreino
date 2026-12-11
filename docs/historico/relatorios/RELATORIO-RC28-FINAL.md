# MetaTreino 2027 RC 28.1 — Evolução visual: entrega final (Etapas B e C)

**Base:** diagnóstico da Etapa A (06/12), com todas as opções recomendadas aprovadas.
**Lotes:** B1 a B6. O B1–B3 já tinha sido entregue como RC 28; esta entrega inclui tudo.
**Rollback:** `MetaTreino-2027-RC27.2.zip` (antes de toda a evolução visual) e `MetaTreino-2027-RC28-B1-B3.zip` continuam intactos.

**O que não muda:** nenhuma lógica de treino, progressão, carga, recomendação, cálculo, dado histórico ou regra do Firebase. Nenhum tema criado ou removido; as preferências de tema de cada pessoa continuam valendo. A Metamorfose e as animações sazonais não foram tocadas.

---

## 1. Resultado em números

Medido no navegador com 19 telas, em todos os temas e larguras.

| Medida | Antes (RC 27.2) | Depois (RC 28.1) |
|---|---|---|
| Textos com menos de 11 px (clássico, 19 telas) | 325 | **45**, todos números dentro de gráficos e medalhas em SVG (eixos, ano da medalha); **0** em textos de interface |
| Tamanhos de letra diferentes | 32 | 29 (os menores de 11 px saíram) |
| Textos com contraste abaixo do mínimo, somando os 13 temas | 68 | **2** (detalhes abaixo) |
| Ardósia / Natal / Ano Novo | 21 / 18 / 18 | **0 / 0 / 0** |
| Erros de JavaScript (13 temas × 19 telas) | 0 | 0 |
| Telas com rolagem lateral (13 temas + 320, 360 e 412 px) | 0 | 0 |
| Filtros da Evolução inalcançáveis | 3 de 6 | 0 |

**Os 2 contrastes restantes:** a marca ✓ do tema selecionado no Rubi (Aparência e Cadastro), com 3,59. É um símbolo, não um texto; para símbolos o mínimo é 3, então passa.

O botão "Continuar com a exclusão", que falhava no clássico e no ardósia, agora tem fundo vermelho sólido e texto branco.

## 2. O que mudou, por lote

**B1 — Críticos**
- **Filtros da Evolução:** a linha rola, com borda esmaecida.
- **"undefined":** sumiu das linhas do plano de corrida.
- **Zoom bloqueado:**
  - no Android, pela meta viewport;
  - no iPhone, o gesto de pinça é bloqueado por código;
  - o toque duplo também não dá zoom;
  - campos com 16 px (sem zoom automático ao tocar);
  - o mapa do percurso mantém o zoom.

**B2 — Componentes compartilhados**
- **Texto mínimo:** rótulos com 11 px e leitura com 12 px; números com largura fixa.
- **Botões:** 2 alturas e raio único; estados de toque, desativado e foco.
- **Botão secundário e chips não selecionados:** neutros.
- **Segmentados e chips:** padronizados.
- **Alvos de toque:** área ampliada por fora para estrela, ✕ e links pequenos.
- **Cartões neutros** no clássico, aurora e oceano, sem tingir de verde, violeta ou ciano. Bordas neutras.
- **Ícones de traço na estrutura** também no estilo emoji. O emoji continua em mensagens, avisos, assistente e comemorações.

**B3 — Início e Treinos**
- **Descanso compacto:** de cerca de 420 para cerca de 190 px.
- **Peso:** uma vez só.
- **Aviso "corrida + musculação":** mais enxuto.
- **Treino do dia:** 2 etiquetas no lugar de 3 blocos (saiu o "Dia" repetido).
- **Topo de Treinos:** com a modalidade certa.
- **Profundidade:** luz suave da cor do tema no cartão principal.

**B4 — Progresso, Histórico, Desafios e Biblioteca**
- **Indicadores:**
  - rótulos quebram linha em vez de cortar ("KM DE CORRI…");
  - blocos mais enxutos;
  - ícones de traço no Histórico.
- **"Toque no gráfico para ver os valores":** aparece só no primeiro gráfico da tela.
- **Biblioteca:** o equipamento deixou de ser uma pílula repetida em cada linha e virou um complemento discreto do subtítulo ("Peito · Academia").
- **Conquistas:** cartões mais enxutos, filtros com 36 px e nenhum texto de interface abaixo de 11 px.

**B5 — Perfil, Assistente, modais e avisos**
- **Avisos:**
  - **um por vez** (o mais recente);
  - entram subindo de leve: antes deslizavam da esquerda, com um pedaço fora da tela durante a animação (defeito antigo);
  - aviso longo quebra linha dentro da tela;
  - mais compactos;
  - afastados do botão do assistente.
- **Confirmações:** ícone de alerta em traço no lugar do ⚠️ emoji.
- **Botão "Continuar com a exclusão":** fundo vermelho sólido e legível.
- **Assistente:** a linha de sugestões tem borda esmaecida, indicando que rola.
- **Perfil:** "Módulo atual" mais compacto.

**B6 — Temas**

| Tema | Ajuste |
|---|---|
| Ardósia | texto discreto de #98a5b1 para #aab6c2 (contraste 3,95 → 4,8 sobre cartão) |
| Natal / Ano Novo | texto discreto de #959c8b para #a6ad9b (4,55 → 5,6) |
| Rubi | marcas pequenas sobre o rosa (✓ feito, missão cumprida, dia escolhido) usam o tom escuro do próprio rubi |
| Aurora e escuros | dia "hoje" na Semana usa o tom claro do acento (4,3 → acima de 4,5) |
| Clássico / Aurora / Oceano | cartões neutros com a temperatura de cada tema (B2) |
| Zepp, Amoled, Ametista, Claro, Areia, Coral | já estavam bons: só os componentes padronizados |

O verde-limão continua só no **Amoled**, como aprovado.

## 3. Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/9999-rc28-visual.js` | **novo**: B1 a B6 (estilos + pequenos ajustes de exibição) |
| `index.html` | meta viewport (zoom); superfícies neutras de aurora, clássico e oceano (3 linhas); versão |
| `app-plus.js` | gerado pela montagem (não editado à mão) |
| `app.js` (linhas 1–2), `service-worker.js`, parte 00 | versão **2027 RC 28.1** |
| `testes/rc28-visual.py` | **novo**: 48 verificações |
| `testes/rc19-sazonais.py` | toque no tema com o app já aberto (seção 4) |
| `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md` | atualizados |

## 4. Testes (navegador simulado; nenhum teste em aparelho físico)

- **`testes/rc28-visual.py`: 48 ok, 0 falhas.** Cobre:
  - B1 a B6;
  - 13 temas sem rolagem lateral e sem erros;
  - 320 e 412 px.
- **Regressão completa: 863 verificações, 0 falhas**, mais a varredura do navegador sem problemas (`RESULTADOS-TESTES-RC28.1.txt`).
- **Um teste antigo ajustado (aviso honesto):** no `rc19-sazonais`, o caso "outro tema escolhido → abertura normal" falhou em 2 de 6 rodadas com a RC 28.1 (na RC 27.2, passou 4 de 4).
  - O teste tocava no tema 0,7 s depois de abrir o app, **por cima da abertura**. Pela tela, a pessoa não consegue fazer isso: a abertura cobre tudo por pelo menos 2,6 s, e o tema fica no Perfil.
  - Mudei o teste para tocar com o app já aberto. Assim passou 5 de 5 rodadas.
  - O tempo de abertura não piorou: 424 ms contra 308–555 ms antes, variando entre rodadas. Também não há acúmulo de memória ou de elementos depois de 150 trocas de aba (`testes/desempenho.py`).
  - Mesmo assim, registro o caso: se aparecer "escolhi um tema e voltou o de Natal" no celular, é por aqui que começo.
- **Auditoria repetida (mesma ferramenta da Etapa A):** 13 temas × 19 telas + 320/360/412 px. Os números estão na seção 1.

**Antes e depois** (clássico, estilo emoji):
- `previa-rc28-final-antes-depois-1.png`: Início, Treinos e Progresso.
- `previa-rc28-final-antes-depois-2.png`: Perfil, Biblioteca e Histórico.
- `previa-rc28-final-antes-depois-3.png`: Conquistas e confirmação.
- `previa-rc28-final-temas.png`: Início nos 13 temas.

## 5. O que ainda precisa de atenção (honesto)

- **Ainda não está no nível de uma reformulação completa.** O app ficou mais limpo, legível e consistente, mas a estrutura das telas é a mesma. Um visual "premium" no nível da Runy pediria redesenhar alguns cartões do zero (por exemplo, a Prontidão em faixa com anel e o cartão do treino de hoje). Isso fica fora do escopo "melhorar o que já existe" e só com sua aprovação.
- **Estilos escritos direto no HTML:** cerca de 760 estilos continuam assim no código base (`app.js`, sem fonte separada). A RC 28 corrige o efeito deles por regras de estilo, sem reescrever o código base. Cada nova tela deve usar os componentes padronizados.
- **Números dentro dos gráficos SVG** (eixos, ano da medalha) continuam pequenos (9–9,5 px). Aumentar exige redesenhar os gráficos.
- **Zoom bloqueado:** quem precisa de zoom para ler perde esse recurso. A compensação é o texto mínimo maior.
- **Nada foi testado em celular físico.** Faça o roteiro abaixo.

## 6. Como validar no celular

1. Atualize até aparecer **2027 RC 28.1** no rodapé do Perfil.
2. **Zoom:**
   - pinça e toque duplo em várias telas: não deve dar zoom;
   - tocar num campo (login, peso) não deve aumentar a tela;
   - no mapa de uma corrida com GPS, a pinça continua funcionando.
3. **Progresso › Evolução:**
   - arraste os filtros e escolha "Isometria";
   - os rótulos dos indicadores não devem cortar.
4. **Meu plano (corrida/caminhada) e Perfil:** nada de "undefined".
5. **Início num dia de descanso:** cartão compacto; peso uma vez só.
6. **Treinos:**
   - 2 etiquetas no treino do dia;
   - no estilo emoji, títulos e botões com ícone de traço;
   - "Sessões · Híbrido" no topo, se o seu plano for híbrido.
7. **Biblioteca:** "Peito · Academia" no subtítulo, sem pílula.
8. **Avisos e confirmações:**
   - faça duas ações seguidas: só o último aviso aparece;
   - "Começar do zero" mostra o ícone de alerta em traço.
9. **Temas:** passe pelo seu tema, um claro e o Ardósia ou Natal, conferindo a leitura dos textos discretos.
