# MetaTreino 2027 RC 25.1 — revisão corretiva

Esta entrega é só a RC 25.1; a RC 26 não foi começada. Os testes foram feitos em navegador simulado (Chromium), não em celular. O roteiro para o celular está em `ROTEIRO-DE-TESTES.md`, seção "2027 RC 25.1".

Backup: a RC 25 inteira foi guardada antes de qualquer mudança (pasta de trabalho + `MetaTreino-2027-RC25.zip`, que você já tem).

---

## 1. Temas

### Decisão: o tema "MetaTreino" saiu

O MetaTreino (verde-escuro com dourado) era quase o Natal sem a decoração. Ele não acrescentava identidade nova, então foi retirado.

**O que foi alterado nas preferências:**

| Onde | De | Para |
|---|---|---|
| Aparelho: `metatreino_theme`, `metatreino_tema_fora_natal`, `mt_tema_conf` | `esmeralda` | `zepp` |
| Conta: `prefs.tema`, `prefs.temaForaNatal`, `prefs.temaPremium` | `esmeralda` | `zepp` |
| Listas de temas (grátis, noturnos, carrossel do cadastro) | tinham `esmeralda` | sem ele |

- O Zepp foi escolhido porque era o padrão antes da RC 25 e é grátis.
- Nenhuma preferência aponta para tema inexistente: um nome desconhecido também cai no Zepp.
- As outras escolhas continuam como estavam.

### Auditoria dos 13 temas

Medidas: contraste sobre o cartão e diferença de cor entre corrida e musculação (ΔE; abaixo de ~50 as duas parecem a mesma).

