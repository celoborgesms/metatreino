# MetaTreino 2027 RC 31 — Relatório de auditoria, correções e evolução

Versão anterior: **2027 RC 30.5** → nova: **2027 RC 31** (`2027-rc.31`).
Trabalho feito sobre o código real do ZIP recebido, seguindo o padrão do projeto:
partes novas em `fonte/app-plus/` + `python3 fonte/montar.py --versao 31` regenerando
`app-plus.js` (43 partes). Nada foi removido; `conheca/` ficou intacta; nenhuma regra de
negócio existente (Premium/Básico, cupons, admin, biblioteca, alimentação, histórico,
personalização, autenticação) foi alterada. Nenhum deploy e nenhum acesso ao Firebase de
produção foram feitos.

## 1. Auditoria (o que já existia — preservado, não duplicado)

O MetaTreino RC30.5 já era um produto maduro, não um protótipo:

- **Assistente** já era local, gratuito e proativo (RC20/RC29.1: iniciativa configurável,
  prontidão, carga combinada musculação+corrida, metas com previsão). Faltava identidade
  própria e algumas análises.
- **Comunidade** já tinha seguir, perfil privado/público, bloqueio valendo no servidor,
  feed paginado, curtida idempotente (`arrayUnion/arrayRemove`), comentários simples,
  foto reduzida no aparelho (~60 KB, sem Storage) com vida de 48 h e limpeza oportunista
  das fotos vencidas por qualquer aparelho.
- **Musculação/corrida** já tinham divisões, progressão com RPE/fadiga/deload, pausa
  curta, planos por nível e importação **GPX, TCX e FIT** (fit-parser local, sem GPS em
  segundo plano).
- **Visual/offline**: temas claro/escuro e personalizáveis, service worker network-first
  com timeout e cache versionado, ícones em traço na estrutura.
- Sintaxe limpa em todos os arquivos; `app-plus.js` conferia byte a byte com a fonte.

### Problemas reais encontrados

1. **Expiração incompleta (o bug relatado)**: só a *foto* expirava em 48 h; a
   *publicação* ficava no feed indefinidamente — por isso publicações de 3+ dias
   apareciam. Não havia `expiraEm` nem filtro de idade no feed/perfil.
2. **Comunidade incompleta**: sem publicação livre (foto/texto sem treino), sem respostas
   a comentários, sem curtida em comentário, sem notificações internas, sem moderação
   de admin na interface.
3. **Assistente sem identidade**: nome genérico "Meta Assistente", sem transparência
   explícita sobre ser regras locais (não IA generativa).
4. **Rótulo da versão no Perfil** mostrava o id cru (`2027-rc.30.5`) em vez do formato
   legível — corrigido usando `appVersaoLabel()`.
5. **Documentação de testes desatualizada** no `MAPA-DO-CODIGO.md` (cita arquivos que não
   existem) e caminho do Chrome fixo nas baterias — registrado, não corrigido em massa
   para não gerar ruído; as baterias novas documentam o comando exato.

## 2. O que foi implementado na RC31

Arquivos novos (todos ligados à interface existente):

| Arquivo | Conteúdo |
|---|---|
| `fonte/app-plus/99999-rc31-a-nucleo.js` | Lógica pura testável: expiração 48 h, árvore de comentários, notificações (id anti-duplicação), análise de histórico, progressão de carga, personalização, plano de corrida, intenções/respostas do Vetor, memória contextual |
| `fonte/app-plus/99999-rc31-b-vetor.js` | Identidade **Vetor**, conversa, atalhos, cartão proativo dispensável na Home, memória local por conta |
| `fonte/app-plus/99999-rc31-c-comunidade.js` | Publicação livre, expiração no feed/perfil + limpeza, respostas, curtida em comentário, notificações (sino/badge/lista), moderação |
| `fonte/app-plus/99999-rc31-d-treino-visual.js` | Progressão com motivo na evolução do exercício, semana de corrida, camada visual escopada |
| `firestore-regras-completas-rc31.rules` | Regras completas prontas para colar (base 30.4 + bloco social RC31) |
| `testes/rc31-nucleo.test.js`, `testes/rc31.py`, `testes/rc31-regras-social.emulador.test.js` | Testes novos (lógica, navegador, emulador) |

### 2.1 Vetor — novo assistente

- Nome **Vetor** (direção + intensidade), aplicado em toda a interface visível sem
  quebrar referências internas (funções `ma*`, chaves e configurações intactas).
