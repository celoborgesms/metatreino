# MetaTreino 2027 RC 36 — Etapa 2: correções críticas

Base: RC 35.13 (= repositório `celoborgesms/metatreino`, commit 703f831). Nada publicado.
Backup intacto da 35.13 em `backup-rc35.13/` (no ZIP, ao lado do projeto).

`firestore.rules` **não mudou**. Nenhuma coleção nova no Firestore: o registro de
notificações (`state.notif`) e as decisões do assistente (`state.assist`) ficam no
documento do próprio aluno (`usuarios/{uid}`), que já é dele.

## 0. Fontes = publicado (pré-requisito)

| Antes | Depois |
|---|---|
| `fonte/app-plus/` montava a RC 35.10; o `app-plus.js` publicado era a 35.13, editado direto | 35.11–35.13 trazidas para a parte `9999999-rc3511-3513-voltar-desbloqueio-sino.js` e para as partes 35.3/35.4/35.5/35.9 |
| `999999-rc34-a-mapa.js` (mapa 360° rejeitado) ainda nas fontes; `montar.py` o ressuscitaria | retirado das fontes |
| `rc35-mapa.test.js`: 22 ok / 1 falha | 23 ok / 0 |

Prova: `python3 fonte/montar.py --conferir` deu **IDÊNTICO byte a byte** ao `app-plus.js`
da 35.13 antes de qualquer correção. Depois disso, toda mudança foi feita só nas fontes e
montada com `python3 fonte/montar.py --versao 36` (versão nos 5 lugares).

## 1. Central de notificações

**Causa:** a central da 35.9 era recalculada a cada abertura com só 4 fontes (proposta,
treino remarcado, comunidade, conquistas). Treino perdido, pausa e frequência nunca
entravam. O aviso "Treinos que ficaram para trás" ainda tinha interruptor, mas quem o
gerava era o assistente antigo, desligado na 35.3 (`maNudge` devolve nada). Três camadas
escreviam o selo do sino (35.3, 35.4, 35.9).

**Correção (parte `rc36-b`):**
- Registro de acontecimentos em `state.notif` (até 60, 45 dias), sincronizado com a conta.
- Fontes reais: treino planejado não registrado, pausa (um aviso por faixa, não por dia),
  semana completa, semana passada com metade ou menos do plano, conquista, comunidade,
  proposta do Meta Assistente, treino remarcado.
- Mesma chave = mesmo fato: nunca repete. Fato que deixou de valer (treino registrado
  depois, conquista vista, proposta decidida) vira lido sozinho.
- Lidas e não lidas, "Marcar todas como lidas", grupos (Não lidas / Hoje / Últimos 7 dias /
  Anteriores) e tela vazia que explica o que o sino avisa.
- **Um dono só para o selo** (`mt36Sino`). As camadas antigas só pedem redesenho.
- Configurações › Notificações ganhou "Treinos e frequência" e "Propostas do Meta Assistente".

**Mensagens alternando nas Configurações — causa confirmada no navegador:** a linha de
baixo alternava entre "Poucos avisos, sem repetir o mesmo fato…" (35.9) e "Avisos curtos
aparecem no Início e no sino…" (35.3, `limparInterface`), e a 35.5 (`limparResiduo`)
trocava "Meta Assistente" por "Avisos do treino" em qualquer folha. As escritas da 35.3 e
da 35.5 foram retiradas das fontes; a 35.9 é a única dona. Teste: 6 s de amostragem com
o Perfil redesenhado e a seção reaberta — um texto só.

## 2. Meta Assistente separado do sino

**Causa:** a 35.3 fez `openAssistant()` abrir o sino; a 35.9 transformou o resto em
"Notificações". A inteligência local continuava no código, sem tela.

**Correção (parte `rc36-c`):** tela própria, em cartões guiados (sem chat, como decidido):
- ajuste sugerido para hoje (aplicar só hoje / manter como está / desfazer);
- pausa e plano de retomada;
- treinos da semana que ficaram para trás, sem cobrança ("não precisa repor");
- sinais do motor (recuperação, pronto para subir carga);
- cargas paradas; rotina abaixo do plano nas últimas 2 semanas; equilíbrio peito × costas;
  evolução de força (reconhecimento).

Cada cartão tem o porquê com os números. "Agora não" oculta por 7 dias e pode ser desfeito
em "Mostrar ocultos". Atalhos: Estou cansado / Pouco tempo hoje / Senti dor / Resumo da semana
(fluxos que já existiam, com desfazer). Entrada discreta ao lado do sino, com ponto quando há
algo que vale atenção. Nada muda no plano sem aceite; tudo local, sem API paga.

## 3. Treino em dupla e organização de equipamentos

**Causa reproduzida (teste `rc36-dupla.test.js` e no navegador):** o "feito" do dia é pela
letra do treino. "Desfazer a última organização" (`mtDuplaDesfazer`) devolvia a semana inteira
do backup, inclusive os dias passados: a letra feita na quarta ia para a sexta → sexta
"feita", quarta "pendente". Além disso, a função original gravava o plano reorganizado
durante a prévia da 35.6.

