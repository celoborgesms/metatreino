# MetaTreino 2027 RC 36.6 — revisão a partir dos prints reais da RC 36.5

Versão de trabalho (não é a versão final). Base: RC 36.5, guardada como referência em `backup-rc36.5`.
Nada foi publicado no GitHub e nada foi alterado no Firebase.

## Resumo do que mudou

| # | Problema no print | O que foi feito | Onde |
|---|---|---|---|
| 1 | Meta Assistente e Notificações separados, com o mesmo fato nos dois | **Central única** no sino, com duas áreas: **Para você** (assistente) e **Notificações** (histórico). Pausa, proposta, treino não registrado e frequência viram aviso curto que leva ao cartão. Ver "Para você" marca esses avisos como lidos. O número do sino é a soma das duas áreas, sem contar o mesmo fato duas vezes. Histórico, lida/não lida e configurações preservados. | `rc36-a-nucleo`, `rc36-b-notificacoes`, `rc36-c-assistente` |
| 2 | Assistente repetitivo e contraditório ("não suba carga" + "3 exercícios prontos para subir") | Foco do dia no topo, cruzando plano de hoje, pausa, recuperação geral e muscular, check-in e próximo treino. Com pausa ou recuperação baixa, "subir carga" e "exercício parado" saem e viram motivo no cartão principal. **Agora não** diz até quando e em que situação volta antes. **Recusar** só volta se a situação mudar. **Aplicar** faz uma mudança real (proposta do dia, semana de retomada) e **Desfazer** volta atrás. Tudo que foi ocultado ou recusado fica listado e pode voltar. | `rc36-c-assistente` |
| 3 | "METATRE…" e "32° Ensol…" cortados no cabeçalho | Reorganizado: o botão próprio do assistente saiu (central única). O clima desceu para junto da saudação, completo: ícone, temperatura, descrição e dica. O topo ficou com logo, METATREINO inteiro, sino e foto. | `rc366-a-cabecalho` |
| 4 | Check-in só em meias horas, só "acordei várias vezes", sem dias anteriores | Sono em horas e minutos. Despertares (quantas vezes) e tempo acordado no meio da noite, fora das horas de sono. A qualidade é estimada pelo que você informa, e dá para corrigir com "Usar a estimativa" para voltar. Check-in dos últimos 14 dias com seletor de data e aviso "Editando o check-in de…". A recuperação e o histórico de 14 dias são recalculados, e tocar numa barra do histórico abre aquele dia. Todos os campos são opcionais, e não há segundos no sono. | `rc36-e`, `rc36-f` |
| 5 | "6 h 2.2999999999999545 min" no calendário | Formatação única (`MTFmt`), que arredonda antes de dividir e usa vírgula. A varredura automática não achou número quebrado em 260 telas. Setas do mês redesenhadas (círculos iguais, ícone vetorial, alinhadas). | `rc36-0-formato`, `rc36-i-calendario` |
| 6 | Três entradas para a mesma tela da comunidade | Saiu o ícone duplicado do topo. Fica um bloco "Comunidade · @usuário ›" (feed e perfil social). Seguidores e seguindo abrem Pessoas na lista certa. As solicitações pendentes aparecem no bloco. O segundo botão virou "Compartilhar atividade". | `rc366-b` |
| 7 | "Seus dados": linhas só com ícone e seta | Causa na fonte: com emojis coloridos, o nome da linha virava ícone (`rc30-d`). Agora cada linha tem ícone, nome, descrição curta, valor e seta, e abre pelo teclado também. | `rc30-d`, `rc366-b` |
| 8 | Padrão e Tudo iguais; Personalizado sem volta | Três modos distintos, no Início e no Progresso. **Padrão** é o recomendado, na ordem original. **Tudo** mostra todos os blocos, na ordem original. **Personalizado** é guardado à parte: trocar de modo e voltar devolve exatamente o que você montou. Persiste ao reabrir. No Básico, Personalizado aparece com selo Premium. | `rc366-b` |
| 9 | Conquistas com contador próprio na aba | Uma fonte só (`state.conqPend`). A notificação abre a conquista certa. Lida na central = vista em Conquistas, e o contrário também. A aba Desafios mostra só um ponto: o número fica no sino. | `rc36-b`, legado (cqIndicadores) |
| + | Tom de pele: as seis opções mostravam o mesmo halter | As amostras usam 💪 🏃 👋 no próprio tom e ficam protegidas do conversor de ícones. A troca vale na hora, sem recarregar, inclusive nas imagens geradas (canvas). Objetos (🏆 🔥 💧, halter) não mudam. O halter não aceita tom: ele é objeto (o emoji com tom é 🏋️, uma pessoa). | `rc366-b`, `app.js` |

