# Mapa do código — MetaTreino

Guia para quem for mexer no app (você, outra IA ou outro desenvolvedor). Vale a partir da Beta 24.

## Arquivos publicados (raiz)

| Arquivo | O que é |
|---|---|
| `index.html` | Todas as telas (HTML) e todo o visual (CSS). O CSS vem em camadas: as regras de cada Beta ficam no fim do `<style>`, marcadas com `/* ===== Beta N ... */`. Uma regra mais abaixo vence a de cima. |
| `app.js` | O núcleo original: login, estado (`state`), salvar na nuvem, geração de planos, treinos, histórico, conquistas, Meta Assistente, painel ADM. |
| `app-plus.js` | **Não edite direto.** É montado a partir de `fonte/app-plus/` (veja abaixo). Estende o `app.js` sem reescrevê-lo. |
| `service-worker.js` | Funcionamento offline e atualização automática. A versão dele precisa ser igual à do app. |
| `jspdf.umd.min.js` | Gerador de PDF (jsPDF 2.5.2, licença MIT). Só é baixado quando alguém gera um relatório. |
| `firestore.rules` | Regras de segurança do Firestore. Publicar no Console do Firebase quando mudar. |
| `manifest.json`, `icon*.png/svg` | Instalação como app. |
| `fonte/` | Código-fonte do `app-plus.js` em partes + o script `montar.py`. Pode ficar no GitHub (não pesa para quem usa o app). |
| `functions/`, `firebase.json` | Beta 40: Cloud Function de exclusão de contas pelo painel (opcional; exige plano Blaze): `firebase deploy --only functions`. Não precisam ir para a hospedagem do site. |
| `conheca/` | RC 30.5: página pública de apresentação e vendas (metatreino.app/conheca). `index.html` (textos), `conheca.css`, `conheca.js`, **`config.js` (preços, pacotes, contato, Comunidade — o único arquivo a editar)**, `img/` (telas reais do app em WebP + `compartilhar.jpg` 1200×630 do WhatsApp/redes). Não usa nada do app além de `../icon*.png/svg` e `../manifest.json`; o `service-worker.js` deixa `/conheca` fora do cache. Teste: `testes/conheca.py`. |
| `testes/` | Testes automáticos (Beta 33). Não precisam ser publicados. Veja "Testes" abaixo. |

## Montar e trocar a versão

Na pasta do projeto:

```
python3 fonte/montar.py              # junta as partes no app-plus.js e confere sintaxe e versões
python3 fonte/montar.py --versao 1   # troca para "2027 RC 1" (identificador 2027-rc.1) em todos os lugares e monta
```

A versão aparece em 5 lugares (app.js, service-worker.js, index.html `?v=`, rodapé do Perfil e `MTP.versao`). Desde a 2027 RC 0 o identificador é `2027-rc.N` e o texto é "2027 RC N" (antes `2027.1-beta.N` / "2027.1 Beta N"); `appVersaoLabel()` entende os dois. Se ficarem diferentes, os celulares podem não atualizar sozinhos — o script avisa.

## As partes do app-plus (`fonte/app-plus/`)

Entram em ordem alfabética. **A ordem importa**: uma parte usa o que as anteriores definiram.

| Parte | Conteúdo |
|---|---|
| `00-base-utilitarios-ganchos.js` | `MTP`, `mtGancho` (ganchos), utilitários `mt*` (datas, histórico unificado, admin principal, escapes) |
| `01-icones.js` | Ícones de grupos musculares e medalhas |
| `02-biblioteca-ficha-player.js` | Biblioteca de exercícios, ficha técnica, player de vídeo |
| `03-fotos-navegacao-aparencia.js` | Fotos de evolução, navegação (Treinos, Progresso), temas e ícones |
| `04-desafios-tematicos.js` | Desafios temáticos do ano, missões, medalhas, participação |
| `05-home-inteligente-meta-assistente.js` | Sugestão inteligente da Home e respostas novas do Meta Assistente |
| `06-painel-adm-atualizacao.js` | Indicadores do painel, administradores e permissões, atualização automática |
| `07-videos-audio.js` | Áudio dos vídeos, vídeos indisponíveis/reportados |
| `08-home-alimentacao-graficos.js` | Carregamentos, seções recolhíveis da Home, alimentação, gráficos de Evolução (`mtChart`) |
| `09-calistenia.js` | Calistenia: progressões, modelos, painel |
| `10-estado-treino-feedback-conquista-especial.js` | Retomada, mensagens dos alunos, Conquista Especial animada, botões "recolher" |
| `11-corrida.js` | Corrida do iniciante ao avançado (níveis, VDOT, periodização, provas, painel, admin) |
| `12-prova-encerrar-plano.js` | Prova alvo removível, encerrar plano de musculação |
| `13-conquistas.js` | Detalhe animado das conquistas, Conquista Especial em duas etapas |
| `14-mural-notas-do-dia-temas.js` | Balão do assistente, mural/logo, destaques do dia no calendário |
| `15-arquivo-anual-pdf-seus-dados.js` | Arquivo anual (sem perder dados), histórico completo, relatório PDF, Seus dados, tamanho dos dados no ADM |
| `16-personalizar-inicio-computador.js` | Personalizar início, versão para computador |
| `17-desafios-resgate-limpeza-foto.js` | Aviso final e resgate de medalha, apagar dados de ex-alunos, foto mais leve |
| `18-perfil-em-grupos.js` | Perfil em grupos recolhíveis |
| `19-desempenho-historico.js` | Ordem do Desempenho, calendário e gráfico do Histórico recolhíveis |
| `20-alimentacao-rolagem.js` | Plano alimentar: mantém rolagem, refeição aberta e foco ao editar |
| `21-esforco-rpe.js` | Escala de esforço (RPE) nova — mesmas funções e valor salvo |
| `22-medalhas-fundos.js` | Medalhas (níveis comum/rara/especial) e fundos decorativos por aba |
| `23-janelas-cliques.js` | Fechar janelas (tocar fora com proteção, botão Voltar), janelas sem "Pronto", gráfico semanal do Histórico |
| `24-historico-paginas-desafios-futuros.js` | Paginação numerada do Histórico, detalhes dos desafios futuros |
| `25-treinos-desafios-progresso.js` | Andamento do treino, "o que falta" nos desafios, períodos no resumo, tela de preparo do plano |
| `26-central-compartilhamento.js` | Central de compartilhamento: dados do card (`mtsDe*`), desenho (`mtsDesenhar`), tela (`mtsAbrir`), ligação com os botões antigos |
| `27-treino-sem-repeticao-ficha.js` | Treinos sem exercício repetido (`treinoSemRepeticao`, correção única dos planos salvos), ficha do exercício em tela cheia |
| `28-inicio-cena-ordem.js` | Desenho do Início por horário, clima e datas (`cenaInicio`), selo do clima, ordem dos blocos do Início (`state.inicioOrdem`) |
| `29-modo-computador.js` | Modo computador: grade de duas colunas (`DK_LAYOUT`, `dkMontar`), faixa de números, painel lateral, atalhos |
| `30-auditoria-beta33.js` | Correção única das fichas salvas (`b33CorrigeFichas`, marca `state.b33Fichas`) |
| `31-sincronizacao-videos-parceiros.js` | Arquivo anual dos logins antigos, tela de Sincronização (`openSincronizacao`, `syncAgora`), parceiros e créditos dos vídeos (`openParceiros`, `pcProjecao`) |
| `32-acessibilidade.js` | Beta 35: nome (`aria-label`) para botões só com ícone, `role=button` + Tab + Enter/Espaço nos elementos com `onclick` (`a11yVarrer`, roda sozinho a cada mudança da tela) |
| `33-cadastro-em-etapas.js` | Beta 38: controle de acesso antes do cadastro (`cadastroPronto`, `irParaCadastro`; travas em `goTab`, `showScreen`, `openAssistant`, `maAsk`, `maAskText`, `maTryCommand`, `updateFabNudge`), cadastro em etapas (`WZ`, `wzIr`, `wzAvancar`, `wzVoltar`, `wzResumo`, `wzMostraCampo`; etapas marcadas no HTML com `data-wz`), tema na 1ª etapa (`wzRenderTemas`, tema também em `state.prefs.tema`), ícones do cadastro (`CAD_ICO`, `cadIco`, `[data-ico]`) e dos aparelhos (`EQUIP_ICO`, `equipIcone`), desenhos por etapa e mapa da corrida (`cadMapaArte`), formulários limpos ao recomeçar/sair (`cadastroRecomecar`) |

| `34-controles-por-gesto.js` | Beta 39: réguas por gesto para todo campo numérico, data e horário (`nrConfig` decide o tipo de cada campo; `nrRegua` é a régua; `nrAbrir` a folha). Campo vira `readonly` + `inputmode="none"`; o valor volta para o mesmo `<input>` com eventos `input`/`change`. Campo novo de número: entra sozinho (MutationObserver); limites próprios em `NR_CAMPOS`; `data-teclado` deixa um campo de fora |
| `35-evolucao-provas-assistente.js` | Beta 39: oferta de subir de nível (`evoLiftAvaliar`, `evoAtualizar`, `evoResponder`, `evoComando`; estado em `state.evolucao`), orientação de provas por marcos (`provaOrientacao`, `provaAviso`, `provaPosAviso`; vistos em `state.provaAvisos`), boas-vindas da jornada nova (`maBoasVindasTexto`, `state.maBoasVindas`) |

| `36-planos-gratuito-premium.js` | Beta 40: recursos por plano (`MT_RECURSOS`, `mtTem`, `mtPremium`, `mtPremiumAviso`, `openPlanos`), troca de plano (`mtPlanoVerifica`, `mtPlanoMudou`, `state.planoVisto`), temas (`TEMAS_GRATIS`, `temaLiberado`, Ametista e Coral, `state.prefs.temaPremium`), Início básico (`state.inicioBasico`), clima só no Premium, Meta Assistente por plano (`MA_KEYS_PREMIUM`), estilo dos ícones na conta (`state.prefs.icones`), Aparência com prévia real |
| `37-admin-planos-contas.js` | Beta 40: lista com todas as contas e o plano de cada uma, `admPremium`, `admEncerrar`, `admBloquear`, remover administrador (apaga o documento; o app da pessoa escuta e sai do painel), `admExcluirConta` (Cloud Function `adminExcluirConta` via `fnChamar`), `admExcluirSoDados`, registro (`admRegistrar`, `openAdminLog`) |
| `38-cadastro-correcoes.js` | Beta 40: peso com Cancelar, ícones no cadastro, IMC estimado, explicação só da opção escolhida (`WZ_EXPL`, `wzExplica`), objetivos da calistenia/híbrido, mensagem da data de início (`wzInicioMsg`), seletor próprio do tempo recente (`mcAbrir`, `mcConfirmar`) |
| `39-limitacoes-terreno.js` | Beta 40: limitações no gerador (`LIM_REGRAS`, `limAdapta`, `setup.lim`), aviso no treino, cardio sem impacto; terreno da corrida (embrulha `rComposicao` e `rSessao`) |
| `40-pdf-identidade.js` | Beta 40: PDFs com arte vetorial e cores do tema (`pdfCores`, `pdfArteCab`, `pdfArteMarca`, `pdfPrepArte`, `pdfDoc`), `pdfTreino`, `pdfAlimentacao`; o relatório (parte 15) usa a mesma arte |
| `41-substituicao-favoritos.js` | Beta 41: troca inteligente (`MT_PADROES`, `mtPadrao`, `mtEquipClasse`, `mtCandidatosTroca`, `mtCargaSugerida`), troca só da execução (`ex.troca`, `mtTrocasExpirar`, desfazer, salvar no plano via `pins`), histórico (`x.trocas`, `noLugarDe`), favoritos (`state.favoritos`, `mtFavAlternar`, filtro na Biblioteca, estrela na ficha e no cartão) |
| `42-conquistas-desafio-mensal.js` | Beta 41: fila de apresentação (`state.conqPend`/`conqVistas`, `showAwards` não abre janela), aba Conquistas nova (`openTrophies`, `cqTile`, `cqFiltrar`), resumo do mês (`state.monthly.snap`, `state.desafiosEncerrados`, `cqResumoMes`), selos parados nos pontos de entrada |
| `43-visual-transicoes-desempenho.js` | Beta 41: caches (`slug`, `mtFmtData`, `mtFmtKm`, `_bytesDe`), `_decoAgenda` em um quadro, transição de conteúdo das janelas e do tema, montagem do plano mais curta (`mb-pronto`, `mt-entra`), fundos decorativos novos (`DECO2_SVG`), classe `mt-toque` |
| `44-conta-acesso-backup.js` | Beta 42: verificação de e-mail (reload + token novo), vínculo Google × senha, teste Premium ao concluir o perfil, backup com dono + SHA-256, erros da montagem |
| `45-temas-carrossel-ilustracoes.js` | Beta 42: carrossel de temas, ilustrações de Histórico e Corrida |
| `46-diagnostico-acesso.js` | Beta 43: `mtLogAcesso` (falhas de acesso → `diagnosticoAcesso`, sem e-mail/UID, hash da conta, 1 registro a cada 10 min), painel "Diagnóstico de acesso" do principal, rótulo "Tentar novamente" |
| `47-lanches-fora-da-rotina.js` | Beta 43: receitas "Lanches para sair da rotina" — tabela `RC_ING` (TACO/rótulos), `RC_RECEITAS`, ajuste da porção à refeição (`rcEncaixe`), restrições (`rcRestricao`), favoritas (`state.nutri.receitasFav`), custo informado pelo aluno, registro no plano, ilustrações SVG |
| `48-fim-registro-descanso.js` | Beta 44: conquistas no fim do registro (`cqCelebrar`, janela de 2 min após salvar), ponto na aba Desafios, "não vou treinar hoje" no topo e pergunta antes de registrar, fichas técnicas corrigidas (`MT_FICHA_FIXA`) |
| `49-alimentacao-casa.js` | Beta 46, refeita na Beta 49: alimentação da casa. Administrador (`dono`, `famSouAdm`, `famPassarAdm`, `famRemoverMembro`), configuração (`config.refeicoes/dias/horas/economico/trocaPropria`), composição do prato da casa por data (`cardapio[dk][mid] = {x, add}`, `famTirarDaCasa`, acréscimo via `nutriEdSalvar`), prato comum e porção individual (`famPrato`, `nutriMontarPlano(dia, dkData)`), "fora da casa" só num dia (`state.nutri.famFora`), perfil publicado só na própria chave (`perfis[uid] = {veg,lac,glu,fatores,compras}`), lista individual/da casa (`nutriComprasTotais(escopo, 'eu'|'casa')`, `nutriQtdCompra`, `nutriNomeCompra`), PDF da casa (`pdfAlimentacaoCasa`) |
| `50-cupons-ajustes.js` | Beta 48: cupons de Premium e ajustes |
| `51-conquistas-progressao.js` | Beta 49: metas do mês por nível da modalidade (`cqEscalaBase`, `mkDesafio`), experiência anterior (`cqExpReconhece`, `state.trophyExp`), celebração agrupada (`cqAgrupar`, `CQ_FAMILIAS`, `CQ_PRIMEIRAS`, máximo 5 cartões), "Metas do mês" × "Medalhas de desafio" (`openMedals`), participação automática (`cqAutoParticipa`, `state.eventosRecusados`), desenho de boas-vindas do cadastro |
| `52-telas-sem-piscar.js` | Beta 49: `mtMesmaTela(nome, estaNaTela, sel, chave)` — redesenho da mesma tela sem a animação de abrir (`window.__mtMesmaTela`) e com o bloco visível no mesmo lugar (âncoras por área de rolagem); aplicado em `openNutri`, `openFamilia`, `nutriListaCompras`. CSS da tabela de planos (`.pl-tabela`) |
| `53-mapa-muscular.js` | Beta 50: anatomia muscular e orientações do treino. Desenho: `mmCorpoSVG(vista, sexo)` — atlas em SVG, `MM_TRONCO`/`MM_BRACO`/`MM_CABECA` (silhuetas, um caminho por parte), `MM_FRENTE`/`MM_COSTAS` (placas), `_mmFator`/`_mmWarp` (t = 0 masc., 1 fem., 0,5 neutro; nunca usa peso/altura), cache por vista×sexo. Dados: `MM_INFO` (nome, local, função, movimentos, cor), `mmMusculosDe(ex)` → `{prim, sec, est}` pelo EX_BANK, `mmExerciciosDoMusculo(k)`, `mmSeriesSemana()`. Orientações: `mmGuia(w)` (preparação/sessão/finalização pelos músculos, equipamento, duração e intervalos), cartão `mmRenderGuia` (gancho em `renderSessions`, depois de `.tr-anda`). Mapa único: `mmAbrir({modo:'hoje'|'semana'|'livre'|'ex', ex, volta})`, `mmVista`, `mmSel`, `mmToque` (toque com tolerância), entradas em Progresso (`mmRenderEntradaProgresso`, gancho em `renderPerf`) e na ficha do exercício (gancho em `openExerciseSheet`) |
| `54-progresso-personalizar.js` | Beta 51: Progresso › Desempenho. `PERF_BLOCOS` (chave, seletor, modalidade), ordem por CSS `order` (`perfAplica`, `#perf-css`), marcação dos cartões sem id por título (`_pfMarca`, `data-pb`) e dos recordes por modalidade (`data-pb-mod`), seletor `#perf-mod` (`perfModulo`), observação da tela (`_pfObserva`). "Personalizar progresso" (`openPersonalizarProgresso`, `pfAlterar`, `pfPreset`, `pfBasico`, `pfPadrao`); estado `progressoOcultos`, `progressoOrdem`, `progressoBasico`; Premium = `inicioCompleto`; arrasto reaproveita `_piArrasto` (parte 28) com `_piSalvaOrdem` estendido |
| `55-casa-ajustes-cardapio.js` | Beta 52: alimentos "fora da rotina" (`NUTRI_FORA`, `NUTRI_FORA_IDS`, categoria `fora`; fora do cardápio e das compras), +45 pratos (`NUTRI_PRATOS_B52`), opção do administrador `config.compensa` (`famAlternaCompensa`), aviso do dia (`#fam-ajuste-dia`), semana publicada no perfil (`famMinhaSemana` → `perfis[uid].semana`), PDF da casa por pessoa (`pdfMontarCasa`). Na parte 49: `famPrato` devolve `orig`, `k0orig`, `acrescentados`, `mudou`; `nutriMontarPlano` dá `recKcal`, `casaDelta` por refeição e `diaRec`, `casaDelta` no dia; `famAjusteNomes`/`famAjusteHTML` |
| `56-energia-do-dia.js` | Beta 53: `nutriDiaEnergia(diaIdx, dk, calc0)` → `{ kcal, gasto, base, ex, sessoes, tipo, treino }`; `enSessoesDoDia` (previsto × feito, pulos), `enSessaoKcal` (MET líquido / kcal por km), `MM_NEAT` 1,4; `nutriCalcular` estendido (média da semana pelo mesmo modelo, `modelo:'b53'`, `ajusteKcal`); `nutriMontarPlano` estendido (dicas por tipo de dia, `pl.energia`); quadro `#en-dia` na tela do plano. Usado pelo `nutriMontarPlano` do núcleo e da parte 49 (`calc.energia`) |
| `57-integracoes-atividades.js` | Beta 54: importação GPX/TCX/FIT. Leitura: `atvFormato` (assinatura), `atvLeGPX`/`atvLeTCX` (DOMParser), `atvLeFIT` (fit-file-parser, `fit-parser.min.js` carregado sob demanda por `atvCarregaFit`). Cálculo: `atvCalcula` (distância por GPS, tempo em movimento, FC, cadência, subida com histerese, parciais, melhores 1/5/10/21,1 km, série de ~80 pontos, validade para recordes, percurso simplificado). Musculação: `atvAgrupaSeries` + `ATV_CAT_EX` (categoria FIT → exercício). Duplicidade: `atvDuplicata` (hash SHA-256 do arquivo, chave da atividade, registro manual do mesmo dia). Tela: `openIntegracoes`, prévia `atvPrevia`, `atvConfirma` → **`atvSalvar(A, op)`** (porta de entrada única, também para integrações futuras; grava em `run.history`/`lift.history`/`state.progress` com `imp`). Local: IndexedDB `mt-atividades` (percurso e arquivo original). Detalhe/exclusão: `openAtividade`, `atvExcluir`. Ligações: selo e atalho no Histórico, atalho em `openActivityLog`, `openHistoryEntry`, recordes (gancho `renderRecords`), `checkRunEvolution` só com dados válidos, `_enFeitas`/`enSessaoKcal` (calorias do relógio), Cardio (`openCardio`, bloco `cardio` do Desempenho), Meta Assistente (`maAtividades`, `maInterpret`, sugestão). Histórico de importações em `state.importLog` |
| `58-auditoria-beta55.js` | Beta 55: `mtAtvRitmoImpossivel`/`mtAtvInvalida` (ritmo mais rápido que recorde mundial, bike > 75 km/h, ou `imp.valido===false`) — pergunta no `saveActivityLog`, bloqueia conquistas (`unlockTrophy` com `__mtSemConquista`), refaz recordes e o `checkRunEvolution`; resumo no detalhe da atividade manual (`openHistoryEntry`); Desafios: seção `#mt-novidades` (gancho `renderChallenges`), `mtNovAbre`, indicador numérico da aba (`cqIndicadores`, substitui o `#tab-dot-chal`); Progresso: subtítulo da modalidade (`mtPerfModInfo`), calendário só da modalidade ativa (`renderCalendar`); Treinos: atalho "Importar do relógio" na musculação (`mtTreinosAtalho`); Anatomia: "Seu histórico com este músculo" (`mmHistoricoMusculo`, `mmFicha`); CSS de responsividade (chips que quebram linha, calendário `minmax(0,1fr)`) |
| `59-substituicao-alimentos.js` | Beta 55: troca de alimento por equivalente. `subCandidatos(mid, fid, q)` (mesmo grupo de `NUTRI_CATEG`, refeição leve × prato, nutriente-chave `SUB_CHAVE`, tolerância de kcal e macros, restrições vegetariano/lactose/glúten, sem `NUTRI_FORA`), telas `subAbrir` → `subVer` → `subConfirmar`, `subDesfazer`. Grava só em `state.nutriLog[dia][refeição]`: original `adj[id]={x:1,sub}` e substituto `add[]={id,q,subDe}`; `nutriItemExtra` mostra "no lugar de…" |