**Correção:** desfazer passa pela mesma trava da prévia (dias passados e treinos feitos
ficam onde estão); a prévia não grava nada. Não foi encontrada mistura de fichas entre as
duas pessoas: cada uma publica só um resumo de aparelhos por dia.

## 4. Pausa e retomada

**Causa:** quatro regras diferentes — Início (4+ dias, 70%), análise (7+ dias, "siga normal"),
RC 29.1 (7–13 dias 90%, 14–20 dias 80%) e o botão "Plano de retomada", que abria o resumo
da semana.

**Correção (partes `rc36-a` e `rc36-d`) — uma regra só, `MT36.pausaInfo`:**

| Faixa | Quando | O que o app sugere |
|---|---|---|
| curta | acima do intervalo normal da pessoa (seg/qua/sex: 5+ dias) até 6 dias | mesmas cargas, aquecimento extra, sem subir carga na próxima sessão |
| intermediária | 7–13 dias | 1 semana a ~90%, séries normais (números da RC 29.1) |
| intermediária | 14–20 dias | 2 semanas: ~80% com uma série a menos, depois ~90% |
| prolongada | 21+ dias | 2 semanas: ~55–80% com uma série a menos, depois +15 pontos |
| sem base | menos de 2 dias de treino nas 6 semanas antes | é começo, não retomada: carga leve |

Ajustes por nível (iniciante −5; avançado +5 na prolongada) e regularidade.
- Tela do plano de retomada de verdade: etapas com "você está aqui", próximos 3 treinos com
  séries × repetições e carga sugerida (com a carga de antes ao lado), regras e progressão.
  Corrida tem plano próprio por volume.
- **Sem dívida de treino:** treino planejado dentro da pausa, ou antes do dia da volta, não
  conta como falta (pendentes, cartões e notificações).

## 5. Navegação (Acesso rápido)

**Causa:** os atalhos do Perfil chamavam `cfgIr('sons')`, que abre a seção dentro da
engrenagem; o voltar sempre ia para o menu da engrenagem.

**Correção:** `cfgIr(k, semHistorico, origem)` guarda a origem. Vindo do Acesso rápido, a
seta e o voltar do Android levam ao Perfil; pela engrenagem, ao menu (como antes).

## Testes

**Simulados (Chromium headless + Firebase simulado do projeto, relógio controlado):**
- Regressão: 90 telas (7 abas + 8 telas novas/alteradas) × contas antiga e nova × 320/360/412 px:
  **0 erros de página, 0 conteúdo vazando da tela, todas as telas com conteúdo**.
- Conta nova sem histórico: sino sem selo, nenhuma notificação, nenhum cartão inventado.
- Treino planejado não registrado (sábado) → notificação "Treino não registrado" e cartão no assistente.
- Pausas de 5, 12, 16 e 23 dias com relógio simulado: faixa, carga e cartão coerentes nas
  quatro telas (Início, assistente, plano, registro); nenhuma falta cobrada durante a pausa.
- Configurações: alternância eliminada. Acesso rápido: seta e voltar do Android → Perfil.
- Dupla: desfazer real no app mantém quarta feita e sexta pendente.

**Lógica em Node:** 25 arquivos de teste. Novos: `rc36-nucleo` 44/0, `rc36-dupla` 11/0.
Antigos: todos passam, exceto `rc351-descanso` (13/1), que **já falhava igual na 35.13**:
a verificação "sem RC36" é uma trava antiga de versão, não um defeito.

**Não testado aqui (depende de aparelho ou de serviço real):** Android físico, Firebase real
(sincronização entre dois celulares, regras publicadas), notificação do sistema, instalação
e atualização do PWA, uso offline no aparelho. Recomendado: abrir em dois celulares com a
dupla ligada e conferir o desfazer; deixar o app parado alguns dias e conferir o sino.

## Arquivos alterados

- Novos: `fonte/app-plus/9999999-rc36-a-nucleo.js`, `-b-notificacoes.js`, `-c-assistente.js`,
  `-d-retomada-navegacao.js`, `9999999-rc3511-3513-voltar-desbloqueio-sino.js`,
  `testes/rc36-nucleo.test.js`, `testes/rc36-dupla.test.js`.
- Editados nas fontes: legado 01–94 (estadoTreino, cartão do Início, botões de retomada,
  dupla), 29.1 (percentual redundante), 29.2-b (navegação), 35.3, 35.4, 35.5, 35.6, 35.7-A, 35.9.
- Retirado: `999999-rc34-a-mapa.js`.
- Montados: `app-plus.js`; versão 2027 RC 36 em `app.js`, `service-worker.js`, `index.html`.

## Publicar esta versão (quando autorizar)

1. No GitHub, substitua na raiz: `index.html`, `app.js`, `app-plus.js`, `service-worker.js`
   (os quatro juntos — a versão precisa ser igual nos quatro). `fonte/`, `testes/` e `docs/`
   são opcionais para o site, mas mantêm o projeto sustentável.
2. Regras do Firestore: nada a publicar.
3. Para voltar à 35.13: suba de novo os quatro arquivos de `backup-rc35.13/`.
