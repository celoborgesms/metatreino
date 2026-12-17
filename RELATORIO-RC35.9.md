# MetaTreino RC 35.9 — relatório

Base: RC 35.8. Sem RC36/remodelação. Nada foi publicado.
`firestore.rules` byte a byte igual à 35.8 e `conheca/` idêntica à 35.8
(conferido com `cmp`/`diff -qr`). Nenhuma leitura/escrita nova no Firestore:
configuração, deduplicação e dispensas de avisos ficam no aparelho.

## 1. Vídeo e Como fazer voltaram ao que era antes

- **Vídeo somente fora do registro.** O cartão do exercício tem Registrar e
  um único **▶ Como fazer o exercício**. Não existe mais Ver execução nem
  sheet de vídeo no cartão ou na folha de registro; chamadas residuais das
  camadas 35.4–35.8 são neutralizadas e não abrem nada no registro.
- **Registro só com séries:** nome do exercício, campos de carga/repetições,
  concluir/apagar série, nova série, descanso automático, Voltar/Salvar.
  Saíram chips, técnica, dica de progressão do topo e botões de vídeo/texto.
- **Ficha antiga restaurada** (como antes da RC35.4, comparada com a fonte
  da RC35.3): vídeo ocupando boa parte do topo da tela, nome/grupo/
  equipamentos, **Músculos trabalhados com desenho do corpo Frente/Costas**
  e músculo principal destacado, papéis (principal/secundário/estabilizador),
  Ver no mapa muscular, **Como executar**, **Dicas técnicas**, **Erro comum**,
  créditos, reportar vídeo e Fechar. Sem a pilha técnica
  MOVIMENTO/ÊNFASE/APARELHO/EQUIVALENTES e sem Contexto no treino no topo.
- Vídeo do admin continua vencendo o automático; busca manual/automática
  antiga preservada dentro da ficha; nada abre fora do app sozinho.
- Correção importante encontrada no teste: remover o bloco de registro da
  35.8 fazia o observer dela reinseri-lo e o da 35.9 removê-lo em microtasks
  infinitas, travando a página ao abrir o registro. O bloco agora fica
  vazio e oculto como trava; abrir o registro voltou a ser imediato.

## 2. Notificações com parcimônia

Auditoria cobriu sistema, sino/central, toasts, badges e avisos internos
(prontidão, sessão, descanso, treino do dia, fechamento, conquistas,
comunidade, dupla, Premium, vídeos, temas e lembretes).

- **Barra do celular só recebe:** fim do descanso, treino do dia (uma vez,
  ao sair do app com treino pendente), comunidade agrupada e conquistas.
  Cronômetro do descanso, sessão pausada/em andamento, prontidão, resumo,
  Premium, tema, vídeo, dupla e fechamento **não** vão para a barra;
  repetitivas antigas são fechadas ao abrir o app.
- **Mesmo fato uma vez:** chave de deduplicação por dia/contexto guardada
  no aparelho (poda de 14 dias). Comunidade agrupa vários fatos em um aviso
  só; conquista entra uma vez; prontidão fica só no card do Início.
- **Botão só com destino exato:** Abrir treino / Abrir comunidade /
  Abrir conquistas. Tocar na notificação abre o lugar certo, com o app
  aberto (mensagem do service worker) ou minimizado/fechado pelo navegador
  (URL com destino, consumida e limpa do histórico).
- **Central do sino limpa:** só itens acionáveis e não resolvidos —
  proposta de ajuste (Ver proposta), treino remarcado (Abrir treino),
  comunidade agrupada e conquistas novas — agrupados em Hoje/Esta semana,
  teto de 8, Ocultar aviso dispensa até o fim do dia, badge conta itens
  agrupados. Sem prontidão, resumo, foto ou observação genérica.
- **Configurações simples:** quatro interruptores — Fim do descanso,
  Treino do dia, Comunidade, Conquistas — com estado da permissão e botão
  de teste com rótulo exato. Texto honesto na tela: sem servidor de push,
  com o app totalmente fechado o navegador pode não entregar o aviso.
- Toast não repete o mesmo texto em 8 segundos nem duplica o fim do
  descanso já enviado pela notificação do sistema.
- Nenhum card permanente novo foi criado.

## 3. Barra de abas inferior sólida

