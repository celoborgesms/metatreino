# MetaTreino 2027 RC 36.5 — VERSÃO FINAL do ciclo RC 36

Base: RC 35.13 (repositório `celoborgesms/metatreino`, commit 703f831). Versões intermediárias
RC 36 → 36.1 → 36.2 → 36.3 → 36.4 → 36.5, nenhuma publicada. Este pacote substitui o
site inteiro de uma vez.

**Firebase: nenhuma alteração necessária.** Detalhes na seção "Firebase".

## 1. O que foi corrigido

| Problema relatado | Causa encontrada | Correção |
|---|---|---|
| `app-plus.js` não saía das fontes | 35.11–35.13 editadas direto no compilado; mapa 360° (RC 34) ainda nas fontes | Fontes iguais ao publicado (provado byte a byte), mapa 360° retirado; daí em diante só nas fontes |
| Sino quase nunca avisa | Central com 4 fontes e sem histórico; o gerador de "treino perdido" estava desligado desde a 35.3 | Registro de acontecimentos com histórico, lidas/não lidas, sem repetir; fontes reais |
| Duas mensagens alternando em Configurações › Notificações | 35.3 e 35.5 reescreviam o texto da 35.9 | Um dono só; texto estável |
| Meta Assistente misturado com notificações | 35.3 fez o assistente abrir o sino | Tela própria em cartões guiados, separada do sino |
| Dupla: quarta feita vira pendente, sexta pendente vira feita | "Desfazer a última organização" devolvia a semana inteira, inclusive dias passados; a prévia gravava o plano intermediário | Organizar e desfazer só mexem no futuro; prévia não grava |
| "5 dias sem treinar" com plano de retomada vazio | 4 regras diferentes (Início, análise, RC 29.1, botão que abria o resumo) | Regra única em faixas, plano de retomada real, sem dívida de treinos |
| Voltar do Acesso rápido ia para a engrenagem | Nenhum registro de origem | Volta ao Perfil (seta e botão do Android) |
| Busca da biblioteca não achava exercícios | Trecho exato, sem sinônimos | Busca tolerante (nomes populares, inglês, siglas, erro de digitação) |
| Vídeo errado podia ser associado | Busca automática aceitava qualquer vídeo com pontos > 0 | Exige o nome do exercício no título |
| Cargas aparecendo no cartão de compartilhamento | Padrão "mostrar tudo" | Padrão "sem pesos"; mostrar é escolha da pessoa |
| /conheca desatualizada | Capturas com o chat removido na 35.3; "Prontidão" | Capturas novas, textos e FAQ atualizados |

## 2. O que é novo

- **Recuperação inteligente** (Início, Progresso, detalhe com mapa muscular), com check-in opcional.
- **Meta Assistente** em cartões guiados, com o porquê de cada sugestão e aceitar, recusar, desfazer ou ocultar.
- **Central de notificações** com histórico.
- **Plano de retomada** com exercícios, séries, repetições, carga e progressão.
- **Calendário do mês** refeito, com filtros e detalhe do dia; **SEG 14** nos dias de Treinos.
- **Tri-set**, **aquecimento com carga real**, **tela de entrada da Minha ficha**.

## 3. Recuperação inteligente — como funciona

- Cada série deixa carga nos músculos (principal 1, secundário 0,5, estabilizador 0,2), ajustada pelo esforço.
- Corrida, pedal e caminhada carregam as pernas por minutos × intensidade. Caminhada leve ≈ ¼ de uma corrida do mesmo tempo. Importado + manual no mesmo horário conta uma vez.
- A carga se dissipa: até ~95% em 72 h nos músculos grandes, 36–48 h nos pequenos; mais devagar se a sessão foi maior que o habitual.
- Referência individual: a sessão forte típica de cada músculo nas últimas 6 semanas.
- Nota 0–100 com motivo para cada ponto. Faixas: 90+ muito boa, 75–89 boa, 60–74 moderada, 40–59 baixa, < 40 muito baixa.
- Sono: horas comparadas ao habitual da pessoa (mediana; 7,5 h até haver 5 noites; alvo mínimo 7 h), qualidade, despertares e dívida de 3 noites.
- Honestidade: menos de 3 treinos em 28 dias e sem check-in → sem nota. Sem check-in, a nota parte de 90. Confiança sempre visível. Aviso de que não é avaliação médica.
- Recomendação do dia cruza a nota com os músculos do treino planejado ("pode seguir", "sem buscar recorde", "X ainda em recuperação", "versão leve", "priorize o descanso").