- 100% local/offline por regras + histórico: sem API paga, sem modelo para baixar, sem
  custo por mensagem. Ele diz isso explicitamente ("Não sou uma IA generativa…").
- Novas capacidades: resumo de consistência/frequência com observações (ritmo bom,
  pausa, fadiga por RPE médio, salto de volume de corrida), plano de corrida pela base
  real, divisão/volume personalizados, explicação da comunidade/48 h, memória
  contextual local (por conta, só no aparelho, teto de 30 fatos, sem duplicar).
- Proatividade: no máximo 1 observação real na Home, dispensável por 7 dias; o sistema
  de iniciativa existente continua valendo. **Nunca** altera plano/carga sozinho.
- A resposta rica existente de "como estou indo?" (RC29.1) foi preservada — o Vetor não
  a substitui (regressão detectada em teste e corrigida).

### 2.2 Comunidade completa

- **Publicação livre**: só foto, só texto ou foto+texto, sem treino associado (botão no
  feed). Foto usa o mesmo pipeline existente (redução no aparelho, limite de 5/dia,
  interruptor `config/comunidade.fotos`).
- **Curtidas** idempotentes (já existiam) + notificação; descurtir retira a notificação.
- **Comentários** com **respostas** recuadas e identificáveis, **curtida em comentário**,
  exclusão pelo autor, moderação pelo admin (e pelo autor da publicação, como antes),
  anti-duplicação na árvore de comentários.
- **Notificações internas**: curtida, comentário, resposta e curtida em comentário;
  sino com badge de não lidas, lista por data, tocar abre a publicação e destaca o
  comentário, marcar uma/todas como lidas, sem auto-notificação e sem duplicatas
  (id determinístico). Coleção: `perfis/{uid}/notificacoes/{nid}`.
- Sair da comunidade também apaga as próprias notificações.

### 2.3 Expiração de exatamente 48 horas

- Toda publicação da comunidade é temporária: `expiraEm = criadoEm + 48 h` nos posts
  novos; posts antigos sem `expiraEm` vencem por `criadoEm + 48 h`.
- O feed e o perfil **nunca exibem** publicação vencida (filtro no cliente, vale mesmo
  com as regras antigas publicadas). O cartão mostra o tempo restante ("some em 31h").
- Limpeza: as suas vencidas são apagadas ao abrir a comunidade; vencidas de terceiros
  encontradas no feed são apagadas com foto e comentários quando as regras RC31 estão
  publicadas (qualquer conta pode apagar publicação vencida — como já era com a foto).
- Nas regras RC31, leitura direta e comentários de publicação vencida são recusados no
  servidor. A listagem do feed continua filtrada no cliente (a consulta por `leitores`
  não consegue provar idade sem índice composto novo — ver limitações).
- Sem data de criação válida: não exibe, mas também não apaga automaticamente
  (proteção contra apagar dado antigo legítimo).
- Conteúdo permanente (treinos, histórico, biblioteca, alimentação, `conheca/`) não é
  tocado: a expiração vale só para publicações da comunidade.

### 2.4 Musculação e corrida

- **Progressão de carga** (lógica pura + superfície na evolução do exercício): topo da
  faixa 2× com esforço ≤7 → sugere +2,5%; esforço 9–10 repetido → reduzir ~10%;
  carga igual há 3 sessões sem fechar a faixa → trocar estímulo. Sempre com o motivo e
  confirmação do aluno.
- **Personalização** individual: experiência, objetivo, idade, limitações, dias
  disponíveis e recuperação pesam mais; sexo biológico informado é só um ajuste fino
  opcional de volume (+1 série/grupo para quem já treina), nunca regra de exercício.
- **Corrida**: semana calculada da base real — iniciante em caminhada/corrida,
  intermediário/avançado com leve + intervalado + longo (+ ritmo), teto semanal de
  +10% sobre a média real das últimas 4 semanas. Sem histórico, não inventa desempenho.
  GPX/TCX/FIT já existiam e foram preservados.

### 2.5 Visual, desempenho e offline

- Camada CSS escopada sobre os temas existentes (claro/escuro/personalização intactos):
  cartões e foto da comunidade com cara social, alvos de toque ≥44 px, foco visível,
  telas de 320–380 px sem corte, `prefers-reduced-motion` respeitado.
- Sem bibliotecas novas; `app-plus.js` cresceu ~62 KB (2,86 → 2,92 MB). Badge de
  notificações carrega em segundo plano, sem segurar o feed. Service worker só mudou
  de versão (cache novo automático, `conheca/` continua fora do cache).

