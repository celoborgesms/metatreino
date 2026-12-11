# Relatório 2027 RC 18

Base: RC 17 (ZIP incremental). Partes novas: 95, 96, 97, 98 e 99 (`fonte/app-plus`). Arquivos alterados: `app-plus.js` (montado), `app.js` (só a versão, linhas 1–2), `index.html` (só a versão: `?v=` e rodapé do Perfil), `service-worker.js` (só a versão), `fonte/app-plus/00-base-utilitarios-ganchos.js` (só `MTP.versao`), documentação e testes.

**Firestore:** o `firestore.rules` não mudou e não precisa ser publicado. Nenhum campo novo exige regra nova: tudo fica no documento do próprio aluno (`usuarios/{uid}.estadoApp`).

## 0. Como foi montado
- O ZIP incremental não traz as partes 01–90, o `fonte/montar.py`, o `jspdf.umd.min.js`, o `fit-parser.min.js` nem o `testes/mock-firebase.js`/`semente.js`.
- O `app-plus.js` é a concatenação simples das partes em ordem alfabética (conferido: começa exatamente pela parte 00 e termina exatamente pela 94). O da RC 18 = parte 00 (versão nova) + o restante da RC 17 sem nenhuma mudança + partes 95–99. Rodando o seu `fonte/montar.py` com as partes novas na pasta, o resultado é o mesmo arquivo.
- Nenhuma parte antiga foi editada: todas as correções entram por ganchos (`mtGancho`) ou embrulhando a função, como manda o MAPA.
- Para os testes, recriei o Firebase simulado e a semente (`testes/rc18-kit/`), fiéis ao Firestore no que importa (recusa array dentro de array e `undefined`, devolve cópias). Se você tiver os originais, prefira-os.

## 1. Etapa 1 — correções críticas (parte 95)
| Item | Causa real encontrada | Correção |
|---|---|---|
| **9. FIT "object is not iterable"** | O Firestore não aceita array dentro de array. O `limpaParaNuvem` (app.js) grava cada linha de `imp.parciais` (`[km, s, fc]`) e de `imp.serie` como `{a:[…]}`. Quando a cópia da nuvem passa a valer (dia seguinte, outro aparelho), `openAtividade` faz `.map(([km,s,fc])=>…)` num objeto e quebra; o gráfico também sumia em silêncio. | `mtImpNormaliza` devolve o formato de listas sem perder nada, em todo caminho de entrada do estado (abertura, nuvem mais nova, junção) e antes de abrir o detalhe. **Recupera os registros que já davam erro** (os números estavam dentro do `{a:…}`). Também trata campos ausentes, objetos `{0:…}`, linhas nulas e `melhores` inválido. O percurso passa a ir para a conta como texto (polilinha codificada, ≤180 pontos, ~1,5 KB por atividade com GPS): detalhe e card funcionam sem o arquivo original e em outro aparelho. Percursos antigos deste aparelho sobem uma vez. |
| **6.1 Volta ao treino de segunda** | `mtSessaoPadrao` (parte 82) escolhia o **primeiro** treino do plano com **qualquer** exercício com séries abertas hoje. Exercício repetido entre segunda e quinta → voltava na segunda. | A sessão ativa é lembrada ao abrir o registro de um exercício (`state.ui.sessaoAtiva`); sem marca, vence o treino com mais exercícios abertos, depois o do dia, depois o não concluído. Séries e cronômetro intactos. |
| **2.6 Semana com layout antigo** | O embrulho da Central caía no desenho antigo quando a semana atual estava vazia (ex.: segunda-feira em "Sua semana passada"), e "Sua semana passada" compartilhava os números desta semana. O desenho antigo ainda quebrava em alguns temas (`addColorStop` com `var(--primary-2)`), achado pelo teste. | `shareWeekImage`/`shareWeekSummary`/"Sua semana passada" usam só a Central, com o período certo; sem atividade, um aviso. |
| **2.7 Botões no histórico (Redmi)** | **Não reproduzi.** Testei 320, 360, 393 e 412 px, com densidade 2,75 e fonte do sistema 115–130%: na RC 17 os botões já ficavam inteiros no Chromium. A causa provável é a fonte/escala do MIUI ou a barra de gestos. | Reforço preventivo: os botões quebram linha em vez de espremer, coluna única quando não cabem, altura flexível e espaço da barra de gestos no fim da janela. **Precisa de confirmação no Redmi Note 10 Pro.** |
| **2.8 Conquistas tortas** | Na imagem do card (SVG virando imagem), o texto dos glifos não tinha cor nem alinhamento: a regra `.tg-t` é do CSS da página, que não vale dentro da imagem. O 11:11 ficava deslocado ~31 px (em 480) e com o contorno grosso. No ícone "duo", o texto também ficava apagado. | 11:11 virou visor digital desenhado em traços (não depende de fonte). SEG, 1º, 100 e S·D ganharam alinhamento, largura fixa (`textLength`) e cor no próprio SVG; a imagem do card recebe a regra `.tg-t`. Conferidas todas as medalhas com texto. |
| **5.1 Assistente fora do contexto** | `fatigueInsight` (app.js) falava em carga sempre que um grupo estava em recuperação, sem olhar o que havia no dia. | `mtContextoHoje()` lê musculação, corrida, caminhada/bike, descanso de uma modalidade × descanso geral, último treino e grupos em recuperação. Carga só quando o grupo está no treino de hoje; corrida só cita recuperação de pernas, explicando a relação; descanso geral fala de descanso. A abertura do assistente também não chama mais de "dia de descanso" o dia em que só uma modalidade descansa. |