| Tema | O que estava ruim | Ajuste | Depois |
|---|---|---|---|
| Coral | destaque laranja como texto: 4,25:1; cinza de apoio 4,67:1 | laranja um pouco mais fechado (#c43d22); cinza mais escuro | 5,18:1 e 5,57:1 |
| Ametista | cinza de apoio 4,2:1 (abaixo do mínimo) | cinza mais claro (#9a8fb3) | 5,55:1 |
| Ardósia | corrida (verde-sálvia) quase igual à musculação (azul-ardósia): ΔE 37 | corrida em **argila** (#e0a872) | ΔE 59 |
| Natal | corrida (verde) perto do dourado: ΔE 38 | corrida **azul-gelo** (#93c5e8); o Natal continua dourado e verde | ΔE 60 |
| Ano Novo | mesma coisa: ΔE 41 | corrida **lavanda** (#a9b8ff) | ΔE 78 |
| Claro, Areia, Coral | cartão quase da cor do fundo | borda do cartão um pouco mais marcada | — |
| Rubi | o cálculo teórico apontava o texto do botão | **nenhum ajuste**: nos elementos reais (teste `navegador.py`) já passava, e a mudança piorou outros botões | — |

**Mantidos como estão, com identidade própria:**

- **Zepp:** preto e laranja.
- **AMOLED:** preto puro e verde-limão.
- **Aurora:** índigo e violeta.
- **Clássico:** esmeralda e âmbar.
- **Oceano:** ciano e dourado.
- **Claro:** violeta.
- **Areia:** bege e verde-petróleo.
- **Ametista:** roxo e menta.
- **Coral:** branco e laranja.
- **Ardósia:** azul-acinzentado.
- **Rubi:** vinho e champanhe.

Aurora, Clássico e Oceano têm o mesmo fundo azul-noite e a mesma cor de texto. Eles se diferenciam pela cor de destaque. Achei melhor não mexer, porque quem usa cada um escolheu exatamente essa cor.

Prévia: `previa-rc251-temas.png`.

## 2. Abertura de Natal em outros temas e "o tema que não pega"

### O que causava (achado nos testes)

1. **Natal aplicado cedo demais.** Ao carregar, o app aplicava o Natal usando a configuração da temporada guardada **no aparelho**, antes de a conta responder. Essa configuração não existe num aparelho novo nem depois de sair da conta, e fica velha quando você escolhe outro tema em outro aparelho. Resultado: abertura de Natal, e segundos depois a conta devolvia o seu tema. Reproduzi exatamente isso: aparelho "limpo", conta no Ardósia, abertura de Natal.
2. **Carrossel do cadastro escolhendo sozinho.** Quando a conta está no cadastro, o carrossel de temas "parava de rolar" sozinho e aplicava o tema do meio como se fosse escolha da pessoa.
3. **Escolha que não contava.** Ao escolher no carrossel, o tema só é aplicado quando a rolagem para. Se isso levasse alguns segundos, o navegador já não considerava um toque. A escolha não virava "manter meu tema", e no dia seguinte o Natal voltava. Essa é uma explicação provável para o "às vezes o tema não vai".

### Como ficou (a ordem que você propôs)

1. **Abertura neutra:** montanha e bandeira M em cinza, sem cor de tema. Escura, ou clara se o seu tema no aparelho for claro.
2. **Tema provisório do aparelho:** nunca é o Natal, a não ser que a conta já tenha confirmado neste aparelho que você está nele.
3. **Conta confirma:** o tema que vale é decidido assim, nesta ordem:
   - a regra da temporada lida da **conta**;
   - senão, a sua escolha;
   - senão, o padrão.
4. **Aplica o tema certo.**
5. **Cena de Natal/Ano Novo:** só entra se o tema final for o da temporada.
6. **Sem conta ou sem resposta:** a abertura fica neutra.

O que continua igual:

- Natal cristão (estrela de Belém, lapinha) e Ano Novo, com as mesmas datas e mensagens.
- Montanha e bandeira M.
- Uma vez por sessão.
- Tocar para pular depois da animação.
- "Reduzir movimento": a cena aparece parada, só no tema Natal.
- A Metamorfose não foi tocada.

Uma escolha de tema agora conta se vier de um toque ou tecla nos 8 segundos anteriores. Antes dependia só da ativação do navegador.

Evidência: `previa-rc251-abertura.png` mostra três aberturas reais, capturadas no navegador em dezembro:
- Ardósia em outro aparelho: neutra;
- tema Natal: cena de Natal;
- Areia: neutra clara.

## 3. Aniversário

- **Cartão novo**, nas cores do tema:
  - vela fina com chama e três brilhos pequenos;
  - "Hoje é o seu dia", com "Feliz aniversário, **Nome**" (o nome na cor de destaque) e a mensagem.
  - Sem balões e sem emoji.
- **Animação:** curta, cerca de 1,6 s (o cartão entra, a chama acende, os brilhos piscam duas vezes). Acontece **uma vez no dia**: o "visto" fica na conta (`prefs.bday`) e não repete em outro aparelho.
- **Fechar:** o ✕ esconde o cartão até o fim do dia.
- **Desenho do topo do Início:** os três balões viraram uma bandeirinha discreta saindo do mastro.
- **Mantido:** a mesma regra de aniversário e as mesmas frases.

Prévia: `previa-rc251-aniversario.png`.

## 4. Semana com duas ou mais atividades no dia

- **Uma atividade:** igual à RC 25.
- **Duas ou mais:**
  - na grade, um marcador do mesmo tamanho com o **número** de atividades. O anel fica nas duas cores quando as modalidades são diferentes. Fica cheio quando tudo foi feito.
  - Embaixo, uma lista compacta: uma linha por atividade, com ícone, modalidade, nome do treino, situação (Feito / Hoje / Previsto / Não feito) e min ou km.
- **Abrir cada atividade:**
  - feita: abre o registro dela, na modalidade dela;
  - de hoje ainda não feita: abre Treinos;
  - outras: abre o dia.
- **Qual dia aparece na lista:**
  - por padrão, hoje, se tiver 2 ou mais atividades;
  - senão, o último dia assim da semana;
  - tocar em outro dia com várias atividades troca a lista.
- **Extras:** "Corrida 4 de 2" virou "Corrida 2 de 2 + 2 extras".

Prévia: `previa-rc251-semana.png`. Inclui 2 atividades em 4 temas, 2 corridas no mesmo dia e 320 px.

## 5. Indicador da aba Desafios (auditoria)

**O número da aba** soma:
- conquistas novas (`state.conqPend`, na conta);
- resumos de desafio mensal encerrado não vistos (`state.desafiosEncerrados[].visto`, na conta);
- "desafio do mês novo".

**O que estava errado:**

1. **"Desafio novo" visto só no aparelho.** O visto ficava em `localStorage mt_chal_visto`, que também é apagado ao sair da conta. O "1" voltava em outro aparelho e depois de sair e entrar de novo. É o caso da sua captura: "Natal em Movimento".
2. **Dois indicadores com regras diferentes.** A bolinha antiga (`#tab-dot-chal`) ainda era ligada pelo cartão do desafio no Início, enquanto o número era calculado por outra função.
3. **Itens presos na fila.** Itens de conquistas que saíram do app (RC 22), ou sem conquista correspondente, podiam ficar na fila sem aparecer em lugar nenhum.
4. **Pendências invisíveis.** O que estava pendente não aparecia na própria aba, só dentro de "Conquistas".

**Correções:**

1. O visto do desafio fica na **conta** (`prefs.chalVistos`), e entrar na aba marca. O visto antigo do aparelho é aproveitado.
2. A bolinha antiga foi desligada.
3. Saem da fila **só** os itens que não podem mais ser mostrados. Nenhuma conquista existente é apagada.
4. Faixa **"Novidades"** no topo da aba Desafios, com cada item pendente. Tocar abre o item e o número diminui.

O número considera conteúdo novo, já visto, conquistas antigas (não contam) e desafio ativo (conta só até você ver). Continua correto em outro aparelho, ao sair e entrar e ao trocar de conta, porque o "visto" é da conta.

Testes (todos passaram, em `RESULTADOS-TESTES-RC25.1.txt`, seção rc251, parte 5):
- desafio novo = 1;
- entrar na aba zera o número e grava na conta;
- apagar o dado do aparelho não traz o número de volta;
- itens inexistentes saem da fila;
- conquista real fica e aparece em Novidades;
- tocar na novidade zera;
- resumo do mês conta e aparece;
- a bolinha antiga nunca aparece.

## 6. Revisão visual geral (cada mudança com o motivo)

- **Números dos cartões:** usavam a fonte de código (JetBrains Mono). Agora usam a fonte do app, com algarismos alinhados.
  - Motivo: aparência de "inacabado", e "26 h 00 min" quebrava linha.
- **Gráfico de Evolução (Progresso):** as 6 opções ocupavam 4 linhas. Agora ficam em uma linha que rola para o lado.
  - Motivo: tela comprimida.
- **Desafios:** "Missões" ficou no mesmo estilo dos outros títulos.
  - Motivo: estilos diferentes na mesma tela.
- **Fim das telas:** ganhou espaço para o botão do assistente não cobrir a última linha.
  - Motivo: o texto ficava escondido.
- **Ícones da Semana:** o ícone dentro do círculo cheio herdava outra cor e ficava apagado. Corrigido.
- **Temas claros:** o número dentro do marcador de corrida fica branco, para ser legível.

Nenhum módulo novo.

## 7. Dados

Nenhum registro de treino foi apagado.

**Única exclusão de dados:** itens da fila de "novidades" (`state.conqPend`) que apontam para conquistas que não existem mais.
- **Por que não servem mais:** não podem ser mostrados em lugar nenhum.
- **Impacto:** só o número da aba fica correto.
- **Backup:** os seus dados completos continuam exportáveis em Perfil › Conta e dados › Backup, e o código da RC 25 está guardado.

**Novos campos na conta:**
- `prefs.chalVistos`;
- `prefs.bday`.

**Novo no aparelho:** `mt_tema_conf`.

## Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/9994-rc251-acabamento.js` | **novo**: tema resolvido pela conta, abertura neutra, retirada do MetaTreino, aniversário, Desafios, acabamento |
| `fonte/app-plus/990-rc19-animacoes-sazonais.js` | sem Natal antecipado; `mtSazAberturaDecide`; `mtGestoRecente` |
| `fonte/app-plus/9992-rc25-visual.js` | sem o tema MetaTreino; carrossel só com toque; Semana com 2 ou mais atividades e extras |
| `index.html` | bloco do tema MetaTreino retirado; tema provisório sem Natal; ajustes dos temas (`#rc251-temas`); versão |
| `app-plus.js` | montado de novo |
| `app.js`, `service-worker.js`, `fonte/app-plus/00-…` | só a versão (2027-rc.25.1) |
| `testes/rc251.py` | **novo** (54 verificações) |
| `testes/rc25.py`, `testes/rc24.py`, `testes/rc18-etapas345.py` | expectativas atualizadas, cada uma por mudança pedida nesta versão: tema MetaTreino retirado, regra nova da abertura, cartão de aniversário novo, toque no dia com várias atividades |
| `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md`, `MAPA-DO-CODIGO.md`, `RESULTADOS-TESTES-RC25.1.txt` | documentação |

## Testes (navegador simulado)

| Teste | Resultado |
|---|---|
| rc251 (novo) | 54 ok |
| rc25 | 39 ok |
| rc24 | 32 ok |
| rc23 | 38 ok |
| rc22 | 43 ok |
| rc21-revisao | 36 ok |
| rc20-e2-assistente | 41 ok |
| rc20-e1-treino | 42 ok |
| rc19-sazonais | 44 ok |
| rc19-cupons | 79 ok |
| rc18-etapa1 | 37 ok |
| rc18-etapa2 | 26 ok |
| rc18-etapas345 | 72 ok |
| rc3 | 85 ok |
| navegador.py | 0 textos com pouco contraste |

Na primeira rodada, o rc19-cupons falhou uma vez enquanto eu gerava prévias ao mesmo tempo. Sozinho, passou duas vezes seguidas, e na rodada completa final também.

Inicialização testada com:
- tema escuro (Ardósia);
- tema claro (Areia);
- tema da temporada (Natal);
- outro aparelho;
- antes de a conta responder;
- "reduzir movimento".

Semana testada com 1, 2 e 3 atividades no dia.

Não testei em celular de verdade.

Aguardando sua autorização para a RC 26.
