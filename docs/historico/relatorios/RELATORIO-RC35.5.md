# MetaTreino RC 35.5 — relatório

Sobre a RC 35.4 entregue. Sem RC36/remodelação. Nada foi publicado por Muse.
Versão **2027 RC 35.5** igual em app, `index.html`, app-plus e service worker
(`fonte/montar.py --versao 35.5`, 59 partes). Camada nova no fim de
`fonte/app-plus/999999-rc355-graficos-perfil-semana-videos.js` + CSS no fim do
`index.html`. `app-plus.js` gerado, nunca editado direto.
`firestore.rules` byte a byte igual à 35.4 (`cmp` conferido); `conheca/`
intacta (nenhuma copy ficou incorreta).

## 1. Gráficos corretos e legíveis

- Comparação justa: período em curso × **mesmo trecho** do período anterior
  (não o período inteiro fechado). Percentual some quando a base é pequena
  (ex.: 5 → 13 não vira “+160%”); fica a diferença absoluta.
- Última barra do período em curso hachurada e avisada (“ainda pode subir”).
- Eixo X temporal real nos gráficos de linha (peso/ritmo/velocidade posicionam
  pela data), no máximo ~4 rótulos: não aperta em 320px nem com fonte ampliada.
- Ritmo de corrida com escala invertida: menor min/km é mais rápido e a linha
  sobe ao acelerar, com nota explicando. Tendência por mediana das pontas
  (um treino fora da curva não vira “piorando”).
- Volume com fonte única: gráfico, mês da evolução e histórico usam o mesmo
  motor (`mtVolumeEntradas`); resumo antigo só entra em dia sem entrada real,
  sem dobrar. Histórico não foi reescrito.
- Equilíbrio sem régua universal: faixa 10–20 some; texto contextualiza por
  objetivo/nível/histórico/dor/recuperação e manda comparar grupos e semanas
  do próprio aluno. “Abaixo do ideal” saiu.
- Estados vazios/poucos dados mantidos e honestos; tooltip/toque preservado.

## 2. Perfil menos enterrado

- **Acesso rápido** logo abaixo do cabeçalho do Perfil: Meu plano,
  Notificações e som, Aparência e temas, Personalizar telas (Início/Progresso),
  Conta e privacidade e Sair da conta. Administração só aparece para admin.
- Sair visível, mas sem destaque de ação principal (contorno de perigo).
- Resíduo do Meta Assistente removido na origem: a categoria de configurações
  nasce “Avisos do treino” (não é mais renomeada em runtime) e textos fantasma
  são limpos. Nenhum paywall novo; nada essencial foi escondido.

## 3. Fechamento semanal musculação + corrida

- **Bug real da 35.4 corrigido:** a linha “Semana:” lia `h.date/h.dia/h.em`,
  mas o histórico grava `h.at` — feitos/RPE eram sempre 0 e a decisão caía em
  “segunda semana abaixo da metade” para quase todo mundo. Agora lê o
  histórico real, por semana de segunda a domingo.
- **Fechamento da semana** (sino/chips/Treinos): musculação e corrida lado a
  lado — feitos/planejados, o que faltou, extras à parte (não inflam o
  cumprimento), RPE médio, empurrar:puxar, quadríceps:posteriores, deltoide
  anterior/lateral/posterior, km feito/planejado, caminhada/bike à parte e
  falhas por motivo (28 dias, `sem-tempo` normalizado para `tempo`).
- **Uma decisão principal por vez**, nesta ordem: dor repetida > deload >
  esforço/carga altos (com trava cross-modal: km de corrida em pico bloqueia
  proposta de subir volume) > cumprimento baixo repetido > equilíbrio >
  progressão pronta > manter. Proposta só entra com **Aceitar**; **Agora não**
  silencia na semana; aceite de volume/semana leve tem **Desfazer** com
  snapshot. Nada muda plano/carga silenciosamente; sem estereótipo de sexo,
  sem progressão excessiva, sem dado inventado (corrida sem km conta como
  feita, sem inventar distância).
- Estado novo mínimo e retrocompatível: `state.rc355Semana.decisoes`
  (teto de 26). Sem leitura/escrita extra no Firestore.

## 4. Vídeos automáticos — diagnóstico e correção

Marcelo já publicou as regras do Firestore; regra não publicada **não** é
tratada como causa. Bugs encontrados e corrigidos no código:

1. **Erro engolido:** a chamada ao YouTube lançava só “YouTube API 403/400”,
   sem ler o motivo — chave recusada, restrição de site, API desativada e
   cota eram indistinguíveis. Agora o erro é lido e classificado.
2. **Cache de configuração de 7 dias** podia guardar chave velha após trocar/
   restringir a chave no painel. Agora `config/youtube` é lida fresca.