## Testes

**Automatizados (Node):** 28 arquivos, 989 asserções, 0 falhas. São novos `testes/rc366.test.js` (formatação, avisos curtos, conquistas) e casos de sono, despertares, qualidade estimada e histórico recalculado em `rc36-recuperacao.test.js`.

**Navegador simulado (Chromium, Firebase simulado):**
- Regressão: 260 telas (26 telas × 2 contas × 320/360/390/412/768 px), 0 problemas. Ela verifica erros de página, texto vazando a largura, número quebrado na tela, nome do app cortado e linhas sem nome em Seus dados. As durações foram propositalmente "quebradas", como as importadas do relógio.
- Reprodução do print, antes e depois: a RC 36.5 mostrou `10 h 16.09999999999991 min`; a RC 36.6 mostra `10 h 16 min`.
- Cenários dos prints: 30 de 30 OK. Incluem central, Agora não, Recusar com reabertura do app, a volta quando a pausa muda de faixa, Aplicar e Desfazer da semana de retomada, conquista aberta pela central com o lido sincronizado, check-in com minutos, despertares, qualidade estimada e corrigida, e dia anterior com histórico recalculado.
- Personalizar: Padrão, Tudo e Personalizado distintos, a volta da personalização guardada e a persistência ao recarregar (Início e Progresso).
- Página /conheca: 33 de 33. Offline: recarrega sem rede com a versão 36.6.

**Precisa de aparelho real (não feito aqui):**
- aparência do tom de pele com a fonte de emoji do Android (no Chromium de teste, 🏃 não muda de cor);
- cabeçalho com a fonte do sistema em tamanho grande;
- toque nas setas do calendário e nos passos do check-in;
- comunidade ativa (no teste ela está desativada; o bloco novo foi conferido pelo código e pelo estado sem comunidade).

## Firebase

**Nenhuma mudança nas regras.** Tudo que é novo fica no documento do próprio usuário (`usuarios/{uid}`), que o dono já pode gravar: `state.assist.recusados`, `state.assist.vistos`, campos novos do sono em `state.recup.c`, `state.inicioPersonal` e `progressoMod[..].modo/personal`. `firestore.rules` é idêntico ao da RC 36.5 e ao original.

## Diferenças em relação à RC 36.5

- 2 partes novas (`rc366-a-cabecalho`, `rc366-b-perfil-dados-telas`) e 1 núcleo novo (`rc36-0-formato`).
- Alterados na fonte: `rc36-a`, `rc36-b`, `rc36-c` (reescrito), `rc36-e`, `rc36-f`, `rc36-i`, `rc30-d`, legado (indicador da aba Desafios) e `app.js` (tom no canvas).
- Dados antigos continuam valendo. Ocultos antigos do assistente são lidos. O "acordei várias vezes" das 36.1–36.5 continua contando. Personalizações do Progresso feitas antes viram "Personalizado", e quem nunca mexeu continua vendo tudo ("Tudo").
- Avisos já gravados no histórico mantêm o texto antigo; o botão deles agora leva a "Para você".