## 2. Etapa 2 — compartilhamento (parte 96)
- **Ocultar pesos** (musculação): Mostrar tudo · Sem pesos · Só a divisão (A, B, C… + grupos) · Exercícios sem carga (nome e séries). **Ocultar pace** (corrida/caminhada): tira ritmo e velocidade (um revela o outro); os outros números sobem, sem espaço vazio. Tudo é feito numa cópia dos dados do card: registros, histórico, volume e evolução não mudam (testado).
- **Mapa** (corrida, caminhada, bike): com GPS, o percurso verdadeiro enquadrado sozinho, com início e fim (um marcador só quando a volta termina no mesmo lugar). Sem GPS, ruas abstratas tracejadas, sem trajeto, e a legenda "Mapa ilustrativo · atividade sem GPS". Números com véu escuro por baixo para ficarem legíveis.
- **Natal** (1º/11 a 26/12) e **Ano Novo** (27/12 a 2/1), mesmas datas dos temas do app. Só aparecem na temporada e só quando o aluno escolhe; fora dela, a preferência guardada não é apagada e o card usa o Escuro. Com foto: moldura fina e brilhos nos cantos.
- Formatos 9:16, 4:5 e 1:1 preservados (testado pixel a pixel).
- **Limite:** os pesos ocultos valem para o card do treino de musculação. O card "Evolução de carga" de um exercício é, por definição, sobre a carga e não tem a opção.

## 3. Etapa 3 — abertura, carregamentos e Início (parte 97)
> **Atualizado depois:** a abertura ficou mais longa (~2,5 s, sem corte, espera o carregamento real) e a montagem do plano ganhou cenas próprias de musculação e de corrida (sem montanha). Ver `RELATORIO-RC18-AJUSTE-CARREGAMENTOS.md`.

