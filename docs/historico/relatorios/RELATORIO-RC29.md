# MetaTreino 2027 RC 29 — Relatório técnico

**Base:** `MetaTreino-2027-RC28.1-FINAL.zip`. Decisões do Marcelo de 10/12, aplicadas sem novas rodadas de prévias.
**Rollback:** o ZIP da RC 28.1 não foi alterado. Voltar = publicar de novo os 4 arquivos dele (`index.html`, `app.js`, `app-plus.js`, `service-worker.js`).
**Regras do Firestore:** nada muda. **Dados:** só a reconstrução de conquistas grava algo novo, e só acrescenta (seção 5).

---

## 1. Fonte remontada: provada byte a byte

O ZIP não trazia as partes 01–94 de `fonte/app-plus/` nem o `montar.py`.

- **As partes 01–94 foram copiadas sem nenhuma mudança** do `app-plus.js` da RC 28.1 para `fonte/app-plus/01-94-legado-extraido-rc28.1.js`. Elas ficavam entre a parte 00 e a parte 95.
- **O `fonte/montar.py` foi recriado.** Ele junta as partes em ordem alfabética, confere a sintaxe com `node --check`, confere as versões e aceita `--versao N` e `--conferir ARQ`.
- **Prova, antes de qualquer alteração:** a montagem das 26 partes gerou **2.605.712 bytes, sha256 `7cba864a…c335`**. É o mesmo valor do `app-plus.js` tirado direto do ZIP. Resultado: **idêntico byte a byte**.
- **Em `app.js`, `index.html` e `service-worker.js` só a versão mudou:** 4, 6 e 2 linhas, conferidas por comparação.

**Continuam fora do ZIP, como já estavam na RC 28.1:**
- `manifest.json`;
- os ícones;
- `jspdf.umd.min.js`;
- o `firestore.rules` completo.

Nenhum deles mudou: os do seu site continuam valendo.

Para os testes, o kit (`testes/rc18-kit/`) recebeu uma cópia do jsPDF 2.5.2 (MIT, baixada do npm). Ela é só para o site de teste.

## 2. Arquivos

| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/99991-rc29-treino.js` | **novo**: bipes do descanso, preparação, correções do treino, cartão de descanso do Início |
| `fonte/app-plus/99992-rc29-inicio.js` | **novo**: Semana no cabeçalho com os números dos dias |
| `fonte/app-plus/99993-rc29-mapa.js` | **novo**: desenho anatômico, cor por intensidade, modo Recuperação |
| `fonte/app-plus/99994-rc29-conquistas.js` | **novo**: catálogo revisado e reconstrução segura |
| `fonte/app-plus/99995-rc29-temas.js` | **novo**: unificação de temas com migração |
| `fonte/app-plus/01-94-legado-extraido-rc28.1.js`, `fonte/montar.py` | **recriados** (item 1) |
| `fonte/app-plus/00-base-utilitarios-ganchos.js`, `app.js`, `index.html`, `service-worker.js` | versão **2027 RC 29** |
| `app-plus.js` | gerado pelo `montar.py` (não foi editado à mão) |
| `testes/rc29.py` | **novo**: 82 verificações |
| `testes/rc3.py`, `rc21-revisao.py`, `rc22.py`, `rc25.py` | ajustados ao comportamento novo **aprovado** (item 7) |
| `NOTAS-DA-VERSAO.md`, `MAPA-DO-CODIGO.md`, `ROTEIRO-DE-TESTES.md` | atualizados |
| `RESULTADOS-TESTES-RC29.txt`, `previa-rc29-antes-depois-1.png` e `-2.png` | **novos** |

## 3. Treino (Etapa B)

### Contagem final do descanso: 10 s, um bip por segundo

**Como funciona:** os 10 tiques são **agendados no relógio do áudio** quando o descanso começa, na mesma lista do som do fim (`restSomAgendado.nodes`). Com isso:
- **Nada se repete:** a tela redesenha 4 vezes por segundo, mas o redesenho não toca nada. Teste: 40 redesenhos e nenhum som novo.
- **Pausar, Pular, ✕, fim do descanso e "Sem som"** cancelam tudo pelo mesmo `restCancelaSom` de sempre.
- **Continuar, +15 s e −15 s** reagendam. Teste: continuam 18 notas, não 36.
- **Descanso mais curto que 10 s:** só os bipes que cabem.

**O som:** senoide de 70 ms, mais baixa que o som do fim. Do 10 ao 4, tom grave. No 3-2-1, um tom acima.

**O fim do descanso não mudou:** som escolhido, duração, volume, vibração e aviso continuam iguais.

**Perfil › Som do cronômetro:**
- "Bipes ligados / Sem bipes";
- "Vibrar no 3-2-1" (desligado por padrão; só aparece se a vibração funciona no aparelho);
- "Preparar 5 s antes / Começar na hora".

O botão de som do cronômetro desliga tudo.

**Limites (não testados em celular):**
- Com o app em segundo plano, fechado ou com a tela bloqueada, o navegador pode não tocar.
- Depois de reabrir o app no meio de um descanso, o som só volta no primeiro toque na tela. É uma exigência do navegador, e o app reagenda os bipes sozinho nesse toque.
- Não sei se o bip abaixa ou pausa a música do aluno: isso só dá para ver no Android (roteiro T5).

### Preparação de 5 s (prancha, isometrias)

- **Só vale** para os exercícios medidos em tempo (`exUsaTempo`). Os exercícios de carga e repetições não mudam (testado com o supino).
- **Ao tocar no ⏱ da série:**
  - aparece "Prepare-se", com o número grande, uma barra e um tique a cada segundo;
  - no fim, o "Já!" (dois tons);
  - o cronômetro oficial começa no **horário do "Já!"**: a preparação nunca entra no tempo gravado. Teste: 3 s depois do "Já!", a série marca 3 s.
- **Botões durante a preparação:** "Começar já" pula o que falta; "Cancelar" não grava nada.
- **Toques repetidos não reiniciam** nem a preparação nem a contagem.
- **Sair do registro pausa a preparação e guarda o que falta.** Vale para Voltar, outra janela por cima ou app em segundo plano. Ao reabrir o exercício, aparece "Preparação pausada" com **Retomar** e **Cancelar**.

**Comportamento que não mudou:** fechar o registro durante a **contagem oficial** continua descartando a contagem, como já era. A sua decisão falava da preparação, então não alterei essa regra.

### Correções (todas reproduzidas na RC 28.1 e conferidas na RC 29)

| Problema na RC 28.1 | Agora |
|---|---|
| Tocar de novo no ⏱ da série que estava contando zerava a contagem (5 s → 0 s) | O toque é ignorado |
| Com outra janela por cima do registro, a contagem continuava escondida | Pausa e guarda o tempo; ao voltar: Retomar, Concluir ou Descartar |
| O botão de vibração do descanso trocava o registro de séries pela tela "Som do cronômetro" | Só liga e desliga, com um aviso curto |
| O descanso ficava abaixo da dobra no registro de séries | Fica **no topo**, compacto, e **fixo ao rolar** |
| "Reiniciar descanso" aparecia junto com o descanso rodando | Some enquanto há descanso e volta quando ele acaba |
| Início, dia de descanso da corrida: o título do cartão espremido em 77 px (seu print) | Todos os blocos abaixo do título ocupam a linha inteira |

**Extras no registro de séries:**
- a próxima série a fazer ganha destaque discreto e o ✓ fica na cor principal;
- os números ficam um pouco maiores.

**Ao chegar no alvo** de um exercício por tempo: 3 tiques e um som curto, além da vibração que já existia.

### Zoom

Mantido bloqueado, como você decidiu. Os campos continuam com 16 px, e o teste C3 da RC 28 passou de novo.

Não achei outra restrição de acessibilidade criada por essa configuração. O próprio Chrome do Android oferece "Forçar zoom" nas opções de acessibilidade para quem precisar.

## 4. Início (Etapa C)

**O que não mudou:**
- a cena (montanha, clima, bandeira com o M, datas especiais);
- a saudação e a mensagem.

Não há personagem.

**A Semana:**
- sobe para **logo depois da saudação**, integrada ao fundo do cabeçalho (sem cartão nem borda);
- ganha o **número de cada dia**, com o dia de hoje destacado;
- mantém tudo o que já tinha: mesmos marcadores (musculação, corrida, calistenia, dia duplo), mesmo toque (abre o dia ou a atividade), lista dos dias com 2 ou mais atividades, barra e legenda.

**Personalização:**
- **Quem reordenou o Início** mantém a Semana onde a colocou, agora com os números.
- **Quem ocultou a Semana** continua sem ela.
- No **modo computador**, nada muda de lugar.

**Texto da saudação:** sai o "(toque em … no seletor abaixo)", porque o cartão do dia já tem "Ver …".

**Testado:** sem rolagem lateral em 320 e 412 px; sem erros nos 11 temas.

## 5. Mapa corporal e conquistas (Etapa D)

### Mapa

Continua sendo o mesmo atlas em SVG. Ficam iguais:
- as mesmas **18 chaves** de músculo (`MM_INFO`) e o mesmo `viewBox`;
- o toque, a ficha e o PDF continuam funcionando;
- o mapeamento dos exercícios (`mmMusculosDe`).

**O que mudou no desenho:**

- **Proporção atlética** para os três corpos (masculino, feminino e neutro): ombros e tórax mais largos, a mesma cintura, coxas e panturrilhas mais cheias, braços mais encorpados.
- **Músculos redesenhados:**
  - peitoral em leque até a inserção;
  - deltoide em capuz;
  - bíceps fusiforme;
  - oblíquo externo numa peça só (antes eram 3 blocos);
  - quadríceps com vasto lateral, reto femoral e vasto medial em "gota";
  - sartório cruzando a coxa;
  - infraespinal sobre a escápula;
  - grande dorsal em "V".
- **Fibras** em cada músculo, **volume** em cada peça (luz no alto, sombra nas bordas) e uma silhueta mais clara, menos "manequim".
- **Cor = intensidade**, numa escala vermelho-músculo:
  - Últimos 7 dias: 1–5, 6–11 e 12 ou mais séries.
  - Treino de hoje e exercício: principal forte, secundário médio, estabilizador tracejado.
  - Só ficam coloridos os músculos com séries registradas (testado).
- **Aba nova "Recuperação":**
  - mostra "X dias sem treinar" e "Y músculos descansados";
  - o estado de cada músculo vem da última vez em que ele foi principal: menos de 48 h, recuperando (menos de 72 h, ou menos de 96 h depois de 10 ou mais séries) ou descansado;
  - a corrida conta para as pernas pela regra que já existia na Beta 58;
  - o texto deixa claro que é uma estimativa.

### Conquistas

**Catálogo: 51 conquistas** (antes 30). Voltaram 21:

| Grupo | Conquistas que voltaram |
|---|---|
| **Secretas (10)** | Segunda Não Assusta, Antes do Galo, Coruja Fitness, Sabedoria, Sem Pressa, Ano Novo Corpo Novo, Dose Dupla, Azar é Não Treinar, Espírito Natalino, Faz-Tudo |
| **Recordes e marcos** | Nova distância, 500 km correndo, 500 km pedalados |
| **Calistenia** | Um Minuto Firme; **Primeira Habilidade** e **Especialista** (especiais) |
| **Híbrido** | Híbrido de Verdade |
| **Dupla** | Um Apoia o Outro, **Dupla de Ferro** (especial), Mais Fortes Juntos (secreta), Quatro Semanas Juntos |

**Agora são 13 secretas.** "Clube dos 100" e "Sem Drama" viraram marcos: eram metas conhecidas, não descobertas.

**Não voltaram:**
- as de abrir o app (Capicua, Halloween);
- peso corporal;
- sono e alimentação;
- os degraus repetidos de quilômetros e de contagem;
- Modo Turbo;
- Começou Certo;
- Sofá Que Espere;
- Dia Completo (repete a Dose Dupla);
- e as demais conquistas de grupo.

**Reconstrução segura** (uma vez por conta, `state.rc29Conq`):

1. **Cópia de segurança antes de gravar:** conquistas, datas e medalhas vão para `state.rc29ConqBackup` e para o aparelho (`mt_rc29_conq_backup_<conta>`).
2. **Evidência:** são as **mesmas regras do app**. As verificações de conquista rodam com um "coletor" no lugar do desbloqueio: nada é gravado, nenhum desafio do mês é avaliado e nenhuma fila ou aviso é criado.
   - "Nova distância" era dada só no momento da corrida; agora é recalculada pelo histórico.
3. **Data:** é a do **primeiro registro que cumpriu o critério**. Exemplos dos testes: 03/11 às 05h20 para Antes do Galo; a sexta-feira 13/11 para Azar é Não Treinar.
   - Quando o histórico não guarda mais o momento (limpeza de 90 dias, critério de semanas ou de grupo), a data é a da recuperação e fica marcada como aproximada (`state.trophyReconst`).
   - **Nenhuma data é inventada.**
4. **Só acrescenta:**
   - nenhuma conquista existente sai;
   - nenhuma data existente muda;
   - as medalhas ficam intactas;
   - as conquistas revogadas antes continuam fora;
   - não há uma comemoração por conquista: só um aviso e uma nota na tela de Conquistas.
5. **Proteção até a reconstrução rodar:** até lá, as conquistas que voltam não são dadas pelo caminho normal (senão sairiam com a data de hoje).
   - Se a nuvem demorar a responder, a reconstrução roda antes da primeira conferência de conquistas com dados.
   - Conta sem nenhum registro: nada é marcado, e a reconstrução tenta de novo depois.
   - Para conferir sem gravar: `rc29ConqPrevia()`.

**Limite:** as conquistas de **dupla e de desafio juntos** dependem dos horários publicados pelo parceiro. Sem esses dados no aparelho, elas não são reconstruídas; voltam a ser ganhas normalmente.

## 6. Temas (Etapa E): de 13 para 11

**Unificados:**
- **Oceano → Clássico:** mesma estrutura, só muda o tom do destaque.
- **Aurora → Ametista:** os dois são violetas. Fica o Ametista, que é o mais trabalhado e **passa a ser grátis**. Assim, quem usava a Aurora não perde nada e não cai num tema pago. O Coral continua Premium.

**Ficam 9 permanentes:** Brasa, AMOLED, Ardósia, Clássico, Ametista, Vinho, Claro, Areia e Coral. Natal e Ano Novo continuam como experiência da temporada, sem mudança.

**Migração:**
- Usa o mecanismo da RC 25.1 e troca o tema no aparelho e na conta.
- `normalizaTema` entende os nomes antigos: uma cópia antiga com "oceano" mostra o Clássico, nunca o tema padrão.
- A escolha antiga fica guardada em `prefs.temaUnificado`, e a pessoa vê um aviso **uma vez**.

**CSS antigo:** as cores de Aurora e Oceano continuam no `index.html` nesta versão. Assim, uma página antiga em cache não fica sem cor. Elas podem sair numa próxima versão.

## 7. Testes (navegador simulado; **nenhum em aparelho físico**)

- **`testes/rc29.py`: 82 ok, 0 falhas.** Cobre as seções B, C, D e E.
- **Regressão completa: 863 verificações, 0 falhas.** A varredura do navegador também passou: largura 0, janelas 0, ids repetidos 0, contraste 0.
- **4 testes antigos ajustados**, porque o comportamento mudou de propósito:
  - `rc21-revisao` e `rc25`: a Semana agora vem antes do treino de hoje;
  - `rc22`: o catálogo é 30 + 21;
  - `rc3`: usa a Ardósia no lugar do Oceano e confere o cronômetro com a preparação desligada (a preparação tem teste próprio).
- **Um problema achado e corrigido durante os testes:** na primeira versão, a coleta de evidências avaliava os desafios do mês e criava 15 "novidades". Agora ela roda sem efeitos e a varredura voltou a 0.
- **Desempenho:** abertura pronta em 351 ms (na RC 28.1, entre 308 e 555 ms).
- **Antes e depois:** `previa-rc29-antes-depois-1.png` (Início, descanso da corrida, registro de séries) e `previa-rc29-antes-depois-2.png` (mapa de frente e de costas).

**O que não deu para testar aqui:**
- som e vibração reais no celular;
- bipes com a tela bloqueada ou com música tocando;
- a reconstrução com uma conta real antiga no Firebase;
- o iPhone.

O roteiro do celular está em `ROTEIRO-DE-TESTES.md`, seção RC 29 (T1 a T14).