3. Painel admin ganha **Diagnóstico dos vídeos automáticos**: último status
   em linguagem simples (sem chave, chave recusada, restrição do site, API
   não ativada, cota, Firestore negado, sem vídeo bom, limite do aparelho,
   rede, funcionando), próximo passo e botão **Testar vídeos automáticos**
   (menor chamada segura, `videos.list` = 1 unidade, só com clique do admin;
   não gasta busca). A chave nunca é mostrada nem gravada no diagnóstico.
4. Guardas que faltavam: vídeo removido pelo admin (tombstone) não volta
   pela ficha/execução, erro de API/rede não queima o limite diário do
   aparelho e candidato sem metade dos termos do exercício no título é
   recusado (vídeo irrelevante de canal grande não entra).
5. Aluno continua vendo só o aviso discreto, dentro do app, sem detalhe
   técnico e sem sair para o YouTube. Vídeo do admin continua vencendo o
   automático; tombstone/removido continua respeitado.

**Firebase:** nenhuma regra nova é necessária nesta versão — não há
“Firebase atualizada” para publicar. O arquivo
`firestore-regras-completas-rc35.3.rules` já vai no ZIP só como referência do
que está vigente; **não precisa republicar**.

### Checklist manual (Marcelo)

1. Publicar o ZIP completo da 35.5 e conferir **“2027 RC 35.5”** no Perfil.
2. No Google Cloud, confirmar: **YouTube Data API v3 ativada** no projeto
   `meu-treino-inteligente` (o mesmo da chave).
3. Confirmar a restrição da chave: sites/referenciadores HTTP
   `metatreino.app/*` e restrição de API só **YouTube Data API v3**.
   (Ele acha que fez, ainda vai verificar — o diagnóstico do painel aponta
   se for isso.)
4. No app como admin: Painel → Vídeos dos exercícios →
   **Testar vídeos automáticos** e ler o próximo passo indicado.
5. Abrir um exercício sem vídeo do admin e conferir o selo **automático**
   no painel; aprovar/remover/trocar se quiser.
6. Testar no aparelho: gráficos em Progresso, Acesso rápido no Perfil,
   Fechamento da semana e a linha “Semana:” em Treinos.

## Testes (honestos)

- Lógica nova: **33 ok / 0 falhas** (`testes/rc355-...test.js`), incluindo
  séries conhecidas de comparação/ritmo/volume, semana seg–dom com `h.at`
  (regressão do bug 35.4), matriz de 36 cenários de decisão e classificação
  de todos os status de vídeo sem expor chave.
- Chromium headless + Firebase simulado: **21 ok / 0 falhas**
  (`testes/rc355.py`) — gráfico parcial/comparação, ritmo invertido, Perfil,
  fechamento, recusar sem mudar plano, linha da semana, diagnóstico de
  vídeo e matriz 320/360/412px × AMOLED/claro/Natal com fonte ampliada,
  zero erros de página. Capturas AMOLED inspecionadas:
  `rc355-graficos-amoled.png`, `rc355-perfil-amoled.png`,
  `rc355-fechamento-amoled.png`.
- Regressões de lógica verdes: 35.4 23/0, 35.3 21/0, 35.2 62/0, RC35 mapa
  23/0, RC34 vídeos 29/0, treinos 29/0, falhas 20/0. O teste da 35.1 falha
  em 1 asserção que fixa a versão “35.1” no service worker (esperado numa
  versão posterior; o comportamento de descanso passou).
- Regressões de navegador: 35.4 **21/0**; 35.3 29 ok/3 falhas esperadas
  (versão fixa 35.3, resumo substituído pelo fechamento e barra guiada
  removida na 35.4); RC35 24 ok/1 falha de versão fixa.
- **Não testado:** aparelho físico, Firebase real, YouTube Data API real,
  notificação real do Android e publicação. Só o teste no painel, com a
  chave real, diz qual é a causa dos vídeos automáticos.

## Rollback

Republicar o ZIP completo da RC 35.4. Nenhum formato de dado foi alterado;
`state.rc355Semana` é aditivo e ignorado pela 35.4. Decisão semanal aceita
(volume/semana leve) não é desfeita só por voltar a versão — use o Desfazer
do fechamento antes, se precisar.

## Fila restante (priorizada, sem funcionalidade pela metade)

1. Confirmar no aparelho: vibração/descanso (35.1), topo/temas/vídeo pausado
   (35.4) e o diagnóstico de vídeos desta versão.
2. Catálogo de casa mais completo; P4 terra na força como opção; P7
   rebalancear divisões com aceite; halteres ajustáveis/faixa de carga;
   P6 completo na contagem só com migração segura.
3. Desfazer de equilíbrio/volume fora do fechamento semanal.
