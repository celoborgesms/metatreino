# MetaTreino RC 35.4 — relatório

Sobre a RC 35.3, sem RC36/remodelação, sem publicar nada. `conheca/` atualizada com autorização
expressa de Marcelo. `firestore.rules` byte a byte igual à 35.3 (conferido com `cmp`); nenhuma
regra nova. Versão **2027 RC 35.4** em app/index/app-plus/service worker via
`python3 fonte/montar.py --versao 35.4` (58 partes). Camada nova no fim de `fonte/app-plus/`
(`999999-rc354-auditoria-ajustes.js`) + CSS no fim do `index.html`; `app-plus.js` nunca editado à mão.

## O que mudou
1. **Cabeçalho:** grade fixa logo/marca/clima/sino/foto; marca nunca cortada pelo sino; clima só
   temperatura em telas estreitas. Testado 320/360/412px com clima forçado.
2. **`/conheca` AMOLED** preto/verde-limão: fora Meta Assistente, personagem (`vetor.webp` e
   `assistente.webp` removidos), chat e promessas; dentro prontidão/avisos guiados, equipamentos
   reais de casa, progressão, mapa Frente/Costas, descanso com notificação, temas e planos
   verdadeiros. Comunidade continua fora da página (em teste) e sem vagas de testador fundador.
   Meta/OG/JSON-LD atualizados; cache-busting `?v=2`.
3. **Premium sem fantasma:** `MT_RECURSOS.assistente` removido; tabela de planos reescrita
   (prontidão/avisos/resumo nos dois planos; Premium = ficha assistida, evolução completa, previsão
   de metas, biblioteca, PDFs, temas 9+temporada × 4+temporada, personalização completa, clima).
   Nenhum gate novo; cupons e direitos intactos.
4. **Treinos sem card genérico:** removido "AVISO DO TREINO" permanente; linha compacta
   "Ajustar hoje" (Cansaço/Pouco tempo/Dor), Resumo da semana em lugar próprio, porquê do dia com
   fase/RIR e fechamento da semana da musculação (leitura, sem mudar plano/carga).
5. **Prontidão sem duplicar:** card é a fonte; badge do sino só com proposta/alerta; sistema só em
   mudança relevante ou lembrete, com dedupe e respeito ao dispensado.
6. **Personalizar visível** no fim de Início e Progresso (gesto de pressionar continua).
7. **Temas em grade** no lugar da roleta/carrossel que aplicava ao deslizar; 11 temas preservados.
8. **Cronômetro da sessão:** "Reiniciar tempo" com confirmação (só zera o tempo; séries ficam) +
   notificação silenciosa da sessão com horário de início e "cerca de X min", sem competir com o
   descanso. Selo "Não iniciado" com sessão pausada corrigido; "para aliviar a carga" esclarecido.
9. **Descanso:** notificação com horário exato no título, "faltam cerca de…", marcos de 5 s,
   `timestamp`/`showWhen`, e botão **Reiniciar** (tempo programado, confirmação, mantém pausa,
   +30s/Pular/Pausar intactos, sem duplicar notificação/fim).
10. **Vídeo na execução:** botão compacto "Ver execução" no registro de séries abre sheet dentro da execução (admin > automático; nunca abre fora do app nem redireciona sozinho), entrando pausado só com capa e botão Play — iframe só nasce após toque, sem consumir dados antes; abaixo, resumo da série atual + "Voltar para marcar" (sem segundo formulário que possa discordar), preservando peso/reps digitados; sem vídeo, estado honesto sem link externo. Não é repetição do "Como fazer" da ficha: é acesso rápido no contexto de registrar.
11. **Respiro inferior** maior para a barra flutuante não cobrir o fim do conteúdo.

## Testes (honestos)
- Lógica nova `testes/rc354-auditoria.test.js`: **23 ok / 0 falhas** (prontidão/dedupe, semana da
  musculação, RIR, descanso honesto, temas, planos sem assistente).
- Chromium headless + Firebase simulado `testes/rc354.py`: **21 ok / 0 falhas** — sino/clima/marca
  sem sobreposição, Personalizar Home/Progresso, planos sem assistente e temas 4/9, grade de temas,
  Treinos sem card genérico, Reiniciar descanso rodando/pausado, payload com horário exato,
  cabeçalho 320/360/412px, vídeo na execução abre/fecha com valores preservados, Reiniciar tempo da sessão, zero erros de página.
- `/conheca` servida e aberta em mobile headless: sem "assistente", com prontidão, zero erros;
  captura `rc354-conheca-mobile.png` inspecionada (AMOLED legível).
- Regressões de lógica: RC35.3 21/0, RC35.1 descanso 14/0 (regex de versão do teste atualizado para
  35.4), RC35 mapa 23/0, RC34 treinos 29/0, RC34 falhas 20/0.
- Capturas AMOLED inspecionadas: topo, Treinos, planos, Progresso/gráficos, Perfil, `/conheca`.
- **Não testado:** aparelho físico, Firebase real, notificação real do Android, publicação.
  Só o aparelho confirma sino/clima na largura real, notificação da sessão/descanso na barra e
  vibração do fim do descanso.

## Passos manuais de Marcelo
1. Publicar o ZIP completo da RC 35.4 (app + `conheca/` juntos).
2. Conferir "2027 RC 35.4" no Perfil e abrir `metatreino.app/conheca` deslogado.
3. Topo: marca inteira, clima e sino sem sobrepor.
4. Treinos: sem card "AVISO DO TREINO"; iniciar sessão, minimizar e ver a notificação silenciosa;
   testar Reiniciar tempo (séries não somem).
5. Descanso curto minimizado: título com horário exato; Reiniciar volta ao programado.
6. Planos: sem Meta Assistente; temas 4+temporada × 9+temporada.
7. Não mexer em regras do Firestore por esta versão. Pendências antigas seguem: publicar regras
   completas da 35.3 (contador/vídeos automáticos) e confirmar a chave do YouTube restrita.

## Rollback
Republicar o ZIP completo da RC 35.3. Nenhum formato de dado mudou; sessão do dia continua válida.

## Decisões de desenho (delegadas por Marcelo)
Critério: uso real na academia, menor atrito, uma ação principal por tela.
- Nada permanente sem necessidade: card genérico de aviso fora; ação compacta no lugar.
- Vídeo pausado até Play: capa primeiro, player só após toque; fechar remove o player.
- Marcação sem perder valores: resumo da série no sheet, marcar continua num lugar só.
- Premium honesto: análise/acabamento pagos; segurança/prontidão/registro no Básico.
- Temas sem tirar direito: nenhum tema removido; grade explícita no lugar da roleta.
- Gráficos legíveis: sem redesenho apressado; ressalvas registradas na auditoria.
- Perfil agrupado: estrutura atual mantida; reagrupar conta/dados fica para versão própria,
  sem mudança estrutural arriscada escondida nesta entrega.