A 35.8 tinha posto `background: var(--surface)` na barra, e `--surface` é
translúcido na maioria dos temas — por isso o conteúdo vazava por trás.
Agora a barra é **totalmente opaca em todos os temas**: fundo cheio
`--bg-2` (cor sólida nos 11 temas), sem blur/transparência, colada nas
bordas e embaixo, borda superior e sombra discretas, padding com área
segura inferior (`env(safe-area-inset-bottom)`). No desktop a barra lateral
continua como era. Captura `rc359-barra-solida-amoled.png` mostra a barra
sólida com conteúdo rolado por baixo; a matriz de teste conferiu fundo sem
alfa, sem blur e bordas em AMOLED/claro/Natal a 320/360/412px.

## Arquitetura

- Camada nova no fim de `fonte/app-plus/`:
  `999999-rc359-ficha-avisos.js`; CSS no fim do `index.html`.
  `app-plus.js` nunca editado direto; montado por
  `python3 fonte/montar.py --versao 35.9` (67 partes).
- Edição mínima do `service-worker.js`: abrir o destino exato da
  notificação, além da versão. Ações antigas do descanso preservadas.
- Versão **2027-rc.35.9** igual em app, index, app-plus e service worker.

## Testes executados

- Lógica nova `testes/rc359-ficha-avisos.test.js`: **9 ok / 0 falhas**
  (configuração, descanso só no fim, mesmo fato uma vez, central agrupada
  com destino exato, treino do dia, toast, cartão sem vídeo no registro,
  desenho Frente/Costas, barra sólida).
- Chromium headless + Firebase simulado `testes/rc359.py`:
  **19 ok / 0 falhas** — Treinos, Como fazer/ficha antiga, registro limpo,
  residual antigo sem sheet, sino/central, configurações, destino Treino,
  matriz 320/360/412px × AMOLED/claro/Natal com fonte ampliada (inclui
  barra opaca/sem blur/colada), zero erros de página.
- Regressões de lógica: 35.8 9/0, 35.7-A 33/0, 35.7-B 62/0, 35.7-C 61/0,
  35.7-D 99/0, 35.7-E 101/0, 35.6 50/0, 35.5 33/0, 35.4 23/0, 35.3 21/0,
  RC35 mapa 23/0, RC34 vídeos 29/0, RC34 treinos 29/0, RC34 falhas 20/0.
  RC35.1 descanso: 13 ok / 1 falha só na asserção antiga de versão fixa.
- Regressões de navegador (site do kit, Firebase simulado): 35.5 21/0;
  35.7 21 ok / 1 falha (versão fixa 35.8); RC35 24 ok / 1 falha (versão
  fixa); RC34 28 ok / 1 falha (ficha sem o contexto técnico removido a
  pedido); 35.6 22 ok / 2 falhas (Ver execução no registro, decisão
  revertida); 35.8 falha nas asserções de versão e de vídeo/sheet no
  registro, exatamente a decisão revertida, e o teste antigo para aí.
- Capturas: `rc359-ficha-amoled.png`, `rc359-registro-amoled.png`,
  `rc359-central-amoled.png`, `rc359-notificacoes-amoled.png`,
  `rc359-barra-solida-amoled.png`, `rc359-treinos-amoled.png`.

## Limitações honestas

Não foi testado em aparelho físico, Firebase real, YouTube real nem com
notificação real do Android. A vibração do fim do descanso continua
dependendo do aparelho e precisa ser conferida no Moto/Xiaomi. Push com o
app totalmente fechado continua exigindo servidor e não é prometido.

## Passos manuais para Marcelo

1. Publicar o ZIP completo da 35.9 por cima da 35.8 (não apagar dados).
2. Abrir o app e conferir **2027 RC 35.9** no Perfil; se mostrar a versão
   antiga, fechar e reabrir uma vez para o service worker trocar.
3. Testar: Registrar (só séries), Como fazer (ficha com vídeo grande e
   desenho do corpo), sino (central curta), Perfil › Notificações
   (quatro interruptores), barra inferior sólida rolando a tela, e o fim
   do descanso com o app minimizado.
4. Nada a fazer no Firebase: regras e `conheca/` não mudaram.

## Rollback

Republicar o ZIP completo da RC 35.8
(`MetaTreino-RC35.8-completo.zip`) por cima. Dados, histórico, Premium,
cupons e comunidade não mudam de formato na 35.9, então voltar não apaga
nada; só voltam o vídeo no registro, os avisos antigos e a barra
transparente da 35.8.