| `60-visual-beta56.js` | Beta 56: `atvGraficoSerie` (um painel por medida, `_gfPainel`, ritmo suavizado `_gfSuave`), `atvPercursoSVG` (início/fim com nome, setas, marcas de km interpoladas, legenda), novo `DECO2_SVG.corrida`, contraste (`.pill.on` no Ametista) |
| `61-auditoria-beta58.js` | Beta 58: `mtPausaInfo(mk)`, `mtVoltaReal(min)` (conquista comeback), `mtVoltaNoDia` (calendário), `contextoAluno` ganha `planFuturo`/`semanaInicio`/`pausaReal`; importações robustas (`atvLocalLe` com tempo-limite, `openAtividade` com erro visível); registro técnico de 30 dias (`mtLogPoda`, `mtLogVer`, `mtLogRemover`); `state.impHashes` (duplicata depois do arquivo anual); mapa muscular restrito no treino; série por série no detalhe; CSS de telas pequenas. |
| `62-pdf-beta58.js` | Beta 58: cabeçalho discreto (`pdfArteCab` com ícone de linha, sem marca d'água), `pdfMontarTreino` (figura anatômica da semana via `mmCorpoSVG` + `_pdfCorpoSVG`, uma linha por exercício), `pdfListaCompras`/`pdfMontarCompras` (PDF próprio da lista; o botão da tela de compras chama este). |
| `63-modalidades-beta60.js` | Beta 60: `mtMetricas` filtrada pela modalidade ativa (freq/tempo por modalidade); bloco Calistenia só na musculação; (o "Personalizar treinos" da Beta 60 foi retirado na Beta 61); bloco "Como fazer o circuito" (objetivo Resistência). Parte 54: `_pfCfg()` = personalização do Progresso por modalidade (`state.progressoMod`, Beta 59). |
| `64-conquistas-revisao-beta61.js` | Beta 61: `mtRevisaConquistas()` — depois de excluir/editar um registro, recalcula e tira conquistas/desafios do mês ganhos nas últimas 48 h que deixaram de valer (só as recalculáveis por `checkTrophies`/`checkWeightTrophies`); limpa `conqPend` e `awardQueue`. Chamada por `deleteHistoryEntry`, edição do histórico e `atvExcluir`. |
| `65-motor-individual-dupla.js` | Beta 63: `MM_ENFASE` (classificação muscular refinada em `mmMusculosDe`), `exEstacao` + `MT_ESTACOES`, `liftEscolheIndividual` (chamada por `buildLiftExercises`), treino em dupla (`mtDuplaPublica` → `perfis.{uid}.tr`, `mtDuplaConflitos`, `mtDuplaOrganizar`/`Desfazer`, `openTreinoDupla`), aviso de tempo (`plan.avisoTempo`), conquistas de calistenia/híbrido/dupla (`mtChecaConquistas63`), glifos novos. Beta 64: quantidade 0/1/2+ (`_duplaQtd`, `_eqTenho`, `MT_EQ_GRUPOS`), pendência `falta` sem parceiro, link discreto `#dupla-linha` no fim de Treinos (`mtDuplaLinha`). |
| `66-alimentos-casa-beta64.js` | Beta 64: `NUTRI_MAIS` (alimentos e bebidas novos, categorias `bebidas`/`pratos`), `NUTRI_APELIDOS` + `nutriAddFiltra` (busca sem acento/por apelido), `openMinhaCasa` + linha `#pf-casa-row` no Perfil, CSS da tela da casa (`.fam-bloco`, `.fam-2b`, `.fam-sair`), e o retorno do modo adaptado: wrapper de `regenLiftExercises` guarda `lift.antesAdapt` ao entrar em dor/TPM/leve e devolve o mesmo treino ao sair (mesma semana e mesmo setup). |
| `67-alimentos-rc0.js` | RC 0: `NUTRI_RC0_SAUDAVEIS` (air fryer, quinoa, chia, linhaça, iogurte grego, kefir, frango assado, ovo pochê, verduras, kiwi, ameixa, melão, pão de fermentação natural, crepioca, leites e bebidas vegetais) nas categorias normais (trocas e equivalências); `NUTRI_RC0_FORA` (miojo, calabresa, bacon, salsicha, nuggets, empada, esfiha, pipoca de micro-ondas, picolés, balas, achocolatados prontos…) em "fora da rotina" (`NUTRI_FORA_IDS`). Restrições (`NUTRI_LACTOSE`/`NUTRI_GLUTEN`), `SUB_REFEICAO`, `NUTRI_CRU`, `NUTRI_LIQ`, `NUTRI_USO`, `NUTRI_APELIDOS`; `nutriEquivalencias` embrulhada. **Não** acrescenta pratos ao cardápio (mudaria o prato de cada dia pela posição em `nutriVarIdx`). |
| `68-cronometro-circular.js` | RC 0: desenho do descanso. Elemento único `#rest-timer-banner.rt2` (guardado em `_rtEl`): `.doca` dentro do registro de séries (`#rt-dock`, gancho em `renderSetLogModal`), `.min` pílula ao lado do `#ma-fab`, `.exp` cartão. Embrulha `restDesenha` (desenho), `startRestTimer` (marcação nova) e `stopRestTimer`. Fases de cor `f-ok/f-aviso/f-fim/f-pausa` (`_rtFase`). Ações: `rtExpandir`, `rtMinimizar`, `rtPular`, `rtVibrar`, `rtVoltarTreino`. **Contagem, som, vibração, pausa e retomada continuam no núcleo** (app.js, "TIMER DE DESCANSO"). |
| `69-jornada-corrida.js` | RC 0: `RUN_JORNADA` (9 lições), `rjSemana` (registros da semana pela mesma regra do motor), `rjSugestao`, cartão `#rj-card` (níveis 0 e 1, gancho em `renderSessions`), `rjAbrir`/`rjLida`/`rjOcultar`/`rjMostrar`, estado opcional `state.runJornada = {lidas, oculta}`. `runStatusCard` embrulhada: "Última mudança" (`rjUltimaDecisao`, de `motor.hist`). Atalho no `openRunPainel`. O motor (parte 11) não muda. |
| `70-progressao-musculacao.js` | RC 0: `mtPlato(exId)` (4 sessões em 3+ semanas sem subir carga/repetições e sem fechar a faixa), `smartProgressionHint` embrulhada (acrescenta "rever" só quando a dica não é subir/aliviar; resultado ganha `rever:true`), `mtProgSituacao`, `mtProgResumo`, painel `openProgressaoCargas` e entrada `#pg-entrada` na aba Treinos (musculação). Nada muda sozinho no plano. |
| `71-vibracao.js` | RC 1/2: embrulho único de `navigator.vibrate` (pulsos 1–19 ms → 25 ms; alarme > 250 ms não é cortado; `__vibDiag` guarda as últimas chamadas). `mtVibEstado()` ('sem-api' / 'nao-sentiu' / 'ok' / 'nao-testado', em localStorage `mt_vib_ok`), `mtVibOferecer()`, `mtTestarVibracao()` + "Sentiu?" (`mtVibResposta`). Sem vibração confirmada: some do `openSomFim` e do cronômetro; `restVibrarLigado` embrulhada. |
| `73-importacao-rpe.js` | RC 2: `atvFitRpe(buf)` lê a mensagem de sessão do FIT (campos 192/193); `atvProcessaArquivo` embrulhada (esforço do arquivo, recusa musculação); `atvPrevia` embrulhada (régua 1–10 sem pré-seleção em `#ip-rpe`, escolha do treino da semana em `#ip-plano2` via `atvTreinosAbertos`); `atvSalvar` embrulhada (grava `rpe`/`rpeFonte`, `tipoSessao`, `estagio`); detalhe com "Informar o esforço" (`atvRpeDepois`). |
| `74-corrida-extras.js` | RC 2: `rxEhExtra`, `rxSemana` (planejados, remanejados, extras e cargas), `rAvaliarSemana` embrulhada (sem extras = igual; com extras = original só com planejados+remanejados e a carga extra explicada), `rxOrientacao(agora)` (atenção antes de treino de qualidade/longão), `runStatusCard` e `runFeedbackMotor` embrulhadas. |
| `75-alcance-cardapio.js` | RC 2: `famAlcance()` / `famAlcanceDefine` (`nutriConfig().famAlcance`), linha `.fam-alc` nas refeições compartilhadas (administrador), `nutriRemover`, `nutriAddAbrir` e `nutriTrocar` com alcance lembrado, pergunta com "lembrar" (`famPerguntaAlcance`), `famDesfazer` (barra `#mt-desfazer`). |
| `76-sono.js` | RC 2: `state.sono = {on, n:{dia:{h,dor,aco,q,d}}, pulou}`; Home `#sono-manha` (de manhã, só ligado); `sonoRegistrar`, `openSono` (gráfico `sonoGrafico`), entrada `#sono-entrada` em Progresso; `sonoSinal()` e influência em `runStatusCard`, `rAvaliarSemana` (segura avanço com 3+ noites ruins) e `smartProgressionHint`. |
| `77-desafio-juntos.js` | RC 2: `state.desafioJuntos = {on, meta, desde}`; publica `perfis.<uid>.dj` (embrulha `_famMeuPerfil`; parte 49 compara `dj` no envio); `djParticipantes`, `djSemanas`, seção `#dj-box` em `openFamilia`; conquistas `jun_semana1`, `jun_10`, `jun_4sem`, `sec_provagrupo`. |
| `78-inicio-enxuto.js` | RC 2: `mtInicioPadraoNovo()` (só ao concluir o cadastro, gancho `saveQuiz`): conta nova sem histórico começa sem Água, Frase e Fase do plano; modo Gratuito "Padrão" (`state.inicioBasico = 'padrao'`). |
| `79-rc3-contas-estabilidade.js` | RC 3 (Etapa 1): isolamento de contas no aparelho (`mt_conta_local`, `metatreino_theme_uid`, `mtLimpaLocalPessoal`, `mtContaLocalSaiu` chamado pelo `doLogout`; o tema da conta sempre vale); esforço × cansaço (`mtRelatosCansaco`, `mtNemAPreguica`; relato = `state.relatosCansaco` gravado pelo `maTired`, "acordei cansado" no sono ou "cansado" escolhido no registro antigo sem rpe); correção única (`mtCorrecaoRC3`: refaz recordes com `mtPrRecalcularTudo` a cada entrada e retira uma vez `first_pr`/`pr_5`/`pr_20`/`rain_check` que não se sustentam → `state.conqRevogadas`, respeitado pelo `mesclaEstado`); conquistas em dupla conferidas quando o grupo publica horários novos (`mtDuplaRecheca`, gancho em `_famAplica`). |
| `80-rc3-calculos-registro.js` | RC 3 (Etapa 2): **motor único do volume** `mtVolumeEntradas` / `mtVolumeTreino` (carga registrada × reps; sem dobrar halter; peso do corpo fora; carga extra em `kgExtra`; tempo fora); cards (`mtsDeHistorico` musculação = séries concluídas; `mtsDeSemana` com `periodo` e `lista` por dia — desenhados em `mtsDesenhar`, parte 26); registro de atividade (atalho de importar em `openRunLog`; `#home-registrar` só sem plano de corrida; nada de importar na musculação); cronômetro de exercício por tempo (`MT_CRON`, `mtCronIniciar/Pausar/Retomar/Concluir/Descartar`; `mt_cron_ex` detecta interrupção); carga extra (`state.prefs.ocultarCargaExtra`, `mtCargaExtraOcultar`, linha `#pf-cargaextra-row`); PDF série por série (`mtPdfSessoesSeries`; coluna de tabela com `quebra:true`); CSS das conquistas. |
| `81-rc3-sono-agua-semana.js` | RC 3 (Etapa 3): sono em 5 níveis (`q5`, `d5`; `q`/`d` de 1–3 continuam derivados para o resto do app), horários com total exato (`sonoHorasExatas`), `sonoAnalise`/`sonoAnaliseHTML` (médias da semana e do mês, regularidade, sono × treinos), média de 7 dias no `sonoGrafico`; Início: atalho `.met-sono` no lugar da Água (bloco `sono` em `INICIO_BLOCOS`; `agua` saiu); Alimentação: `#nutri-agua`; Atividade da semana nova (`mtSemanaAtiv`; `renderQuickStats` e `openAtividadeDetalhes` substituídos). RC 4: formulário único do sono (minutos inteiros, `_sonoLeTotal`), `sonoAnalise` com sono × musculação/corrida/caminhada/bike, paleta de 5 cores distintas, `renderQuickStats` com um detalhe por parte (`openAwDetalhe('plano'|'dia'|'series'|'semanas'|'extras')`). RC 5: `renderQuickStats` volta aos anéis (`_awMinutos` para quem só corre), cada linha abre o seu `openAwDetalhe`. |
| `82-rc4-sessoes-hoje-treinos.js` | RC 4 (Etapa 1): migração única das **sessões** (`mtSessaoMigrar`, chamada no `ensureStateShape`); linha "Hoje" com as duas modalidades (`mtHojeDuoDesenha`) **removida no RC 5** (a função só apaga uma linha que tenha sobrado; `mtHojeModalidade` continua); **volta à aba Treinos** (`mtSessaoPadrao` no `goTab('sessions')` vindo de outra aba: treino em andamento → treino de hoje → próximo da semana; a escolha feita na hora é respeitada). |
| `84-rc6-aniversario.js` | RC 6: cartão de aniversário do Início (bolo em SVG, sem emoji, 5 frases por ano), gancho do `renderHome`. |
| `83-rc4-desafios-inicio.js` | RC 4 (Etapa 2): **aba Desafios** reorganizada (`mtDesafiosOrganiza`, último gancho do `renderChallenges`: move os blocos das outras partes para as seções Desafio atual, Em grupo, Conquistas, Histórico e Em breve); desafio do mês no Início em uma linha (gancho do `renderMonthlyCard`; os elementos antigos ficam escondidos porque outras partes os atualizam); **indicadores do Início** com regra única `mtIndicadoresAjusta` (as cópias das partes 16 e 28 saíram); CSS do aviso de conquista, das dicas de clima recolhidas e das metas do mês. |

### RC 11 — Atualização 3: motor de orientações
- Parte 86 (`86-rc11-motor.js`): `mtMotor()` (fonte única), `mtMotorRpe` (fato × estimativa), `mtExtrasEntre` (regra única de extras; `_awExtras` da parte 81 chama esta), `mtMotorCorrida` (volume e ritmo; usada pela `analiseCorrida` da parte 05), `respostaRecuperacao` / `mtMotorHTML` (assistente), `mtMotorHojeHome` (cartão de sugestão do Início, parte 05, e lembrete).
- Parte 87 (`87-rc12-temas-natal-ardosia.js`): temas Ardósia e Natal (cores no index.html), `natalTemporada()` (1º/11 a 1º/1, Brasília), `temaVisivel`, `temaForaNatal` (preferência preservada), ganchos em applyTheme/currentTheme/setTheme, enfeites `#natal-orn` e estrela/pinheiro na `cenaInicio`. Pisca-pisca (CSS natPisca/natBrilho).
- Parte 88 (`88-rc12-desafio-apagado-avatares.js`): `loadEventosCustom` (servidor), `mtLimpaEventosOrfaos`, `state.eventosApagados` + `mtAplicaEventosApagados`, filtro em `todosEventos`, `apagarEventoAdmin` com resumo de participantes; imagem do perfil (`AVATARES`, `mtAvatarSvg`, `mtImgModo`, `mtAvatarDoPerfil`, `mtImagemPerfil`, `onPhotoPicked` com prévia, `pickPhoto`).
- Parte 89 (`89-rc13-animacoes-tema-padrao.js`): Perfil sem desenho (`decoChaveDaTela`), animações de clima/Natal (`mtAnimacoesConfere`, classes `mt-anim-clima`/`mt-anim-natal`/`mt-anim-pausa`), Natal como tema padrão (`temaPadraoApp`, `mtTemaManual`, `mtTemaPadraoConfere`, `_mtTemaPadraoAparelho`).
- Parte 90 (`90-rc16-ano-novo.js`): tema/cena de Ano Novo (27/12 a 2/1): `CENA.fogos` animável, `_anoNovoCena`, `anoDaVirada`, mensagem "Feliz Ano Novo + ano", `#anonovo-orn`. Temporadas em `temporadaAtual()` (parte 87).

### RC 20 · Etapa 1 — musculação mais automática
- Parte 992 (`992-rc20-treino-automacao.js`): `mtTreinoGrupos(w)` (mesma regra de grupos da tela), `mtTreinoOrdenado(w)` (aplica `state.treinoOrdem[treino] = {g:[...], ex:{grupo:[ids]}}`; desconhecidos ficam no lugar), `renderLiftBlocksBase` embrulhada (cópia ordenada + barra `#trc`), ganchos `openSetLog`/`closeSetLog` (próximo grupo só no salvar que completa o grupo; `curLog.__jaFeito`; pref `state.prefs.treinoAvanco`), tempo `state.liftSessao = {dia, wk, inicio, pausas:[{de,ate}], pausadoDesde}` (`mtSessao*`), gancho `finishLiftWorkout` (resumo `.ts-res` e pergunta >3 h) e `confirmLiftWorkout` embrulhada (grava `duration` efetivo, `durationTotal`, `pausaMin`, `tempoFonte`), janela `mtTreinoOrganizar` (reusa `PI_ALCA`/`_piArrasto`; `_piSalvaOrdem` embrulhada para `data-grupo="treino"`).
- Parte 97 (correção): `_mtFormasDasEtapas` não volta ao primeiro objeto; `mostra` termina sempre no M.
- Parte 993 (`993-rc20-assistente-proativo.js`, RC 20 · Etapa 2): `MA_VOZ[persona]` (frases de cada personalidade: saud, retorno, hoje, feito, fecho, falta, descanso, parado, cargas, semana e respostas), `maOpeningSummary` embrulhada (troca as linhas pela voz, insere a observação, tira 🟡/🔴 e "Percebi isso" quando há observação), cumprimento por período `_maPeriodo()` (manhã 5–12, tarde 12–18, noite 18–5; marca `mt_ma_<uid>_saud`), gancho `openAssistant` (conversa retomada em período novo → cumprimento curto + observação via `_maFala`, que espera a conversa parar), `maNudge` embrulhada (observação no balão só no lugar de nada/curiosidade; `_obs` marca ao abrir). Observações `mtMaObservacao()` em ordem: falta (`_maObsFalta`), descanso, parado (3–5 dias), cargas (`mtMaCargasParadas`, Premium via `mtTem('assistente')`, calada por `evolucao_cargas`/recuperação ruim), semana. Cada uma uma vez (`mt_ma_<uid>_obs_<id>`). Botões `mtMaAcao` (fazer → só abre o treino; hojenao; bem; cansado → `maTired`, que pergunta antes de deixar leve; treinos; evolucao; desliga). Controle `state.prefs.maProativo = {nada, off:{tipo}}` (`mtMaProDefine`, tela `#ma-ini` dentro de `mtPersonaTela`), pergunta `iniciativa` ("pare de me cobrar"). Não muda plano, cargas nem histórico.
- Parte 98 (RC 21): `mtPlanoSemana` não conta o treino de HOJE como previsto antes de feito; `mtPersonaRedige` (Direto) não acrescenta a cobrança da semana quando o texto já é a observação de falta.
- Parte 994 (`994-rc21-prontidao-melhorias.js`, RC 21):
  - `mtProntidao()` com trava `_ptDentro` (motor → `mtProgResumo` → `smartProgressionHint` → prontidão voltava ao motor), cache de 20 s (`_ptChave`, `mtProntidaoLimpa`) e cálculo em `_mtProntidaoCalc`. Regras: cansaço relatado (2 dias) ou 2+ noites ruins → leve; noite ruim, sinal `atencao` de hoje do motor, RPE 9+ nas 2 últimas sessões (4 dias) ou 6+ dias seguidos → manter.
  - Cartão `#home-pront` (CSS `order:21!important`, logo depois de `#today-slot`), bloco `prontidao` em `INICIO_BLOCOS`; `smartProgressionHint` embrulhada (card-ok vira card-info se a prontidão não for "boa").
  - Abertura do assistente sem "Já concluiu"/"Está no MetaTreino há" e com a linha de prontidão.
  - `calcStreak`/`calcBestStreak` com todas as modalidades (`_mtUneSeModulo`).
  - Início enxuto: `inicioOcultos` embrulhada → `mtInicioPadraoOcultos()` (frase e treinos; RC 22: sono/alimentação saíram) só quando `state.inicioOcultos` não é lista.
  - Painel: `mtAdmSumindo()` (usuariosCache × allowCache, ativos, 7–90 dias), gancho `renderAdminStats` (`#adm-sumindo`), `mtAdmSumindoCopia`.
  - Meta de peso: `state.user.profile.metaPeso = {kg, ate, iniKg, iniEm}`, `mtMetaPesoStatus/HTML/Editar/Salvar/Remover`, gancho `renderProfile` (`#meta-peso` após "Registrar peso hoje").
- Parte 995 (`995-rc21-simplificacao.js`, RC 21):
  - `perfOcultos` embrulhada: Premium nunca personalizado → `c.ocultos = mtPerfPadraoOcultos()` (metas, distribuicao, sono se não usa) uma vez por modalidade (`c.rc21`); Básico sem `basico` → união com o padrão.
  - "Copiar a última vez": gancho `renderSetLogModal` (`#sl-copia`), `mtSlCopiaUltima()` preenche com `__pre:true`; ganchos `concluirSerie`/`updateSet` tiram a marca; gancho `closeSetLog` (antes) descarta as séries `__pre`.
  - `maSugsHTML` embrulhada: `MA_SUGS_LIFT`/`MA_SUGS_RUN` + `_comandos` ("Mais perguntas"); com `_yes`/`_no` pendente, fica igual.
- Parte 996 (`996-rc22-remocoes.js`, RC 22): sono e alimentação fora. Blocos `sono`/`alimentacao` saem de `INICIO_BLOCOS`; `sono` de `PERF_BLOCOS`/`PERF_PADRAO`; `MT_RECURSOS.alimentacao/pdfAlimentacao` apagados; entradas (`openNutri`, `openAgua`, `openSono`, `sonoRegistrar`, `aguaAdd`, `pdfAlimentacao`…) viram aviso; tiles do Início viram ''; CSS `#rc22-fora-css`. Limpeza `mtRc22LimpaDados` (gancho `saveData` antes): apaga `state.sono/agua/nutriLog/nutriAval` e do `state.nutri` deixa só `familia` (o grupo do treino em dupla). Grupo: `mtFamSemComida` (gancho `openFamilia`) esconde refeições/compras/PDF e troca o texto; `#pf-casa-val` sem "cardápio". Assistente: atalhos agua/sono/comer_treino/plano_alimentar fora; `maTryCommand` intercepta "bebi…/dormi…/registrar água". Conquistas: `MT_CONQ_FICAM` (30); `TROPHIES` cortado no lugar; `MT_CONQ_SAIRAM` (+ secretas de hábito) limpo de `state.trophies/trophyDates` (gancho `saveData`) e bloqueado em `unlockTrophy`. Conquista especial (`config/specialAward`) intacta.
- Parte 997 (`997-rc22-minha-ficha.js`, RC 22): Minha ficha = `plan.workouts` montado pelo aluno + `plan.ficha = true` (+ `plan.auto = {workouts}` para voltar; `state.fichaSalva`). Sob a ficha ficam parados `variarLiftExercises`, `regenLiftExercises`, `b33CorrigeFichas`, `evoTransicaoFim`, `rotacionarBlocoLift`; `maApplyPain/Light/TPM/Cramp/Equip/BackToNormal` ganham a nota `FC_NOTA`; `maApplySchedule('lift')` leva à ficha; `evoLiftAplicar` só muda o nível; `toast` não mostra "troquei os acessórios". Editor: rascunho `_fc`, `_fcTela`, `mtFichaEscolher/Add/EditaEx/EditaOk/Move/RemoveEx/NovoTreino/RemoveTreino/Dia/Nome`, `mtFichaSalvar` (valida: treino vazio, dia repetido, faixa), `mtFichaMonta` (k por ordem de dia, parts, duração), `mtFichaSair`, `mtFichaUsarSalva`; entrada `#fc-entrada` em `renderPlan`; pergunta `minha_ficha`. Bi-set: `ex.biset` (com o próximo); `mtBiPar`; `renderExerciseCard` com selo `.bi-badge`; `concluirSerie` com `__biSemDescanso` → `startRestTimer` não roda no 1º; gancho `renderSetLogModal` (`#bi-ir`: "Ir para…" / "← Voltar para…", `mtBiIr`).
- Parte 998 (`998-rc23-ficha-assistida.js`, RC 23): `MT_RECURSOS.fichaAssistida`. `mtFichaSugestoes()` (trocar via `mtMaCargasParadas` + `mtFaVariacao`, bloqueado com prontidão ruim; recuperar com 6+ semanas desde `fichaEm`/último 'recuperar'; renovar com 8+ semanas — último exercício de cada treino, não troca par de bi-set; equilibrio Peito×Costas/Pernas). Config `plan.fichaAssist = {adiadas:{id:ts}, nunca:{tipo:true}}`. `mtFichaAplicar` (Premium; registra `plan.fichaLog` ≤20 com `antes`), `mtFichaAdiar` (7 dias), `mtFichaNunca`, `mtFichaReativa`, `mtFichaDesfazer`. Recuperação: `plan.fichaAjuste = {tipo, de, ate}` → `seriesPlanejadas` e `renderExerciseCard` com −1 série; aviso `#fa-rec` em `renderSessions` (expira sozinho), `mtFichaEncerraRecuperacao`. Cartão `#fa-card` após `#fc-entrada` em `renderPlan` (Básico: contagem + 'Ver no Premium'). Assistente: `MA_OBS_ORDEM` ganha 'ficha' (Premium), `MA_PRO_ITENS` ganha 'ficha'; `mtMaObsHTML`/`mtMaObsBolha` embrulhadas. Editor `_fcTela` embrulhado com Desfazer/Reativar. Ao aplicar, `_faTelaMontagem(s)` abre `runBuildingScreen('lift', …)` (Metamorfose) só para mostrar a mudança, que já foi salva (`window.__faSemTela` desliga). **RC 24:** `mtFaSemanasEfetivas(t, pausaZera)` (semanas seg–dom com sessão de musculação; pausa de 10+ dias zera para a recuperação).
- Parte 999 (`999-rc23-sua-evolucao.js`, RC 23): `MT_RECURSOS.evolucao`. `mt1rm` (Epley), `mtEvolucaoExercicios()` (1ª sessão × melhor das 2 últimas; 2+ sessões em 14+ dias; sem isométricos), `mtEvolucaoMes()` (treinos, volume kg×reps, recordes = sessão acima de todo o histórico anterior do exercício), `mtEquilibrio()` (séries por grupo/semana em 28 dias). Tela `mtEvolucaoAbrir` (#ev; Básico: 1 exercício + bloqueios). Cartão `#ev-card` no topo do Progresso (gancho `renderPerf`, só musculação). Linhas novas na tabela de `openPlanos` (#pl-rc23). Pergunta `evolucao_forca` ('estou evoluindo?'). Peso no Início: `mtPesoCartao()` (curva `mtPesoCurvaSVG`, até 10 pesagens; meta via `mtMetaPesoStatus`), classe `.met-peso2` em grade de 2 colunas; chamada em `renderHome`, `goTab('home')` e por um MutationObserver em `#home-metrics` (o cartão é refeito por caminhos diferentes). **RC 24:** fonte `mtEvFonte()` (= `arqDados()` quando o arquivo está carregado; senão `state.progress`; cache por `_savedAt`), `mtEvCarregarArquivo()` (sob demanda); `mt1rm` só 1–12 reps; `mtEvolucaoExercicios` (3+ sessões em 21+ dias; começo = melhor das 2 primeiras; agora = melhor das 3 últimas; `conf` boa/baixa; `pausaSem`; `adaptacao`; `maior`); `mtEquilibrio` divide por semanas com treino (`.semanas`, `.poucas`).
- Parte 9991 (`9991-rc24-esforco-repetido.js`, RC 24): `mtTreinoNoLimite(k)` (2 das 3 últimas sessões do treino com RPE 9–10, a última 8+, há ≤ 21 dias), `mtTreinosNoLimite()`; `smartProgressionHint` embrulhada (card-ok → card-info "mantenha a carga hoje" quando o treino em que o exercício foi feito está no limite); observação `limite` em `MA_OBS_ORDEM`, chave em `MA_PRO_ITENS`, textos `LM_VOZ` por personalidade.
- Parte 9992 (`9992-rc25-visual.js`, RC 25): **tema MetaTreino** (chave `esmeralda`; cores no `index.html`, bloco `[data-theme="esmeralda"]`; no script do `<head>` entra na lista válida, nas `cores` e vira o padrão; `window.__mtTemaInicial` = o tema que o aparelho tinha antes do app rodar). Registro em `THEMES`, `TEMAS_GRATIS`, `TEMAS_NOTURNOS`, `TEMA_ORDEM_CAD` (primeiro). `normalizaTema` embrulhada (desconhecido → esmeralda), `temaPadraoApp` = temporada ou esmeralda, `temaGratisDe` (zepp → esmeralda), `temaForaNatal` sem escolha → esmeralda. Na carga, desfaz só o "zepp" que o app.js aplica antes de conhecer o tema (quando `__mtTemaInicial` era vazio ou esmeralda); `_tcAplica` embrulhada (carrossel fora da tela não aplica tema); remonta o carrossel do cadastro. **Início:** `mtSemanaIntegrada()` (7 dias × modalidades: feito/previsto/hoje/faltou/pulou; totais e km), `mtSemanaCartaoHTML`/`mtSemanaCartao` dentro de `#home-quick` (classe `si-card`; `renderQuickStats` embrulhada → os anéis somem), `#scr-home .week` escondida; `INICIO_BLOCOS`: 'atividade' vira "Semana", 'semana' sai, entra 'evolucao' (`#home-evo`); `inicioOcultos` embrulhada (quem via a grade mas tinha escondido os anéis continua vendo). `mtInicioEvo`/`mtInicioEvoHTML` (exercício que mais evoluiu + meta de peso). `mtInicioOrdemRC25` (`#rc25-ordem-css`: sugestão 36 e evolução 33 só sem `state.inicioOrdem`). **Progresso:** `PF_SECOES` + `mtProgressoSecoes()` (títulos `.pf-sec` e ordens em `#rc25-pf-css`; nada quando `_pfCfg().ordem`). CSS comum `#rc25-visual-css` (só variáveis do tema; ícone de corrida branco nos temas de `TEMAS_CLAROS`; `#pf-mod` quebra linha).
- Parte 9993 (`9993-rc25-avatares.js`, RC 25): `AVATARES_NOVOS` (24: `g`, `p` pele 0–5, `h` cabelo, `c` cor, `b` barba, `a` acessório, `r` roupa cam/reg/jaq, `rc` cor da roupa, `f` fundo), `mtAvatarNovoSvg(id)` (degradês com id único por desenho, recortado no círculo), `mtAvatarNovoRotulo` (aria-label), `mtAvatarSvg` embrulhada; os novos entram no começo de `AVATARES`/`AV_POR_ID`, os antigos ficam em `MT_AV_CLASSICOS`; gancho `mtImagemPerfil` (títulos "Coleção MetaTreino" / "Clássicos"). Escolha continua em `profile.avatar`.
- Teste: `testes/rc25.py`.
- **RC 25.1** — Parte 9994 (`9994-rc251-acabamento.js`): (1) tema esmeralda retirado: `MT_TEMA_SAIU = {esmeralda:'zepp'}`, `mtTemaMigra()` (aparelho: `metatreino_theme`, `metatreino_tema_fora_natal`, `mt_tema_conf`; conta: `prefs.tema/temaForaNatal/temaPremium`). (2) `mtTemaEsperado()` (temporada pela regra da CONTA → escolha `mtTemaManual` → padrão) e `mtTemaResolve()` (gancho `bootAfterAuth` depois, e na carga se `__mtOk`; aplica, grava `localStorage mt_tema_conf`, chama `mtSazAberturaDecide`). (3) abertura neutra: classes `ab-neutra`/`ab-neutra-clara` em `#mt-abertura` (variáveis próprias). (4) aniversário: `mtAniversarioDesenha` substituída (cartão `.bd3-card`, `BDAY3_ARTE`, `state.prefs.bday = {ano, visto, fechado}`, `mtAniversarioFechar`), `CENA.baloes` = bandeirinha. (5) Desafios: `mtEventoNovo` substituída (visto em `state.prefs.chalVistos`, ≤24; `mt_chal_visto` só reserva), `mtChalMarcaVisto`, `mtConqPendLimpa` (tira da fila só conquista inexistente/retirada), faixa `#chal-novidades` (`mtDesafiosNovidades`), `mtDesafiosEntrou` (gancho `goTab('challenges')`); `#tab-dot-chal` escondida. (6) CSS `#rc251-vis-css` (números em Outfit tabular, `#perf-evo .evo-chips` em uma linha, espaço no fim das telas).
- Parte 990 (RC 25.1): sem aplicação antecipada da temporada na carga (saiu `MT_TEMA_AO_ABRIR`/`__ttPrimeiraVez`); a decisão da cena virou `mtSazAberturaDecide()` (chamada pela 9994 depois do tema resolvido; segura até `max(início+3,8 s, agora+2,6 s)`); `mtGestoRecente()` (toque/tecla nos últimos 8 s) conta como escolha no `setTheme`.
- Parte 9992 (RC 25.1): bloco do tema esmeralda retirado; `_tcAplica` só aplica depois de um toque (`mtGestoRecente`); Semana: itens com `at/id/km/min`, `_siMarcador` (dia com 2+ = `.si-multi` com o número), `_siLinhas` (`.si-lista`, uma linha por atividade), `mtSiDia(t0)`, `mtSiAbrir(t0,k)` (feito → `switchModule` + `openHistoryEntry(idx)`; hoje → Treinos; outros → `openDayDetail`), extras ("2 de 2 + 1 extra").
- `index.html` (RC 25.1): script do topo não usa tema de temporada como provisório sem `mt_tema_conf`; bloco `<style id="rc251-temas">` (Coral, Ametista, Ardósia, Natal, Ano Novo; borda dos cartões nos temas claros).
- Teste: `testes/rc251.py`.
- **RC 26** — Parte 9995 (`9995-rc26-metas.js`): metas de desempenho. Dados `state.metasDesempenho = [{id, tipo:'forca'|'corrida', ex, nome, km, alvo, ini:{v,em}, prazo, criadaEm, concluidaEm, final}]` (até 8 ativas, 20 concluídas). Séries: `mdSerieForca(ex)` (Epley por sessão via `mtEvFonte`/`_evMelhor`), `mdSerieCorrida(km)` (Riegel 1,06; corridas de 40–150% da distância e ≥ 3 km; sem caminhada e sem importação inválida). `mdAtual` (melhor das 3 últimas), `mdProgresso`, `mdPrevisao` (melhor por semana; 4+ pontos em 21+ dias; reta; `conf` boa = 6+ pontos e R² ≥ 0,5; `semTendencia`; `longe` > 540 dias), `mdPrevisaoTxt`. `MT_RECURSOS.metasPrevisao` (Premium). `mdItens` (inclui a meta de peso da 994), `mdPrincipal`, `mdConfere` (concluída → toast). Telas: `#mt-metas` (Progresso, order 2; ganchos `goTab('perf')`/`renderPerf`), `mdVer` (gráfico `mdGraficoSVG`), `mdConcluidas`, `mdNova`/`_mdTela`/`mdSalvar` (estado `_md`), `mdExcluir`. Início: `mtInicioEvoHTML` substituída ("Seu progresso"), `mtInicioPadraoOcultos` + `mdInicioPesoUmaVez` (`prefs.rc26Peso`): bloco `peso` sai do padrão uma vez. Texto das Integrações sem "calorias do dia" (gancho `openIntegracoes`).
- Parte 9992 (RC 26): `_siMarcador` — duas modalidades no dia = `.si-duo` (SVG 28×28, recortes `sd<t0>a/b/c`, `ICO_SVG.dumbbell` no triângulo de cima, `ICO_SVG.run` no de baixo; classes `L-<situação>`/`R-<situação>`); modalidade repetida = `.si-cont` no canto.
- Parte 9994 (RC 26): `CENA.baloes` = brilhos em volta do cume (`.bd-cume`), sem bandeirinha. Escolha de tema com data: `setTheme` embrulhada (com gesto) grava `localStorage mt_tema_escolha = {t, em, uid}` e `prefs.temaEm`; `_mtEscolhaLocal()`; em `mtTemaEsperado`, a escolha do aparelho mais nova que `prefs.temaEm` vale e sobe para a conta. Sair da conta apaga `mt_tema_escolha`.
- Parte 990 (RC 26): `_ttSalva` grava `cfg.em`; `_ttCfg` escolhe a cópia mais nova entre conta e aparelho.
- Teste: `testes/rc26.py`.
- **RC 27** — Parte 9996 (`9996-rc27-carga-combinada.js`): camada de AJUSTES sobre os avisos do motor (`mtMotor`, partes 86/98), sem regra paralela. `CC_TIPOS` (run_leve, lift_pernas_leve, lift_pernas_manter, lift_leve: textos de "programado"/"sugerido"), `ccPropostas()` (sinais pernas_corrida, corrida_pernas, pernas_amanha, esforco_seguido, carga_pico/corrida_volume + plano de hoje não feito via `_motHoje`; aviso estimado com `dados.pouco` não vira proposta; uma proposta por modalidade). Estado `state.cargaComb = { ajustes:[{id, dia, tipo, mod, k, sinal, de, para, em}], decisoes:[{id, sinal, tipo, acao:'aplicou'|'ignorou'|'adiou'|'desfez', ate, em}] }` (≤ 60 decisões; ajustes de até 7 dias). `ccVisivel` (aplicado / proposta / silenciado = mesmo sinal recusado 2× em 14 dias), `ccDecide(id, acao)`. Efeitos só no dia e no treino do dia: `seriesPlanejadas` e `renderExerciseCard` embrulhadas (−1 série em exercícios de 3+ séries: todos em lift_leve, só pernas em lift_pernas_leve), `smartProgressionHint` (card-ok → "mantenha a carga"), sessão registrada recebe `ajusteCarga` (ganchos `confirmLiftWorkout`/`saveRunLog`). UI: `#cc-card` no Início (order 22, bloco `ajuste` em `INICIO_BLOCOS`), `#cc-treinos` depois de `#sessions-chips`, link "Carga da semana" no fim de `mtProntidaoHTML`; `ccAnalise()` (`#cc-analise`: 7 dias com `_motAtv`, `M.carga`, `M.corrida`, `ccTipico` = mediana do esforço registrado em 28 dias, próximos 3 dias, `ccConflitosPlano`). Acabamento: `mtFmtBRNo` (vírgula decimal em `#pf-body-card`, com observador só nesse cartão).
- Parte 993 (RC 27): textos da observação `parado` falam em "treino registrado".
- Teste: `testes/rc27.py` (15 cenários + integridade).
- Teste: `testes/rc20-e1-treino.py`.

### RC 19 — refinamento da Metamorfose, datas especiais e cupons promocionais
- **Nome das partes:** `990-…` e `991-…` entram DEPOIS de `99-…` na ordem alfabética (o `-` vem antes dos dígitos). Se o seu `fonte/montar.py` filtrar só nomes com dois dígitos (`\d\d-`), ajuste o filtro para aceitar três.
- Parte 97 (ajuste RC 19): `MT_DETALHES[forma]` = camada de detalhes de cada objeto (SVG com classes `.d` traço que se desenha via `pathLength=1`, `.fino`, `.f` preenchimento sutil, `.fu` furo na cor do fundo, `.mf-tx`, ponteiros `.mf-pont` do cronômetro), desenhada no `<g class="mf-det">` ~820 ms depois do início de cada metamorfose e apagada antes da próxima. Contornos novos de `halter`, `barra`, `pino` e `tenis`; `coracao` saiu de `MT_FORMAS`, `MT_MF_RUN` (🧩 → cronômetro) e `MT_MF_RESERVA`. Forma nova: contorno em `MT_FORMAS` + detalhes em `MT_DETALHES`. Correção: `mtAniversarioDesenha` mantém `#bday-title` (oculto) e repõe `#bday-msg` — o `renderHome` do app.js escreve nos dois a cada visita.
- Parte 990 — **ajuste 3 (vale este):** (A) regras do tema: `_ttCiclo` (1º/11 a 2/1), `_ttCfg`/`_ttSalva` (`state.prefs.temaTemp` + `localStorage mt_saz_tema`), `mtTemaTempConfere` (aplica Natal a partir de 1º/12 e Ano Novo em 27/12; guarda o tema de antes em `temaForaNatal`; `semAno`), `setTheme` embrulhada (só toque de verdade — `navigator.userActivation.isActive` — conta como escolha manual → `recusa` no ciclo), aviso `mtTemaAvisoAtual`/`mtTemaAvisoResponde`/`_ttCartao` (`#tt-aviso`, order 11) e `mtAvisoImportante` embrulhada (assistente); aplicação antecipada ao carregar (abertura já no tema). (B) abertura: só com o tema da temporada ativo (`_mtSazNoTema`); Natal usa `NATAL_CENA.estrelaBelem/feixe/arvore/presepio` (parte 87) dentro do SVG da abertura, `MT_SAZ_VB.natal`; Ano Novo `_sazCamadaAnoNovo`. Sem preferência própria (o tema é o controle). Card da semana: parte 96 (`MTS.semKm`/`MTS.semTempo`, `mtsSemana`, `mtsAplicaPrivacidade` para `tipo:'semana'`) e parte 95 (`lista[]._nome/_km/_tempo`). **RC 24:** `MT_TEMA_AO_ABRIR` (tema antes da troca automática) e `window.__ttPrimeiraVez`: a abertura da temporada só sai se o app abriu no tema da temporada ou se é a 1ª aplicação automática no aparelho.
- Parte 990 — ajuste 2 (substituído pelo 3): Natal/Ano Novo DENTRO da abertura. Ao carregar, se `mtSazonalAtual()` e `_mtSazLigado()` (`localStorage mt_saz_off` + `state.prefs.sazAnim`), `_mtSazDecora(#mt-abertura, o)` troca o `viewBox` para `MT_SAZ_VIEWBOX`, acrescenta `_sazCamadaNatal`/`_sazCamadaAnoNovo` (classes `szt-*`) no mesmo SVG e a mensagem (`.ab-saz`) depois do `.ab-marca`; `_mtAppPronto` é embrulhada para segurar até `MT_SAZ_SEGURA` (3,8 s). Reduzir movimento: `mtSazonalMostra(o, {estatico:true})`. Virada/prévia: `mtSazonalMostra` (`#mt-saz-ov`, mesma cena, animações da parte 97 copiadas no CSS), `mtSazonalVirada` (sessionStorage `mt_saz_fase`). A parte 97 não foi alterada. O texto abaixo descreve a versão anterior (cena separada), substituída:
- (anterior) Parte 990 (`990-rc19-animacoes-sazonais.js`, refeita no ajuste da RC 19): momento de Natal/Ano Novo na entrada do app (não é a abertura nem o tema). `mtSazonalAtual(data)` → `{id:'natal'|'anonovo', fase:'preparo'|'dia'|'antes', ano}` (1º–24/12 preparo, 25/12 Feliz Natal, 26–31/12 expectativa com o ano seguinte, 1º–5/1 Feliz Ano Novo; hora local). Textos em `MT_SAZ_MSG`. `mtSazonalTenta()` devolve `mostrou|esperar|nao` (marca diária `mt_saz_<uid>_<AAAA-MM-DD>`; `_mtSazLivre`: Início ativo, sem abertura/montagem/janela/descanso/séries abertas); `_mtSazEntrada` (gancho `renderHome`) espera a abertura sair e entra logo depois. `mtSazonalMostra(o)`: cenas `_sazCenaNatal` (cristã: estrela de Belém, manjedoura, árvore) e `_sazCenaAnoNovo`, ambas com `_sazMontanha` = mesmos caminhos do `MT_ABERTURA_SVG` (parte 97, não alterada) em `_SAZ_MT` e bandeira na cor do tema. Conferência a cada 30 s só em 25/12 e 1º/1 (viradas). Preferência única `state.prefs.sazAnim` (linha `#pf-saz-row` no Perfil, com "Ver agora" = `mtSazonalPrevia`). Os temas de Natal (parte 87/89) e Ano Novo (parte 90) continuam iguais.
- Parte 991 (`991-rc19-cupons-promocionais.js`): `cuponsPromo/{CODIGO}` + `usos/{email}`; `cupomPromoResgatar(cod)` (transação: contador +1, registro, Premium em `usuariosAutorizados` com `cupomPromo`/`cupomPromoEm` — não mexe em `cupom`/`cupomEm` da Beta 48); `cupomResgatar` embrulhada (procura promocional primeiro; 8 caracteres sem promocional → fluxo antigo `_cpLegado`); `cpSituacao`, `cpBase` (mesma conta das regras); admin: `openCuponsPromo`, `cupomPromoCriar`, `cupomPromoStatus`, `cupomPromoEditar`/`cupomPromoSalvarEdicao`, `cupomPromoExcluir` (sem usos apaga; com usos arquiva), `cupomPromoUsos`; linha `#adm-cupomp-row` no Painel.
- **Regras:** `firestore.rules.cupons-rc19` (bloco para ACRESCENTAR às regras atuais; não substitui nada). Teste real: `testes/rc19-regras-cupons.emulador.test.js` (emulador).
- Testes: `testes/rc19-cupons.py` (com `testes/rc18-kit/regras-cupons-mock.js`, espelho das regras no Firebase simulado) e `testes/rc19-sazonais.py`. O Firebase simulado (`rc18-kit/mock-firebase.js`) agora grava lote/transação de forma atômica, refaz transação quando o que foi lido mudou e aceita `__mockRegras`/`__mockRegrasLeitura`.

### RC 18 — correções críticas, compartilhamento, abertura, assistente e hábitos
- Parte 95 (`95-rc18-correcoes-criticas.js`):
  - FIT: `mtImpNormaliza`/`mtImpRepara` devolvem `imp.parciais`/`imp.serie` ao formato de listas quando voltam da nuvem como `{a:[…]}` (o `limpaParaNuvem` do app.js faz isso porque o Firestore não aceita array dentro de array). Ganchos em `ensureStateShape`, `ensureStats`, `bootAfterAuth` e embrulho de `openAtividade`. Percurso na conta: `imp.rota` = polilinha codificada (`mtPolyEnc`/`mtPolyDec`, ≤180 pontos, texto); `atvSalvar` grava, `atvLocalLe` usa quando o IndexedDB não tem o percurso, `mtRotasParaConta` sobe os antigos uma vez.
  - **Regra nova:** dado novo com array dentro de array no `state` vira `{a:[…]}` na nuvem. Guarde como texto/objeto ou normalize na leitura.
  - Sessão ativa: `state.ui.sessaoAtiva = {k, dia}` (gancho `openSetLog`), `mtSessaoPadrao` embrulhada (marca → mais exercícios abertos → dia → não concluído).
  - Semana: `mtsDeSemanaPeriodo(ini)`, `mtsCompartilharSemana(ini)`; `shareWeekImage`/`shareWeekSummary` sempre na Central; "Sua semana passada" compartilha a semana passada.
  - Glifos: `TROPHY_GLYPH.digital` (11:11 em segmentos), `calseg`/`cal1`/`calfds`/`hundred` com `text-anchor`, `textLength` e cor no próprio SVG; `_mtsMedalhaImg` embrulhada com a regra `.tg-t`.
  - Assistente: `mtContextoHoje()` (musculação, corrida, extras, descanso de uma × descanso geral, grupos em recuperação); `fatigueInsight` embrulhada.
- Parte 96 (`96-rc18-compartilhamento.js`): `MTS.cargas` (`tudo|sem|divisao|nomes`, pref `mt_share_cargas`), `MTS.pace` (pref `mt_share_pace`), `mtsAplicaPrivacidade(d, o)` (cópia; o original nunca muda), estilos `mapa`/`natal`/`anonovo` (`mtsEstilosDisponiveis`; `_mtsPref` embrulhada para não apagar a preferência fora da temporada), `mtsDesenhar` embrulhada (camada transparente do desenho original por cima de `_mtsFundoMapa`/`_mtsFundoNatal`/`_mtsFundoAnoNovo`; com foto, `_mtsMolduraSazonal`). `_mtsPaleta` e `_mtsPadrao` embrulhadas. `mtsDeHistorico` ganha `_exs`, `_letra`, `_numsRun`.
- Parte 97 — ajuste dos carregamentos (RC 18): abertura com `MT_ABERTURA_ANIM` (2,5 s, sem corte), espera o carregamento real (`_mtAppPronto`: `__mtOk` e sem `restaurando`) até `MT_ABERTURA_MAX` (9 s); montagem do plano = "Metamorfose" (`#mt-monta-ov` por cima da tela base, que roda invisível com a classe `mf-base`): formas em `MT_FORMAS` (contornos 100×100 reamostrados em `MT_MF_N` pontos por `_mfAmostra`, alinhados por `_mfAlinha`, interpolados por `_mtMorfo`), forma de cada etapa pelo tipo real (`MT_MF_LIFT`/`MT_MF_RUN`, `_mtFormasDasEtapas`), títulos `MT_FASE_LIFT`/`MT_FASE_RUN`, resumo `_mtResumoPlano`, tempos `MT_MONTA_PASSO`/`MT_MONTA_FINAL`/`MT_MONTA_LIMITE`. O `done` só é chamado quando a tela base E a Metamorfose terminam (ou no limite). Forma nova: acrescente um contorno fechado em `MT_FORMAS`. A montanha (`MT_ETAPAS_CENA`) ficou só no `mtEtapasAbrir` (PDF).
- Parte 97 (`97-rc18-abertura-navegacao.js`): `mtAbertura` (montanha + bandeira M; `sessionStorage mt_abertura`), `CENA.bandeira` com `.c-bandm`; `runBuildingScreen` embrulhada (classe `mt-etapas`, cena com `--et-p`, limite de tempo), `mtEtapasAbrir(titulo, {total, primeiro, prazo})` → `{passo, fim, erro, fechar}`, `arqGerarPDF` embrulhada; `mtModalidadeDoDia`/`mtModalidadeAbertura` (gancho `bootAfterAuth` + aplicação tardia), `state.prefs.modAuto`, `state.prefs.modManual`/`modManualEm` (gancho `switchModule`), linha `#pf-modauto-row`; `mtAniversarioDesenha` nova; `INICIO_ORDEM_PADRAO` com a frase primeiro e CSS `order:10` (sem mexer em `INICIO_SLOTS`: quem já organizou o Início não muda).
- Parte 98 (`98-rc18-sono-assistente.js`): sono anterior (`sonoNoiteTxt`, `sonoOutraNoite`, `#sono-outra`; `sonoRegistrar` recusa data futura e > 180 dias); personalidades (`MA_PERSONAS`, `mtPersona`, `mtPersonaRedige` — único ponto de redação, aplicado em `maReply` e no balão; `MT_SEGURANCA` protege as frases de segurança; `state.prefs.maPersona`); `_mtMotorCalc` embrulhada com `sono_corrida`, `pernas_amanha`, `constancia`, `agua_baixa` e a trava da progressão; `mtPlanoSemana`, `mtVisaoGeralHTML` (`MA_ANSWERS.visao`), `MA_ANSWERS.persona`; `maOpeningSummary` embrulhada; avisos: `mtAvisoImportante`, `mtMotorHojeHome` só responde ao canal do assistente (`window.__mtCanalAssistente`, posto pelo `maNudge`); `QUOTES` trocada por `MT_FRASES` intercaladas; `contextualQuote` embrulhada.
- Parte 99 (`99-rc18-halteres-conquistas.js`): `mtCargaInfo(exId)` → `{modo: par|um|lado|barra|maquina|livre|corpo, cab, dica, fator}` (fator só informativo; o volume continua `mtVolumeEntradas`, sem dobrar), cabeçalho e dica no `renderSetLogModal`, "por halter" no card; conquistas secretas `MT_CQ_HABITO` em `mtConquistasHabito` (gancho `checkTrophies`; também ao salvar sono, água e refeição). Chaves locais novas em `MT_LOCAL_PESSOAL`/`_PREFIXOS`.
- Achado nos testes: o login pode terminar **antes** de o `app-plus.js` acabar de carregar; aí os ganchos de `bootAfterAuth` não rodam naquela abertura. O que precisa rodar na abertura deve também conferir `window.__mtOk` ao carregar (como a parte 97 faz).
- Testes: `testes/rc18-etapa1.py`, `testes/rc18-etapa2.py`, `testes/rc18-etapas345.py`. `testes/rc18-kit/` traz o Firebase simulado, a semente e o script do site de teste **recriados** (o ZIP incremental não trazia os originais).

### RC 17 — Alimentação Premium (avaliação, TACO, gerador semanal, casa)
- Parte 91 (`91-rc17-taco-dados.js`): **removida na RC 22** (alimentação saiu do app; `fonte/dados/` também).
- Parte 92 (`92-rc17-base-alimentos.js`): **removida na RC 22** (alimentação saiu do app; `fonte/dados/` também).
- Parte 93 (`93-rc17-avaliacao.js`): **removida na RC 22** (alimentação saiu do app; `fonte/dados/` também).
- Parte 94 (`94-rc17-gerador-cardapio.js`): **removida na RC 22** (alimentação saiu do app; `fonte/dados/` também).

### RC 10 — Atualização 2: editar cards na própria tela
- Parte 85 (`85-rc10-edicao-cards.js`): toque longo, modo de edição, ✕, arrastar, barra (`mtEdicaoEntra`, `mtEdicaoSai`, `mtEdicaoRemove`, `mtEdicaoDesfaz`, `mtEdicaoPadrao`). Adaptadores `ED_TELAS['scr-home'|'scr-perf']` usam só as funções das partes 16, 28 e 54 (nenhum dado novo).

### RC 9 — Atualização 1: sono
- Qualidade sugerida (regra única): parte 76 (`sonoQualSugerida`, `sonoQualSugeridaDe`; `sonoSalvar` tira `qs` quando a pessoa responde). Formulário: parte 81 (`_sonoSugDesenha`, `_sonoMarca5`, `sonoRegSalva`).
- Cochilos na recuperação: parte 76 (`sonoSinal`). Análise dos cochilos: parte 81 (`sonoCochAnalise`, `_sonoCochResumo`).
- Tempo acordado e qualidades estimadas na análise: parte 81 (`sonoAnalise`, `sonoAnaliseHTML`). Gráfico: parte 81 (override de `sonoGrafico`).
- `mtEsc` mínimo antes do app.js: index.html (script de diagnóstico de abertura).

### RC 8 — sono: tempo acordado e cochilos
- Duração com o tempo acordado (`acor`): parte 76 (`sonoMinDe`, `sonoAcordado`, `sonoSalvar`).
- Cochilos (`state.sono.c`): parte 76 (`sonoCochilos`, `sonoCochiloMin`, junção em `mtSonoMescla`); formulário, total, atalho, histórico e resumo: parte 81 (`_sonoCochLinha`, `_sonoCochLe`, `_sonoCochResumo`).

### RC 7 — onde ficou cada correção
- Lista do Personalizar início sem "Desafio temático": parte 16 (`INICIO_BLOCOS`).
- Faixa do desenho de fundo no Desempenho (primeiro bloco visível): parte 22 (`DECO_FAIXA['scr-perf']`, `decoPosiciona`).
- Apagar desafio / personalização, nomes das artes e prévia: parte 06 (`apagarEventoAdmin`, `EV_ARTE_NOME`, `_efArtePrev`).
- Início sem botões de recolher: parte 10 (`MT_SEM_RECOLHER`, `_colBotao`).

### RC 6 — onde ficou cada correção
- Tela da meta do mês / marco / desafio em "Novas" (medalha desenhada): parte 42 (`cqVerItem`).
- "Ainda falta …" no cartão do topo quando a outra modalidade tem treino hoje: parte 05 (`_pendenteHoje`).
- Ordem da dica corrida + musculação: index.html (`#card-combo{order:13}`).
- Cartão de aniversário (bolo, frases por ano): parte 84 (`84-rc6-aniversario.js`, `mtAniversarioDesenha`).
- Atalho do Sono (histórico sem a noite de hoje, 7 noites em barras): parte 81 (`_sonoTile`, `_sonoMini`). Histórico sem exigir a pergunta da manhã e junção do sono entre cópias: parte 76 (`openSono`, `mtSonoMescla`, `sono.apagadas`).

### RC 5 — onde ficou cada correção
- Horário (régua de minutos 0–59 e digitação sem ":"): parte 34 (`_nrLerHora`).
- Card de compartilhar que não passa do cabeçalho (escala do bloco e desenho de fundo só no espaço livre): parte 26 (`mtsDesenhar`).
- Tela de medalha do mês / marco / desafio concluído em "Novas": parte 42 (`cqVerItem`, `cqVoltarLista`).
- Cena do clima redesenhada quando o clima chega: parte 28 (`_climaVigia`, gancho de `loadWeather`).

### RC 4 — onde ficou cada regra (para não duplicar)
- **Sono:**
  - a conta em minutos fica só na parte 76 (`sonoMinutosDe`, `sonoMinDe`, `sonoFmtMin`);
  - o formulário e a gravação (`sonoRegistrar`, `sonoRegSalva`, `_sonoModo`, `sonoRapido`) ficam só na parte 81;
  - formato da noite: `{ min, h, dor, aco, q, d, q5, d5 }`. `min` é a verdade; `h` existe só por compatibilidade.
- **Tempo h:m:s:**
  - funções `mtTempoHmsHtml` / `mtTempoHmsLer` / `mtTempoHmsSync`, no app.js;
  - usadas no registro avulso (`act-*`) e na edição do histórico (`he-*`);
  - o campo oculto antigo (`act-min`, `he-dur`) continua recebendo "h:mm:ss", para as validações que já o liam.
- **Sessões de musculação:**
  - `sid` no histórico e em cada entrada de séries (`state.progress[ex][i].sid`);
  - entrada sem `sid` = treino em andamento hoje;
  - funções no app.js: `mtSidNovo`, `mtEntradaAbertaHoje`, `mtTemSeriesAbertasHoje`, `mtEntradasDaSessao`, `mtSessaoMigrar`;
  - `mtEntradasDoTreino` (parte 80) usa `mtEntradasDaSessao`.
- **Adesão ao plano:** `mtAdesao` (parte 05) conta os dias com plano ativo (`planStartTs`), sem férias, e devolve `inicio` e `diasComPlano`.
- **Conquistas ao registrar:** uma implementação só, `_cqCelTenta` → `mtAvisoConquista` (parte 48). A sobrescrita da parte 51 saiu.
- **Metas do mês:** `_fatorInicioMes` e `mkDesafio(base, nível, fator)`, no app.js. As metas ficam proporcionais no mês em que o plano começou.
- **Ícones das conquistas:**
  - `TROPHY_ICO`/`TROPHY_GLYPH` na parte 01, com os desenhos novos `batt`, `calcheck`, `shieldheart` e `calfds`;
  - os de "juntos" na parte 77 e os de calistenia na 65;
  - o rótulo longo é ajustado no `medalSvg` da parte 22.
- **Compartilhar** (parte 26):
  - logo do painel (`_mtsLogo` / `_mtsLogoSrc`), a mesma do mural;
  - `MTS.logo` ('app' | 'm');
  - `MTS.pos` ('baixo' | 'topo'), só com foto e sem medalha ou percurso;
  - `MTS.vol`: volume em kg, opcional.
- **Testes:** `testes/rc4.py` cobre as Etapas 1 e 2. Uso: `python3 testes/rc4.py URL [1,2]`.

Beta 56 também troca o azul fixo `#7dd3fc` por `var(--info-soft)` no núcleo (3 lugares) e torna `#sessions-chips` uma grade (parte 58).

Beta 55 também mexe em: parte 10 (`estadoTreino` só com musculação e regra de base `RET.BASE_MIN`; `estadoTreinoCorrida`; nada da musculação no módulo de corrida), 11 (título do aviso de retomada da corrida), 15 (PDF por modalidade com comparação de períodos e origem; sem "0 kg"), 26 (Central de compartilhamento com FC, subida e percurso `d.rota`), 33 (`__mtCarregandoConta`: nada leva ao cadastro enquanto a conta carrega), 42 (conquista nova sai só quando é tocada: `cqVerNova`, `cqTodasVistas`), 54 (sem `#perf-mod`), 57 (celebração depois de importar, plano só para datas recentes, log clicável, compartilhar, arquivo original, aviso de 90 dias) e o vigia de abertura no `index.html`.

### RC 36 — Etapa 2 (correções críticas)
- `9999999-rc3511-3513-voltar-desbloqueio-sino.js`: código das RC 35.11–35.13 que só existia no `app-plus.js` (voltar sem sair por acidente, recuperação ao desbloquear). Trazido para as fontes na RC 36.
- `9999999-rc36-a-nucleo.js` (**puro, Node**): `MT36.pausaInfo` (regra única de pausa: curta/intermediária/prolongada/sem-base, intervalo normal da pessoa, % e semanas), `MT36.cortePausa` (sem dívida de treino), `MT36.planoRetomada`, notificações (`fatosDe`, `mesclar`, `naoLidas`, `marcarLida`, `faltaResolvida`, `agrupar`). Teste: `testes/rc36-nucleo.test.js`.
- `9999999-rc36-b-notificacoes.js`: central (`mt36Central`, `mt36Abrir`, `mt36MarcarTodas`), registro `state.notif`, **dono único do selo** (`mt36Sino`). `mt353Avisos`/`mt359Central` apontam para cá.
- `9999999-rc36-c-assistente.js`: Meta Assistente em cartões (`openAssistant` → `mt36Assistente`, `mt36AssistCartoes`, `mt36AssistDecide`, `mt36AssistOcultar`), decisões em `state.assist.ocultos`, botão `#mt36-assist-bt` ao lado do sino.
- `9999999-rc36-d-retomada-navegacao.js`: `mt36Pausa(mk)`, `mt36CorteFaltas(mk)` (usado por `faltasDoModulo` da 35.7-A), `mt36PausaHome`, `mt36PlanoRetomada(mk)`.
- Navegação: `cfgIr(k, semHistorico, origem)` na parte 29.2-b; `origem='pf'` volta ao Perfil.
- Dupla: `mtDuplaOrganizar(op)` (`op.semSalvar` na prévia) e `mtDuplaDesfazer` com `MT356.organizarSeguro` (legado 01–94).
- `9999999-rc36-e-recuperacao-nucleo.js` (**puro, Node**): `MT36R.calcular` (carga por músculo, decaimento por tamanho, referência individual, nota geral com fatores, confiança, recomendação do dia), `historico`, `dicas`. Teste: `testes/rc36-recuperacao.test.js`.
- `9999999-rc36-f-recuperacao-telas.js`: `mt36Recuperacao()` (dados do app → núcleo), `mt36RecCartao` (dono único de `#home-pront`), `mt36CheckIn` (`state.recup.c`), `mt36RecDetalhe` (mapa via `mmCorpoSVG`), bloco `#mt36-rec-perf` em Progresso. A prontidão (`_mtProntidaoCalc`, parte 994) segue a recomendação da recuperação.
- `9999999-rc36-g-busca-exercicios.js` (**puro**): `MT36B.buscar/combina` (apelidos, inglês, sinônimos, plural, Levenshtein). Usado em `renderLibrary` (legado), calistenia e `mtFichaEscolher`. Teste: `testes/rc36-busca.test.js`.
- `9999999-rc36-h-aquecimento.js`: `MT36Q.series`, `mt36AquecTexto(exs)` (usado por `mmGuia`).
- `9999999-rc36-i-calendario.js`: `MT36C.mes` + `renderCalendar` completo (filtros `mt36CalFiltro`, dia `mt36CalDia`), número do dia em `#sessions-chips`.
- Minha ficha (parte 997): `mtBiGrupo` (bi-set/tri-set até 3), `mtFichaIntro`, `mtFichaComecar`.
- Vídeos (parte rc34-d): `mt34PontuarVideo` recusa título sem o nome do exercício.
- **Regra:** antes de criar camada nova que reescreve texto/selo/rótulo de outra, retire a escrita antiga da fonte. Um dono por elemento.

Parte nova: próximo número livre (ex.: `41-nome-da-funcao.js`).

## Planos (Beta 40)

- **Fonte do plano:** o documento de plano da pessoa (coleção `usuariosAutorizados`) → `planoDe(isAdmin, doc)` / `planoAtual()` (app.js). Sem documento = Gratuito.
- **Recurso Premium novo:** acrescente em `MT_RECURSOS` (parte 36) e confira com `if(!mtTem('chave')) return mtPremiumAviso('chave');` **dentro da função que faz o trabalho**, não só escondendo o botão.
- **Nunca bloquear:** execução de treinos, registro de séries e corridas, vídeos dos exercícios do próprio plano, histórico, evolução básica, desafios, conquistas e provas.
- **Mudar de plano não apaga dados:** o que é Premium fica no `state` e volta com o Premium.

## Primeiro acesso (Beta 38)

Fluxo: login → `bootAfterAuth` → `scr-quiz` (4 etapas) → `saveQuiz()` → `scr-pick` → `pickModule(m)` → `openSetupScreen(m)` (`scr-setup-lift`: 5 etapas; `scr-setup-run`: 5 etapas) → `finishSetup(m)` → Início.

- **Cadastro pronto** = `profile.quiz_done` **e** pelo menos um plano (`state.modules.lift || state.modules.run`). Antes disso, `goTab`, `showScreen` de uma aba, o assistente e os comandos dele levam de volta para o cadastro (parte 33). Não crie atalho que chame a tela por fora disso.
- **Campo novo no cadastro:** coloque `data-wz="N"` no `.field` (N = etapa). Sem o atributo, o campo aparece em todas as etapas. Para o nome na revisão, `data-rotulo="..."` (senão usa o texto do `<label>`).
- **Validação:** uma regra só por campo. Questionário: `quizErro(campo)` (app.js), usada por etapa e de novo em `saveQuiz`. Dias da semana: `setupErroDias(m)` (app.js), usada na etapa "Sua semana" e em `finishSetup`.
- **Ícones do cadastro:** `<span data-ico="nome"></span>` com o nome de `CAD_ICO` (parte 33). Nada de emoji nas telas do cadastro.
- **Tema:** `applyTheme(t, true)` aplica sem gravar (abrir o app não é escolher). `setTheme` grava no aparelho e em `state.prefs.tema`.
- **Começar do zero** (`doRestart`): apaga treinos, séries, recordes, conquistas, pesagens, arquivo anual e o questionário; mantém conta, acesso e as preferências (`prefs`, `inicioOcultos`, `inicioOrdem`, `inicioOrdemInd`, `inicioEnxuto`). Grava `zeradoEm`: em `mesclaEstado`, a cópia mais antiga que essa marca não devolve o que foi apagado.

## Como acrescentar comportamento a uma tela: ganchos

Para rodar algo depois (ou antes) de uma função de tela do `app.js`, use **`mtGancho`** — não crie mais uma camada `const _x = window.f; window.f = function(){...}`:

```js
mtGancho('renderProfile', { depois(){
  // roda depois que o Perfil é desenhado
}});
mtGancho('renderHome', { antes(){ /* roda antes */ }, depois(){ /* roda depois */ } });
```

- "depois" roda na ordem das partes (00, 01, 02...). "antes" roda na ordem inversa (igual às camadas antigas).
- Cada gancho roda isolado: se der erro, ele aparece no console e a tela continua funcionando.
- Funciona com funções assíncronas (ex.: `goAdmin`).

Funções que já usam ganchos: `renderHome`, `renderHomeMetrics`, `renderMonthlyCard`, `renderSessions`, `renderPerf`, `renderHistory`, `renderProfile`, `goAdmin`, `openStudent`, `closeModal`, `openTrophyDetail`, `openAparencia`, `openPersonalizarInicio`, `openAudioVideos`, `renderHistEvolution`, `renderChallenges`, `openMinhaConquistaShare`, `renderRecords`, `openExProgress`, `openExerciseSheet`, `aplicaInicio`, `openPersonalizarInicio`.

Embrulhar a função inteira (`window.f = function(){...}`) só quando for preciso **mudar os argumentos ou o resultado** dela.

## Regras que evitam quebrar o app

- **Nome de função é global para o app inteiro.** Duas `function x()` com o mesmo nome em partes diferentes: vale a ÚLTIMA (e para o arquivo todo). Foi assim que a rolagem da Beta 52 (`_mtRestaura`) apagou a restauração de backup até a Beta 64. Antes de criar uma função, procure o nome nas partes e no arquivo principal.

1. Nunca declarar de novo um `let`/`const` que já existe no `app.js` (dá erro e o app não abre). Funções podem ser estendidas com ganchos.
2. O estado do aluno é `state`. Depois de mudar algo, chamar `saveData()` (salva no aparelho e manda para a nuvem).
3. O documento do aluno na nuvem tem limite de 1 MB. Dado que cresce sem parar não vai no `state`: vai para o arquivo anual (parte 15).
4. Texto vindo do aluno ou do admin, quando entra em HTML, passa por `mtEsc()` ou `escHtml()`.
5. Depois de mexer: `python3 fonte/montar.py`, e testar no celular e no computador.

## Dados no Firestore

| Caminho | O que guarda | Quem lê/grava |
|---|---|---|
| `usuarios/{uid}` | Tudo do aluno (`estadoApp`): planos, últimos 90 dias de histórico, recordes, preferências. O `{uid}` é o de `contas/{email}.uid` (Beta 34), que pode ser de outro login da mesma pessoa | o próprio aluno (qualquer login com o mesmo e-mail verificado) e admins |
| `contas/{email}` | Beta 34: `{ uid, uids }` — qual documento de `usuarios` é o da pessoa | a própria pessoa (e-mail verificado) |
| `parceiros/{id}` | Beta 34: cadastro completo dos criadores dos vídeos (inclui contato privado) | só admins |
| `usuarios/{uid}/arquivo/{ano-semestre}` | Histórico com mais de 90 dias (cada registro como texto JSON) | o próprio aluno e admins |
| `usuariosAutorizados/{email}` | Beta 40: **plano** da pessoa (`plano`, `testeInicio`, `premiumAte`, `bloqueado`; os antigos `active`/`expiresAt` continuam valendo) | admins gravam; a pessoa lê o próprio e cria uma única vez o próprio Teste Premium |
| `admins/{email}` | Administradores secundários (remover = apagar o documento) | administrador principal |
| `adminLog/{id}` | Beta 40: ações do painel (quem, o quê, em quem, quando) | admins criam; só o principal lê; ninguém altera |
| `config/mural`, `config/contato`, `config/calistenia`, `config/specialAward` | Mural/logo, contato, ajustes da calistenia, Conquista Especial | todos leem; admins gravam |
| `desafiosTematicos/{id}` e `.../participantes/{uid}` | Desafios criados e quem participa | ver regras |
| `videosExercicios`, `exerciciosCustom`, `caliExercicios`, `caliModelos` | Vídeos e exercícios cadastrados pelos admins. `videosExercicios.creditos` = só o que o admin liberou do parceiro (ficha/Biblioteca) | todos leem; admins gravam |
| `familias/{código}` | Beta 49: grupo da casa — `membros`, `dono` (administrador), `nomes`, `perfis` (cada um só a própria chave: restrições, total de compras), `config` e `cardapio` (só o administrador). Sem peso, idade, altura ou e-mail | membros leem; ver regras |
| `perguntasNaoRespondidas`, `relatos`, `videosReportados` | Mensagens e relatos dos alunos | aluno cria; admins leem |
| `feedbackSaida/{auto}` | RC 27.1: pesquisa de saída, anônima (`motivo`, `comentario`, `mes`, `versao`) | aluno logado cria (regra em `firestore.rules.exclusao-rc27`, opcional); ninguém lê pelo app |

**Excluir conta (RC 27.1, parte 9997):** `doDeleteAccount` → pesquisa → confirmação (reautentica ANTES) → `_exRoda`/`_exApaga` (espera cada exclusão) → `_exConfere` (lê do servidor) → `_exLogin` (Auth por último) → `_exAparelho` → `mtExDespedida`. Marca local `mt_exclusao_pendente` = exclusão interrompida (o `loadData` não usa a cópia local e oferece concluir). `window.__mtExcluindo`/`__mtExRetomar`/`__mtContaApagada` bloqueiam `syncToCloud`. Não volte a disparar exclusões sem `await` nem a fazer `signOut` antes delas.

**Camada visual (RC 28, parte 9999 `9999-rc28-visual.js`):** última parte carregada; estilos padronizados (tokens `--r28-*`, botões, chips, texto mínimo, alvos de toque, cartões neutros, ajustes por tema) + pequenos ajustes de exibição por `mtGancho` (`renderPlan`/`renderProfile` limpam linhas sem valor; `renderSessionDetail` troca os 3 blocos por etiquetas `.r28-chip`; `renderHome`/`aplicaInicio` evitam peso duplicado; `appConfirm` troca o ⚠️ por ícone; `goTab` amplia links pequenos e mostra a dica do gráfico uma vez). No estilo emoji, um observador converte só os elementos de ESTRUTURA (`R28_ESTRUTURA`) para ícones de traço com `sobrioProcessa`; mensagens (`R28_MENSAGEM`) ficam com emoji. Zoom: meta viewport no `index.html` + bloqueio de pinça (exceto `.leaflet-container`). Componente novo deve usar `.btn`/`.nxchip`/`.r28-chip` e não `style="font-size:…"` abaixo de 11 px.

**RC 29 (partes 99991–99995):**
- `99991-rc29-treino.js`: contagem final do descanso (`rc29AgendaContagem`, embrulha `restAgendaSom`; os tiques entram em `restSomAgendado.nodes`, então `restCancelaSom` cancela tudo), vibração opcional 3-2-1 (`mt_contagem_vibrar`), preferências `mt_descanso_contagem` e `mt_cron_preparo` (aparelho), preparação dos exercícios por tempo (`MT_PREP`, `rc29PrepIniciar/Pausar/Retomar/Cancelar/Ja/Fim`; embrulha `mtCronIniciar`; o tempo oficial começa em `MT_PREP.fim`), sons do alvo (`rc29CronSons`), contagem órfã pausada (intervalo de 400 ms), `rtVibrar` sem abrir `openSomFim`, descanso no topo do registro (`#rt-dock.rc29-topo`), série atual `.rc29-prox`, cartão de descanso do Início (grade).
- `99992-rc29-inicio.js`: números dos dias na Semana (`rc29SemanaNumeros`, embrulha `mtSemanaCartao`), faixa no cabeçalho só na ordem padrão (`.rc29-faixa`, `order:11`), saudação sem "(toque em … no seletor abaixo)".
- `99993-rc29-mapa.js`: novo desenho das placas (muta `MM_FRENTE`/`MM_COSTAS`, mesmas chaves), `MM_INFLA`, proporção atlética (`rc29Prop`, embrulha `_mmWarp`), fibras e volume (embrulha `mmCorpoSVG`; ids únicos por chamada), cor por intensidade (`RC29_MM_INT`), modo `recup` (`rc29MmRecuperacao`, `rc29DiasSemTreinar`).
- `99994-rc29-conquistas.js`: 21 conquistas de volta (`RC29_VOLTAM`), trava até a reconstrução, `rc29ConqPrevia` (sem gravar), `rc29ConqReconstroi` (cópia em `state.rc29ConqBackup`, datas por `rc29ConqData`, marca `state.rc29Conq`, `state.trophyReconst`).
- `99995-rc29-temas.js`: `oceano→classico`, `aurora→ametista` em `MT_TEMA_SAIU`; `normalizaTema` entende os nomes antigos; Ametista grátis; `prefs.temaUnificado`.

**RC 30.4 (fotos, parte 99999-rc303-f reescrita):** `fotos/{fid}` {img, em, pid, autor} + `posts/{pid}.fotoId` + índice `fotosVencem/{fid}` {em ms} + `limites.fotoUlt`. `SOC_FOTO_HORAS = 48` (tudo), `SOC_FOTO_LADO = 800`, `SOC_FOTO_MAX = 80000` (regra 90000), `SOC_AV_LADO = 128`, `SOC_AV_MAX = 12000` (regra 16000). `socReduzFoto` → `{img,q,w,h,tipo}` (WebP/JPEG, busca binária da qualidade, `_sfDesenha` em etapas). `socImgValida` (só base64) antes de toda exibição; imagens entram por DOM. `socFotosColeta` (qualquer aparelho, 1×/6 h, até 20 vencidas), `socFotoApagar(fid)`, `socFotosLimpaCache`. Saíram: `posts/{id}/foto/f`, `temFoto`, `socFotosLimpezaPropria`, `_socFotoVencida`.

**RC 30.3 (parte 99999-rc303-f + 99999-rc292-c):** fotos sem Storage. `socReduzFoto(src, lado, maxChars, quadrada)` (canvas → JPEG), `SOC_FOTO_*` (640 px / 60 mil caracteres / 7 dias / 5 por dia; perfil 96 px / 14 mil), cache IndexedDB `mt-soc-fotos` (`p:{pid}` 8 dias, `a:{uid}` 1 dia), `socFotoHTML`/`socFotoDe` (carrega com IntersectionObserver, varredura por MutationObserver `_socFotosVarre`), `socUiFotoAmpliar`, `_socFotoVencida` (quem vê apaga a vencida), `socFotosLimpezaPropria` (autora, 1×/dia), foto do perfil `socAvatarFoto`/`socFotoPerfilLigar`/`socFotoPerfilSincroniza` (hash `h`), interruptor `socFotosLigadas` (`config/comunidade.fotos`). Em `socCompartilhar`: `op.foto` → `temFoto:true` + `posts/{id}/foto/f` + `limites.fotoDia/fotoN` no mesmo lote. `socAvatar` marca `data-av`. `socApagarTudo` não apaga mais `limites/{uid}`.

**RC 30.2:** Configurações em duas camadas (parte 99999-rc292-b): `CFG_SECOES` ganhou grupo (`g`) e cor (`cor`); `_cfgMenuHTML` (lista `#cfg-menu` com `.cfg-grupo`/`.cfg-item`), `_cfgSec` (categoria aberta), `cfgAplica`, `cfgIr(k, semHistorico)` (abre a categoria com registro `{mtPfVista:'cfg', cfgSec}` no histórico), `cfgMenu`, `cfgVoltar` (seta do topo), `popstate` próprio (voltar do Android: categoria → lista); `pfVista` sai com `history.go(-2)` quando há categoria aberta. A grade `.cfg-indice` saiu.

**RC 30.1:** `_pdfDataBR` (datas do PDF, parte 01-94; `_dataBR` ficou só para o fuso das animações sazonais); `evoTituloNivel` (títulos do XP, parte 99998; `evoNomeNivel(m, n)` é o nível do plano); intervalo do treino importado começa em `imp.inicio`; `socApagarTudo` retira curtidas em páginas.

**RC 30 (parte 99999-rc30-d + mudanças em 99998 e 99999-rc292-c):**
- `99998-rc291-evolucao.js`: agrupamento por dia + modalidade virou BLOCOS — cada registro vira um intervalo (`imp`: `[at, at+dur]`; manual: `[at−dur, at]`); intervalos a menos de `EVO_XP.separaMin` (90 min) se juntam; duração do bloco = união dos intervalos (`_uniao`), distância = maior entre os que se sobrepõem e soma dos que não (`_evoDistBloco`); segundo bloco do dia só vira outro treino se for completo (musculação 20+ min ou 8+ séries; cardio 15+ min), até 2 por modalidade; teto de 5 sessões por dia. Duplicata = mesmo conteúdo na mesma meia hora (antes: no mesmo dia).
- `99999-rc292-c-social.js` (dados): `SOC_RESERVADOS`/`socUsuarioValido`; vitrine `perfis/{uid}/vitrine/ids` (`_socVitrine`, até 30 ids; vazia se privado); busca só pelo @ exato (`socBuscar` → `nomesUsuario` → `perfis` get); `socVerPerfil` = leitores + vitrine (`_socPostsPorIds`); limites no servidor (`limites/{uid}` com `serverTimestamp` no mesmo lote da publicação/comentário); `socBloquear` em um lote; listas por conta (`MTC._listasUid`); `socFeed(cursor)` em páginas de 15 (`.cursor`); `socApagarTudo` apaga também comentários feitos nos outros (índice `perfis/{uid}/meusComentarios`), curtidas, vitrine e limites; `socLimpaSeguindo`; percurso: `socTrackDe`, `socRotaForma(track, corteM)` (só desenho 0–1000, ≤150 pontos, início e fim cortados), `_socRotaSVG`. Interface: `#soc-feed` + "Carregar mais" (`socUiMais`), opção de percurso `#soc-rota-op` (`socUiRotaOp`). Regras: `firestore.rules.social-rc30`; modelo para os testes: `testes/rc18-kit/regras-social.js`; teste no emulador: `testes/rc30-regras-social.emulador.test.js`.
- `99999-rc30-d-cartao-visual.js`: cartão de compartilhamento — `mtcCorte()`/`mtcCortaRota(track, m)` e chips "Esconder início e fim do percurso" (`#mtc-corte`, preferência `mt_share_corte`, padrão 200 m), embrulho de `mtsAplicaPrivacidade`; Configurações — ícones de linha (`MTC_LINHA_ICO`, `mtcIconesCfg`) e tipografia única das linhas (`#rc30-cfg-css`); cartão da modalidade (`.mod-current`) quebra a linha em tela estreita.

**RC 29.2 (partes 99999-rc292-a/b/c + ajustes em 99998):**
- `99998-rc291-evolucao.js`: `evoNivelDe` em fórmula fechada (sem teto); `EVO_NOMES` até "Eterno" (100); sessões agrupadas por dia + modalidade (`grupoDia`) com mínimo de 10 min ou 4 séries na musculação; marcos sem os que repetem troféus; `evoFotoPlano()` grava `state.evoPlano[inícioDaSemana] = treinos previstos` no gancho `saveData.antes`; Evolução aponta para Desafios › Conquistas (sem botões de troféus/medalhas).
- `99999-rc292-a-conquistas.js`: `cqXpDe(t)`; embrulha `cqTile` (chip de XP; bloqueadas clicáveis) e `openTrophyDetail` (tela própria para bloqueada; linha "XP recebido" na ganha).
- `99999-rc292-b-perfil.js`: vistas dentro de `#scr-profile` — `pfVista('pf'|'cfg'|'com')` (`#pf-vista`, `#cfg-vista`, `#com-vista`); `CFG_SECOES` e `CFG_MAPA` (linha antiga → categoria, por seletor; a ordem do mapa é a ordem na tela); `cfgOrganiza()` roda depois de cada `renderProfile` (idempotente; o que não estiver no mapa vai para as Configurações, nada some); `PF_FORA` = atalhos repetidos escondidos; Voltar do Android por `history.pushState({mtPfVista})`. Peso: `pfCorpoMove()` leva `#pf-body-card` para `#pf-corpo-sec` no Progresso (bloco `corpo` em `PERF_BLOCOS`); `mdCartaoHTML` sem a meta de peso; `saveWeight` volta para a aba de onde veio.
- `99999-rc292-c-social.js`: namespace `MTC` (estado) e funções `soc*` (dados: `socCriarPerfil`, `socSeguir`, `socAceitar`, `socRemoverSeguidor`, `socBloquear`, `socCompartilhar`, `socFeed`, `socCurtir`, `socComentar`, `socApagarPost`, `socApagarTudo`…; interface: `socAbrir`, `socRender`, `socUi*`). Coleções `perfis/{uid}` (+ `seguidores`, `seguindo`, `bloqueados`), `nomesUsuario/{@}`, `posts/{id}` (+ `comentarios`). Id do post = (9999999999999 − criadoEm) + uid: a ordem natural do Firestore já é "mais novo primeiro" (sem índice composto). Regras (desde a RC 30): `firestore.rules.social-rc30`; modelo para testes: `testes/rc18-kit/regras-social.js`.

**RC 29.1 (partes 99996–99998):**
- `99996-rc291-inteligencia.js`: embrulha `smartProgressionHint` (deload → `deload:true`; ≥2 de 3 últimas sessões do exercício com RPE ≥9 → `esforco:true`; usa `rc291EsforcoEx`), `mtProntidao` (2 últimas musculações em 10 dias com RPE ≥9 → manter; deload em dia de musculação → manter; nota de poucos registros), `estadoTreino` (pausa 7–13 d → 90%, 14–20 d → 80%; marca `rc291`), `textoRetomada`, `maTired` (dia de descanso só se nenhuma modalidade treina hoje), `MA_ANSWERS.aumentar_carga` → `rc291RespostaCarga` (mtProgResumo + mtProntidao + estadoTreino + cicloAtual), `mtVisaoGeralHTML`/`MA_ANSWERS.visao` (linhas de evolução), `rc291NumBR` nas respostas de corrida.
- `99997-rc291-metas.js`: `mtPesoTendencia` (Theil–Sen, 8 semanas, mediana por dia, MAD, confiança boa/media/baixa), `mtPesoPrevisao` (faixa de datas pelos quartis das inclinações), embrulha `mtMetaPesoStatus` (campos novos `tend`, `prev{conf,confTxt,dataMeio,dataCedo,dataTarde,difSem,dica,alerta}`; `status` reescrito) e `mtMetaPesoHTML`; embrulha `mdPrevisao` (`cedo`/`tarde` pela inclinação ± erro padrão) e `mdPrevisaoTxt`; `MA_ANSWERS.meta` inclui `rc291MetasTexto`; `maInterpret` reconhece "quando vou chegar", "meta de peso"…
- `99998-rc291-evolucao.js`: `mtEvolucao()` é FUNÇÃO PURA sobre o estado (memória por assinatura do conteúdo em `_evoChave`); nada de XP é gravado. Regras em `EVO_XP`, `EVO_ATR`, `EVO_CARDIO`; curva `evoXpAte(n) = 200(n−1) + 25(n−1)(n−2)`; títulos `EVO_NOMES`; nível de atributo `1 + ⌊√(pts/div)⌋`. Interface: `evoCartaoPerfil` (gancho `renderProfile`, depois de `.profile-head`), `openEvolucao`, `openEvoComo`. Aviso de +XP: `evoConfereGanho` (gancho `saveData`, 900 ms), comparação guardada no localStorage do aparelho (`mt_evo_visto_` + id do usuário) — nunca no Firebase. Para mudar a economia, mude só as constantes: o XP de todos é recalculado.

**Fonte remontada (RC 29):** o ZIP da RC 28.1 não trazia as partes 01–94 nem o `montar.py`. As partes 01–94 estão, sem nenhuma mudança, em `fonte/app-plus/01-94-legado-extraido-rc28.1.js` (copiadas do `app-plus.js` da RC 28.1). Antes de qualquer mudança, `python3 fonte/montar.py --conferir <app-plus.js da RC 28.1>` provou que essas partes reproduzem aquele arquivo byte a byte (sha256 `7cba864a…c335`, registrado em `RESULTADOS-TESTES-RC29.txt`; depois a parte 00 mudou só nas 2 linhas de versão). Se você tiver as partes 01–94 originais separadas, pode trocar o arquivo único por elas: a montagem dá o mesmo resultado.

O dono do app (administrador principal) é reconhecido pelo e-mail definido em `ADMIN_EMAIL` (app.js) e nas regras.

## Compartilhamento (Beta 26)

Para um card novo: escreva uma função que devolve os dados e chame `mtsAbrir(dados, funcaoDoModeloClassico)`.

```js
mtsAbrir({ tipo:'corrida', titulo:'Rodagem', data:Date.now(),
  hero:{ v:'7,3', u:'km' }, nums:[{ l:'Tempo', v:'42', u:'min' }], extra:['Prova'], texto:'Texto do compartilhar' });
```

`tipo` define a cor e o desenho de fundo. Também aceita `desc`, `medalha:{svg,cor}`, `nivel`, `periodo`, `serie` (números para a curva) e `kick` (o texto pequeno acima do título). Nunca coloque e-mail, peso ou medidas.

Sugestão de carga: use sempre `proxCarga(kg)` (app.js) para o próximo degrau, assim todas as telas mostram o mesmo número.

Modo computador: para mudar onde um bloco aparece no computador, edite `DK_LAYOUT` na parte 29 (topo, lado ou fim; o resto vai para a coluna principal).

Acesso offline: `acessoCacheValido` e `acessoConfereDepois` (app.js). O app entra com o acesso guardado (até `ACESSO_OFFLINE_DIAS` = 30 dias) e confere na nuvem em segundo plano.

Nenhum elemento pode passar da borda da tela no celular (deixa a página mais larga e o celular abre com zoom). Para conferir: `document.documentElement.scrollWidth` tem que ser igual à largura da tela.

## Sistemas centrais (Beta 33) — use estes, não crie outro

**RC 3 — use estes também:**
- **Recorde pessoal:** `mtPrRecalcularEx(exId)` / `mtPrAvaliaSessao` / `mtPrsReais()` / `mtPrTotal()` (app.js). O 1º registro é referência (`ref:true`), não recorde. Não escreva em `state.prs` direto.
- **Volume de carga:** `mtVolumeEntradas` / `mtVolumeTreino` (parte 80). Não some carga × repetições por conta própria.
- **Duração:** `fmtDur(min, semSegundos)` (app.js) — "52 min", "3 h 03 min". Não monte "3h03" nem "183 min" à mão.
- **Pulo de treino:** `skipEDoTreino(s, w)` (app.js). `s.dayIdx` = dia real do descanso; `s.planDay` = dia do plano.
- **Equipamento:** `mtSetupTemEquip(e)` / `mtEquipQtd(e)` / `_eqTenho(estação)` (parte 65). "Tenho / não tenho" é uma resposta só (lista do plano); a dupla só acrescenta a quantidade.
- **Exercício trocado "só neste treino":** `_exPlano(e)` devolve o planejado (dupla e pendências olham o plano, não a troca do dia).
- **Conversa do assistente:** `maThreadChave()` (por conta). **Preferência local pessoal nova:** acrescente a chave em `MT_LOCAL_PESSOAL` (parte 79), senão ela vaza para outro login no mesmo aparelho.

| Sistema | Onde | Como usar |
|---|---|---|
| Tipo de registro | app.js | `exTipoRegistro(id)`: carga · corpo · tempo · cardio · mobilidade (decide as colunas do registro de séries). Descanso do exercício: `descansoDoExercicio(id)`; regra em `liftDescanso(tier, objetivo, 50+, reps)`. |
| Descanso | app.js, "TIMER DE DESCANSO" | `startRestTimer(seg, nome)`, `stopRestTimer()`, `restAjusta(±s)`, `restPausa()`. Conta pelo horário (`restFimEm`), não por `left--`. `restTimerInt` ≠ null = descanso rodando. RC 0: o desenho é da parte 68 (anel, pílula, dentro do registro); não crie outro intervalo. |
| Tela ligada | app.js, "TELA LIGADA" | `telaLigadaPedir('motivo')` / `telaLigadaSoltar('motivo')`. Uma trava só para o app; volta sozinha ao reabrir. `requestWakeLock()`/`releaseWakeLock()` = motivo `'especial'`. |
| Treino ativo | app.js | `treinoAtivoIniciar()`, `treinoAtivoEncerrar()`. Mantém a tela ligada na aba Treinos; termina ao salvar, sair, virar o dia ou 20 min parado. |
| Som do fim | app.js | `tocaSomFim(id, atrasoSeg)`. Respeita `restMuted` (salvo em `mt_descanso_mudo`) e `restVibrarLigado()` (`mt_descanso_vibrar`). |
| Semana | app.js | `semanaLocalId()` (segunda a domingo, horário do aparelho). Não use `Math.floor(Date.now()/7 dias)`. |
| Fichas | app.js | `buildLiftExercises(parts, setup, {indice, jaNaSemana, usadosSemana})`. Papéis em `LIFT_PAPEIS`/`liftSequencia`, descanso em `liftDescanso`, quantidade em `liftQuantos`, teto em `LIFT_TETO_SERIES`. |
| Documento de dados | app.js | **Sempre `uidDados()`**, nunca `fbUser.uid`, para ler/gravar `usuarios/{...}` e o arquivo anual. `resolveContaUnica()` liga o e-mail verificado a um documento só (`contas/{email}`). |
| Nuvem em tempo real | app.js | `ouveNuvem()` (começa no login). Nuvem mais nova → passa a valer aqui e o que só existe neste aparelho é juntado; mais antiga → junta o que falta. `salvarLocal()` grava só no aparelho (trocar de aba). |
| Vídeos | parte 07 / 02 | `mtMontarPlayer` (modo limpo, `_mtPlayerVars`), controles `mtTocarPausar/mtBuscar/mtVolume/mtVelocidade`. Créditos: `creditosHtml(id, 'ficha'|'biblioteca')` lê `videoCreditos` (campo `creditos` do vídeo). |
| Duas cópias do aluno | app.js | `mesclaEstado(base, outra, {desde})` junta histórico/séries/peso/conquistas. Ao excluir um registro do histórico, chame `marcaExcluido(modulo, registro)`. |
| Plano entre aparelhos (Beta 35) | app.js | `saveData()` marca `modules.lift/run.planAt` quando `setup` ou `plan` mudam (compara com `planoAssinatura`). Na junção, o plano com `planAt` maior vence. Depois de trocar `state` inteiro, chame `planoMarcaBase()`. |
| Divisão de 3 dias (Beta 35) | app.js, `generatePlan` | 3 dias com folga entre eles → Superior · Inferior + Core · Corpo inteiro (grupos grandes 2×/semana). Dias seguidos ou `setup.split3 = 'classico'` → divisão antiga. Teto de 90 min por treino em `buildLiftExercises`. |
| Fundos decorativos (Beta 36) | parte 22 / 28 | `updateDeco(tab)` desenha; `decoPosiciona(tab)` mede a faixa do topo (`DECO_FAIXA`: até o primeiro bloco de conteúdo) e grava `--deco-top`, `--deco-h`, `--deco-dir`. Todas as abas principais têm desenho. Início: `cenaInicio()` (camadas, classes `.c-*`), foto do perfil na linha do METATREINO (`inicioAvatarNoTopo`). Cores pelas classes `.d-*`/`.c-*` no CSS, nunca no SVG. |
| Registro de séries (Beta 36) | app.js | `concluirSerie(i)` (✓), `addSet()` (adicionar), `updateSet()` (editar, não toca no descanso). `curLog.feitas[]` só na tela (nada novo é gravado). `seriesPlanejadas(exId)`, `descansoAutomatico()` (`mt_descanso_auto`). |
| Compartilhar (Beta 36) | parte 26 | Sempre `mtsAbrir(d)`. A altura do bloco do card é medida com `_mtsMedidor` (contexto que não desenha); o nome entra no bloco. |
| Confirmação | app.js | `appConfirm(msg, onOk, {title, emo, okLabel, onCancel})`. Use antes de qualquer ação que apaga algo. |
| HTML com dado do aluno | app.js / parte 00 | `escHtml()` / `mtEsc()` para texto; `jsAttr()` dentro de `onclick="f('...')"`. |

## Testes

Na pasta do projeto (precisa de Node; os de navegador precisam de Python + Playwright):

```
node testes/regras.js                 # regras de negócio (descanso, ritmo, VDOT, datas, limpeza para a nuvem, escapes)
node testes/auditoria-musculacao.js   # todas as fichas possíveis (768) + 98 combinações de dias
node testes/simulacao-corrida.js      # 60 alunos simulados por 20 semanas de corrida
node testes/sincronizacao.js          # junção de duas cópias (outro aparelho/offline)
node testes/migracao-fichas.js PASTA_DA_BETA_32   # correção única dos planos antigos
python3 testes/navegador.py URL       # abas, janelas e 8 temas: erros, largura, contraste
python3 testes/cronometro.py URL      # descanso, tela ligada, som e vibração
python3 testes/atualizacao.py PASTA_ANTIGA PASTA_NOVA   # atualização automática + modo avião
python3 testes/dois-aparelhos.py PASTA_DO_PROJETO   # celular (Google) × computador (e-mail/senha), nuvem compartilhada simulada com as regras
python3 testes/videos-creditos.py PASTA_DO_PROJETO  # player limpo, parceiros, créditos e permissões
node testes/semana-menos-tempo.js     # corrida: semana com menos tempo
python3 testes/registro-series.py URL # registro de séries (carga/corpo/tempo), 1ª série e descanso, ficha, seleção de texto
node testes/beta35.js                 # plano entre aparelhos, corrida adaptada por dor, divisão de 3 dias, confirmação
python3 testes/acessibilidade.py URL  # nomes de botões, teclado, aviso acima das janelas, confirmação
python3 testes/acabamento.py URL      # 8 temas × 360/390/430 px: fundos, cena do Início, paletas, botão do assistente, seleção, rolagem
python3 testes/serie-descanso.py URL  # concluir série, descanso automático/manual, última série
python3 testes/compartilhar.py URL    # central de compartilhamento em sequência, estado limpo, nome na faixa
python3 testes/beta40.py URL [PASTA]  # planos, teste de 30 dias, temas, assistente, PDFs, cadastro, limitações, terreno, RPE, painel
```
Os testes de navegador usam `testes/mock-firebase.js` (Firebase simulado, sem conta real) e `testes/semente.js` (aluno de exemplo). Para servir o site de teste: copie o projeto, troque os `<script>` do Firebase do `index.html` por `mock-firebase.js` e rode `python3 -m http.server`.

Escala de esforço: `rpeHtml(nota, 'musc')` usa as frases de musculação (`RPE_DESC_MUSC`); sem o segundo argumento, as de corrida, caminhada e bike (`RPE_DESC`).


## APK Android (RC 1)
- `android-twa/`: projeto Gradle de um Trusted Web Activity (androidbrowserhelper 2.5.0, pacote `app.metatreino`, abre `https://metatreino.app/`). Ícones gerados do `icon-512.png`.
- `.github/workflows/apk.yml`: monta e assina com os secrets `KEYSTORE_BASE64`/`KEYSTORE_PASSWORD`; versionCode = número da execução; versionName = `APP_VERSION`; publica `MetaTreino.apk` em Releases.
- `.well-known/assetlinks.json`: impressão SHA-256 da chave (precisa ficar publicada em metatreino.app). `.nojekyll` para o Pages publicar a pasta com ponto.
- Trocar a chave = trocar a impressão no assetlinks.json. Não dá para atualizar por cima um APK assinado com outra chave.


## RC 36.6

- `fonte/app-plus/9999999-rc36-0-formato.js` — `MTFmt`: formatação única de tempo, sono, km, kg, % e milhar (Node: `testes/rc366.test.js`).
- `fonte/app-plus/9999999-rc36-b-notificacoes.js` — central única (`mt36Central(aba, foco)`), sino com a soma das duas áreas (`mt36Contagem`), conquista aberta pela notificação.
- `fonte/app-plus/9999999-rc36-c-assistente.js` — área "Para você" (`mt36ParaVoceHtml`), foco do dia, regras de Agora não/Recusar (`REGRA`), Aplicar/Desfazer da semana de retomada (`mt36AssistRetomada`).
- `fonte/app-plus/9999999-rc36-f-recuperacao-telas.js` — check-in com minutos, despertares, tempo acordado e dias anteriores (`mt36CheckIn(dia)`).
- `fonte/app-plus/9999999-rc366-a-cabecalho.js` — cabeçalho do Início e clima junto da saudação.
- `fonte/app-plus/9999999-rc366-b-perfil-dados-telas.js` — comunidade no Perfil, linhas de Seus dados, modos Padrão/Tudo/Personalizado (Início e Progresso), tom de pele.


## RC 36.7 (Etapa C)

- `fonte/app-plus/9999999-rc367-a-ia-cliente.js` — `MTIA` (rotas atendidas no aparelho, estado sem segredo), `mtIaContexto(cartao)` (o resumo enviado, com a ficha atual), consentimento.
- `fonte/app-plus/9999999-rc369-a-ia-local.js` — RC 36.9: `MTIALocal` — cofre da chave no aparelho (IndexedDB + CryptoKey não exportável), adaptadores Gemini/Claude/OpenAI/DeepSeek com chamada direta, limites, instruções e propostas. `servidor-ia/` está arquivado.
- `fonte/app-plus/9999999-rc369-b-ia-propostas.js` — RC 36.9 (Etapa D): `mt369Analisar`, `mt369Aplicar`, `mt369Desfazer` (`state.iaAplicadas`).
- `fonte/app-plus/9999999-rc367-b-ia-tela.js` — Configurações › Inteligência Artificial (`cfgIr('ia')`), folhas de provedor, tutorial, modelos e prévia.
- `fonte/app-plus/9999999-rc367-c-ia-conversa.js` — aba Conversar (`mt367Conversa`), histórico local (`mt_ia_conversas:<uid>`), `mt367PerguntarCartao`.
- `servidor-ia/` — servidor da IA (Etapa B). `test/servidor-local.mjs` roda o Worker real em Node para os testes de tela; `testes/ia/ia_e2e.py` são os testes da tela.

## RC 36.11
- `fonte/app-plus/9999999-rc3611-a-inteligencia.js` — `MTIntel.analisar(d, agora)` (núcleo puro) e `mtIntel()` (lê o app, cache 5 min): musculação, corrida, caminhada, ciclismo, sono, recuperação, metas, histórico da IA, semana.
- `fonte/app-plus/9999999-rc3611-b-resumo-semanal.js` — `mt3611ResumoSemana` (substitui `mt353ResumoSemana`), `mt3611PerguntarIA`, perguntar sobre atividade, atalho em Para você.
- `fonte/app-plus/9999999-rc3611-c-offline.js` — aviso de alterações aguardando sincronização.
- `fonte/app-plus/9999999-rc3612-a-memoria-dupla.js` — RC 36.12: memória do Meta Assistente (`state.iaMemoria`, tela `mt3612MemoriaAbrir`) e treino em dupla com IA (`tr.ia`/`tr.sug`/`tr.resp` na publicação da dupla, `mt3612DuplaEnviar`, `mt3612SugAbrir`, `mt3612SugResponder`, `mt3612SugDesfazer`, seções `mt3612SecoesIA`).
- `fonte/app-plus/9999999-rc3612-b-evolucao-periodos.js` — RC 36.12: bloco 30/60/90 dias em Sua evolução (`mt3612Periodo`, `mt3612PerguntarPeriodo`); dados de `MTIntel.periodos`.
- RC 36.12 em arquivos existentes: `rc369-a` (falha passageira: nova tentativa e outro modelo só naquela resposta; tipos pedir_permissao, lembrar, plano_semanal, plano_dupla), `rc369-b` (análise/aplicação do plano semanal e da dupla, alvo `semana`), `rc367-c` (aviso local de permissão, Recusar, Lembrar 10), `rc367-a` (perfil.disponibilidade, modalidades praticadas, memória, dupla, 30/60/90 no contexto), `rc3611-a` (`periodos`).
- `MT36R`: `cobertura`, `regularidade`, `sonoDeHorarios`; `R.cobertura`, `R.sono`.
- `9999999-rc369-b-ia-propostas.js`: `ajustar_descanso`, `ajustar_corrida`, `meta_semanal`; `state.iaHistorico`, `state.metasCardio`.
- RC 36.13: orçamento interno (`porMes`, `alertas`, `limite_mes`, `alertaMes`) e saldo oficial do DeepSeek (`GET /ia/saldo`) em `rc369-a`; tela com `PAINEL` por provedor, `mt367IaPainel`, `mt367IaSaldo`, `mt367IaAlerta` em `rc367-b`; aviso na bolha em `rc367-c`.
- `fonte/app-plus/9999999-rc3614-a-planejador.js` — RC 36.14: `MTPlan` (equipamento informado, validações, geradores sem gravar, proposta local) e telas de caminhada/ciclismo (`mt3614CardioAbrir`, `mt3614CardioEditar`). Dados em `state.planosCardio` e `state.equipCardio`. Prévia/aplicar/desfazer em `rc369-b` (`montarSemana`, `poeModulo`); Semana em `9992-rc25-visual.js`.


## RC 36.15
- `99999999-rc3615-a-temas.js`: três temas (`zepp`=Noite, `ardosia`=Cume, `areia`=Dia), migração (`MT_TEMA_SAIU`, `mtTemaMigra`), planos sem tema, marca (`.brand-logo::before`), barra e prévias. Cores nos blocos `[data-theme]` do `index.html`.
- `99999999-rc3615-b-cenario.js`: `#mt-cena`. `decide(o)` é a única regra do que aparece (testada em `testes/rc3615-cenario.test.js`); `updateDeco` agora é dele. `window.mt3615Cena` = {atualiza, estado, quadros}. `#app-deco`, `#natal-orn` e `#anonovo-orn` ficam desligados.
- `99999999-rc3616-c-janelas.js`: janela única (`#modal-inner.jan`, `.jan-topo`, `.jan-pe`), teclado (`html.jan-teclado`), `window.mtPerguntar({titulo,texto,sim,nao,perigo,valor})` no lugar de `confirm`/`prompt`, avisos no topo e grade do computador. A bandeira é `bandeira(t)` no arquivo do cenário.
- `99999999-rc3617-a-exercicios-mapa.js`: `MT_EXI` (nome → imagens e observação). GERADO por `fonte/arte/exercicios.py` a partir de `fonte/arte/exercicios-mapa.py`.
- `99999999-rc3617-b-medalhas-exercicios.js`: `medalSvg`/`trophyIco` com `medalhas/*.webp` (geradas por `fonte/arte/medalhas.py`), painel `.exi`, miniaturas `.exi-mini`, `mt3617.guardar()` (cache `mtimg-1`, fora do cache da versão).
- `99999999-rc3618-d-inicio-mes-anel.js`: `mt3618Anel(emo)` (anel do pedido, usado por `saFrame`; quadros em `medalhas/pedido-giro.webp`, gerados por `fonte/arte/anel.c`), `mes()`/`medalhas()` (páginas de metas), `inicio()` (próxima conquista), toque duplo em `.soc-post`, estilos dos gráficos.
- `99999999-rc3619-e-assistente-partilha.js`: `mt3619Ico(c)` (ícones dos cartões do assistente), `mt3619Fundo`/`mt3619Marca` (cenário e marca do cartão, usados por `mtsDesenhar`), estilos da Central, da conversa e das Configurações. Nomes do app na comunidade: `SOC_DO_APP` em `99999-rc292-c-social.js`.
- `fonte/escala.py`: escala única de letras e cantos (idempotente; não toca em SVG, gráficos e canvas).
- `cena/` (paisagens próprias), `letras/` (Archivo, OFL).