## 3. Firebase: o que muda e como aplicar

- Arquivo novo: **`firestore-regras-completas-rc31.rules`** (inteiro, pronto para colar;
  base RC30.4, só o bloco social mudou). Instruções passo a passo em
  `COMUNIDADE-ATIVACAO.md`, seção RC31, incluindo como voltar atrás.
- **Sem publicar as regras novas**, o app RC31 funciona: expiração no feed e limpeza das
  próprias vencidas valem; publicação livre, respostas, curtida em comentário e
  notificações ficam indisponíveis com aviso claro (nada quebra, nada vaza).
- **Migração de dados: nenhuma.** Campos novos são opcionais e retrocompatíveis
  (`expiraEm`, `tipo:'livre'`, `parentId`, `curtidas` em comentário, coleção de
  notificações). Usuários e contas existentes não são afetados.
- Exclusão server-side garantida mesmo sem ninguém abrir o app exigiria Cloud Functions
  (plano pago) ou TTL do Firestore (recurso pago/gerenciado): **não** foi prometido. A
  alternativa gratuita implementada é ocultação imediata + recusa de leitura no servidor
  (regras RC31) + limpeza oportunista por qualquer aparelho. Se um dia houver Blaze,
  o TTL pode ser ligado no campo `expiraEm` de `posts` como reforço.

## 4. Testes (honesto, por categoria)

Ver `RESULTADOS-TESTES-RC31.txt` para comandos e números.

- **Automatizados de lógica (Node)**: `testes/rc31-nucleo.test.js` — expiração no limite
  exato, legado sem `expiraEm`, curtida idempotente, árvore de comentários,
  notificações, progressão, corrida, personalização, intenções do Vetor, memória.
- **Navegador real + Firebase simulado + modelo das regras RC31**: `testes/rc31.py`
  (Chrome headless, 360 px) — Vetor, publicação livre texto/foto, feed de seguidora,
  curtidas/comentários/respostas/notificações, expiração e limpeza.
- **Regressão das baterias existentes** (mesmo ambiente): rc292, rc291, rc302-config,
  rc30, rc304-fotos, rc29 e navegador — números no arquivo de resultados. A bateria de
  fotos já falhava parcialmente neste ambiente com o código original RC30.5
  (baseline medida); a RC31 não piorou esse quadro.
- **Não executado**: Firebase real, emulador oficial das regras (arquivo pronto:
  `testes/rc31-regras-social.emulador.test.js`), celular Android físico, iPhone.
  Nada disso é declarado como testado.

## 5. Limitações e pendências priorizadas

1. Publicar `firestore-regras-completas-rc31.rules` no Console para ligar publicação
   livre/respostas/curtida em comentário/notificações e a limpeza de vencidas de
   terceiros (passo manual do dono; instruções prontas).
2. Validar as regras no emulador oficial e testar em Android real com 2–3 contas
   (roteiro em `COMUNIDADE-ATIVACAO.md`).
3. A página `conheca/` foi preservada como pedido e ainda fala do assistente sem o nome
   Vetor — atualizar o texto de divulgação quando quiser (é só conteúdo).
4. Exclusão server-side sem depender de abertura do app: só com Cloud Functions/TTL
   pagos (ver seção 3). Hoje: ocultação + recusa de leitura + limpeza oportunista.
5. Redesign completo tela a tela não foi refeito: a evolução visual é uma camada
   consistente sobre o design já maduro da RC28–30, para não regredir temas e
   personalização. Itens futuros possíveis: ícones restantes em emoji dentro de
   conteúdos antigos e revisão do `MAPA-DO-CODIGO.md`.

## 6. Como atualizar

1. Publique os arquivos do ZIP no mesmo lugar de sempre (GitHub Pages): `index.html`,
   `app.js`, `app-plus.js`, `service-worker.js` e o restante da árvore. O service worker
   novo invalida o cache antigo sozinho.
2. (Recomendado) Publique as regras RC31 seguindo `COMUNIDADE-ATIVACAO.md`.
3. Confira no celular: Perfil mostra "2027 RC 31"; assistente se chama Vetor;
   Comunidade tem "Publicação livre" e o sino.
4. Para voltar atrás: restaure os arquivos da RC30.5 e as regras anteriores. Dados
   criados na RC31 (publicações livres, notificações) simplesmente deixam de ser
   exibidos pela versão antiga; nada é apagado por isso.