## 4. Retomada — regra única

| Faixa | Quando | Sugestão |
|---|---|---|
| curta | acima do intervalo normal da pessoa, até 6 dias | mesmas cargas, aquecimento extra, sem subir carga na próxima sessão |
| intermediária | 7–13 dias | 1 semana a ~90% (números da RC 29.1) |
| intermediária | 14–20 dias | ~80% com uma série a menos, depois ~90% |
| prolongada | 21+ dias | 2 semanas (~55–80%, depois +15 pontos) |
| sem base | sem rotina antes | é começo: carga leve |

Treino planejado dentro da pausa não vira falta.

## 5. Limpeza feita (só o que foi comprovado)

- Retirado das fontes: camada do mapa 360° (RC 34); 5 desenhos sobrepostos do cartão de Prontidão (RC 27, 34, 35.2, 35.3, 35.8); botão de chat da RC 33; duas camadas do calendário (B18, B55); escritores concorrentes do sino e das Configurações (35.3, 35.4, 35.5); percentual redundante da RC 29.1.
- Retirado da página: `conheca/img/vetor.webp` (personagem removido do app). `assistente.webp` foi refeita.
- Retirado da raiz: `RELATORIO-RC35.12.md` (cópia idêntica de `docs/RELATORIO-RC35.12.md`).
- Recolocado: cartão "Comunidade" da /conheca (escondido por padrão), para o interruptor `comunidade` do `config.js` voltar a funcionar.
- Nenhum dado de usuário é apagado. Chaves novas no documento do aluno: `notif`, `recup`, `assist`.

## 6. Testes

**Simulados** (Chromium headless + Firebase simulado do projeto, relógio controlado):

- Regressão: 102 telas (abas + telas novas) × contas antiga e nova × 320/360/412 px → 0 erros de página, 0 conteúdo vazando, todas com conteúdo.
- Conta nova: sem nota inventada, sem notificação falsa, sem cartão inventado.
- Treino planejado não registrado → notificação e cartão no assistente.
- Pausas de 5, 12, 16 e 23 dias → faixa, carga e textos coerentes; nenhuma falta cobrada.
- Configurações: texto estável. Acesso rápido: volta ao Perfil.
- Dupla: desfazer real mantém quarta feita e sexta pendente.
- Recuperação: perna pesada, corrida longa, caminhada, pedal, check-in, dor por região.
- Calendário: feito, importado, fora do plano, planejado, filtros, detalhe do dia.
- Offline: com a rede cortada, o app recarrega a 36.5 do cache.
- /conheca: 33/33 (9 tamanhos de tela, links, contraste, acessibilidade, imagens, cache).

**Lógica em Node:** 27 arquivos, 952 verificações, 0 falhas. Novos: `rc36-nucleo` 44, `rc36-dupla` 11,
`rc36-recuperacao` 42, `rc36-busca` 32. Ajustados: `rc351-descanso` (trava de versão presa à
35.x) e `conheca.py` (ordem das imagens da galeria).

**Não testado (precisa de aparelho/serviço real):** Android físico; sincronização real entre dois
celulares (dupla e notificações em dois aparelhos); notificação do sistema; regras publicadas no
Console; YouTube real; instalação e atualização do PWA no aparelho. Roteiro sugerido em
`docs/PUBLICAR-RC36.5.md`.

## 7. Firebase

- **Nenhuma alteração necessária.** Os dados novos ficam no documento do próprio aluno
  (`usuarios/{uid}`), cuja regra não limita campos.
- O `firestore.rules` do projeto foi mantido igual ao original.
- Achado: esse arquivo (Beta 49) não tem a comunidade nem `cuponsPromo`, `videosAutomaticos`
  e `feedbackSaida`. O conjunto completo (RC 34/35.3), recuperado do histórico do GitHub,
  vai em `FIREBASE/` no ZIP, só para conferência, com a comparação e o passo a passo.

## 8. Mapa das partes novas

`fonte/app-plus/`: `9999999-rc3511-3513-voltar-desbloqueio-sino.js` (35.11–35.13),
`9999999-rc36-a-nucleo.js` (pausa, retomada, notificações — puro),
`-b-notificacoes.js`, `-c-assistente.js`, `-d-retomada-navegacao.js`,
`-e-recuperacao-nucleo.js` (puro), `-f-recuperacao-telas.js`,
`-g-busca-exercicios.js` (puro), `-h-aquecimento.js`, `-i-calendario.js`.
Detalhes em `docs/MAPA-DO-CODIGO.md`.