- **Abertura:** a montanha do Início (mesmos traçados da `CENA`) é desenhada, a bandeira sobe com o M e a cena some (~1,6 s; um toque pula). Não roda de novo ao trocar de aba nem ao recarregar na mesma sessão; não roda com "reduzir movimento", com descanso do cronômetro em andamento nem com o diagnóstico de abertura na tela. Não espera nada: o app carrega por baixo. A bandeira do Início ganhou o M.
- **Carregamento por etapas:** a montagem do plano mostra uma etapa de cada vez (são as mesmas etapas reais de `buildingSteps` e o mesmo tempo de leitura de antes), com a trilha da montanha avançando por etapa concluída e a bandeira no fim. O PDF usa as mensagens reais do gerador como etapas; erro vira mensagem com "Fechar"; prazo de 40 s. Função genérica `mtEtapasAbrir` para outras operações.
- O cardápio é montado em milissegundos: **não** ganhou tela de espera, porque seria espera inventada.
- **Modalidade do dia:** só musculação → Musculação; só corrida → Corrida; as duas → Musculação; nenhuma → a última escolha do aluno. Uma vez por dia; não mexe com treino ou descanso em andamento nem depois de troca manual no dia. Desligável no Perfil.
- **Aniversário:** cartão compacto (≤ 110 px), nome em destaque, desenho fino nas cores do tema, brilho que pisca 3 vezes e para; sem emoji.
- **Frase do dia:** por padrão logo abaixo da saudação, mais compacta. Quem já organizou o Início mantém a ordem dele (os `INICIO_SLOTS` não mudaram).

## 4. Etapa 4 — sono e Meta Assistente (parte 98)
- **Sono anterior:** "Registrar ou corrigir outra noite" com as noites sem registro dos últimos 14 dias e qualquer data até 180 dias. A noite fica no dia em que a pessoa acordou (critério de sempre) e o formulário diz "noite de domingo (29/11) para segunda (30/11)". Mesmo formulário e mesma gravação de antes: não duplica, não mexe em outras noites, atualiza médias/gráfico/assistente e entra na junção entre aparelhos (testado: vale a edição mais recente). Data futura é recusada.
- **Personalidades:** Parceiro e motivador (padrão = o jeito de sempre, sem mudança), Direto e exigente, Calmo e equilibrado, Analítico e técnico. A redação muda num ponto único (`maReply` e o balão): abertura/fecho, emojis, frases de incentivo, cobrança do plano com os números reais (direto; não cobra junto de aviso de segurança), linha "Base:" com os dados reais (analítico), lembrete de que dias difíceis acontecem (calmo). **Frases de segurança e números nunca são removidos** (testado). Cálculos, limites e critérios são os mesmos.
- **Integração:** regras novas no motor, só com dados registrados: noites ruins + corrida forte hoje; pernas hoje + corrida de qualidade amanhã; cargas prontas para subir com recuperação ruim → segura a progressão; constância em várias frentes; água abaixo da meta nos dias anotados (dia sem anotação não é "não bebeu"). Pergunta nova "Visão geral", com cada área marcada como registrado, estimado ou sem registro. Sem diagnóstico.
- **Avisos importantes:** a orientação de recuperação de nível "atenção" de hoje e atividade com dados impossíveis vão para o assistente (balão e primeira mensagem ao abrir), não para um cartão no Início. O resto segue como antes.
- **Frases:** 36 frases novas em três tipos intercalados (motivação, reflexão, constância), sem culpa, sem "preguiça", sem emoji; só repetem depois de passar por todas. As frases de contexto (sequência, retomada) também foram suavizadas.
- **Limite:** a personalidade vale para as mensagens do assistente. Cartões do Início e telas de análise continuam com o texto de sempre.

## 5. Etapa 5 — carga e conquistas (parte 99)
- **Conceito da carga:** dois halteres = peso de UM halter (10 kg em cada mão → 10); um halter = o peso dele; unilateral em máquina = um lado; barra = total que você costuma anotar, sempre igual; máquina = número do aparelho; peso do corpo = só repetições (+ carga extra à parte, RC 3). **É como o app já contava**: o motor de volume continua carga registrada × repetições, sem dobrar (testado). O registro de séries agora diz "KG POR HALTER" e explica; o card diz "por halter".
- **Sem migração:** o histórico não foi tocado. O app não tem como saber se alguém, antes, anotou o total dos dois halteres; daqui para frente a tela orienta. Se quiser, avise os alunos nas notas.
- **9 conquistas secretas** (sono, alimentação, integração). Critérios objetivos; nenhuma premia dormir pouco, treinar demais ou comer menos. Contra registro falso, as sequências de sono e de refeições só contam o que foi anotado no dia (ou na manhã seguinte): preencher a semana inteira de uma vez não desbloqueia (testado). Aparecem pela fila de conquistas de sempre.
- **Limite:** "Prato Colorido" depende de alimentos acrescentados/trocados no registro do dia (a marcação simples da refeição do cardápio não diz o que foi comido).

## 6. Problemas encontrados além do pedido
- **Login antes do app-plus.js:** o login pode terminar antes de o `app-plus.js` acabar de carregar (já citado na RC 9). Nesse caso nenhum gancho de `bootAfterAuth` roda naquela abertura. A parte 97 aplica a modalidade do dia também nesse caso, e a 95 repara as atividades. Vale lembrar disso em recursos futuros.
- Abertura do assistente dizia "Hoje é seu dia de descanso" num dia só de corrida (corrigido junto do 5.1).
- O desenho antigo da semana quebrava em temas com cor em variável CSS (deixou de ser usado).

## 7. Testes executados
**Novos (Chromium sem tela, Firebase simulado, relógio controlado):**
- `testes/rc18-etapa1.py`: **37 ok, 0 falha**. Na RC 17, o mesmo arquivo dá 14 falhas, que reproduzem os erros relatados (FIT depois da nuvem, volta para a segunda, semana antiga, 11:11 deslocado, assistente).
- `testes/rc18-etapa2.py`: **26 ok, 0 falha**.
- `testes/rc18-etapas345.py`: **68 ok, 0 falha**.

**Regressão (suítes antigas, RC 17 × RC 18 no mesmo ambiente):** rc3, rc2, navegador, beta40, beta43, beta46, beta49, beta52, beta53, beta55 e beta64.
- O resultado é **idêntico nas duas versões**, falha por falha.
- `rc3` (com o jsPDF 2.5.2 no site de teste): 99/99 nas duas.
- `navegador`: 3 temas × 3 larguras × todas as abas e janelas. Nenhum erro, nenhuma página mais larga que a tela, nenhum ID repetido e nenhum texto com pouco contraste.
- As falhas que sobram são as mesmas nas duas versões e vêm do ambiente (o ZIP não traz alguns arquivos):
  - `fit_com_rpe.py`, as amostras `.fit` e o `rc4.py` não vieram;
  - comportamentos do Firebase simulado original (tela de acesso, token renovado).
- Não rodei `rc17-alimentacao`, `rc17-casa-dois-celulares` e `casa-dois-celulares`, porque dependem de arquivos ausentes (`rc4.py`, `mock-firebase-rede.js`).
- Também não rodei os testes em Node (`regras.js`, `sincronizacao.js`…), que não vieram no ZIP.

**Console:** sem erros de JavaScript nas suítes. Os únicos erros de rede são as fontes e o clima, bloqueados no ambiente de teste.

## 8. Depende de aparelho real (não testado em celular)
Nada foi testado em celular real. Os pontos abaixo pedem confirmação (roteiro em `ROTEIRO-DE-TESTES.md`, seção RC 18):
1. Botões do compartilhamento no **Redmi Note 10 Pro**: o problema não se reproduziu aqui.
2. Abertura em Android simples (fluidez) e no iPhone.
3. Nitidez dos cards (Mapa, Natal e Ano Novo) depois de postar no Instagram e no WhatsApp.
4. FIT real com GPS, de um dia para o outro e no segundo celular.
5. Seletor de data do "outra noite" (régua de datas da parte 34).
6. Tamanho do documento: com muitas corridas com GPS em 90 dias, o percurso resumido soma ~1,5 KB por atividade. O documento continua bem abaixo de 1 MB, mas confira em "Seus dados" depois de um tempo.

## 9. Publicação
1. Substituir no site: `index.html`, `app.js`, `app-plus.js` e `service-worker.js`. A versão é `2027-rc.18` nos 5 lugares.
2. Copiar `fonte/app-plus/95-…` a `99-…` para a sua pasta `fonte/app-plus/` e os testes novos para `testes/`. Se rodar o `python3 fonte/montar.py`, ele gera o mesmo `app-plus.js`.
3. Firestore: **nada a publicar.**
4. No celular: abrir o app, esperar a atualização (versão 2027 RC 18 no rodapé do Perfil) e seguir o roteiro.
