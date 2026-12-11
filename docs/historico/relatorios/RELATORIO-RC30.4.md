# MetaTreino 2027 RC 30.4 — fotos da Comunidade: auditoria, otimização e versão definitiva

Base: RC 30.3. Só a Comunidade mudou. Treino, progressão, alimentação, cupons, pagamentos e contas: sem mudança. Os ZIPs anteriores (RC 29 a RC 30.3) estão intactos para voltar atrás.

**Validação.** Tudo rodou num navegador simulado (Chrome sem tela), com o Firebase simulado e o modelo das regras em JavaScript.
- **O emulador oficial do Firestore NÃO rodou:** o download dele é bloqueado no ambiente de preparação. Por isso **as regras não estão aprovadas**.
- O teste do emulador ganhou o caso completo das fotos (`testes/rc30-regras-social.emulador.test.js`) e precisa ser executado num computador.
- Nada foi testado em Android nem no Firebase real.

## 1. Configuração final

| Item | RC 30.3 | **RC 30.4** | Por quê |
|---|---|---|---|
| Tamanho | 640 px | **800 px** no lado maior | O feed ocupa ~330 px de largura em tela de 2,5–3× de densidade (~900 px reais); 800 px fica nítido no feed e na ampliação |
| Formato | JPEG | **WebP**, com JPEG de reserva | Para o mesmo tamanho de arquivo, o WebP guarda mais detalhe. Chrome/Android geram WebP; onde não gera (iPhone), vai JPEG |
| Qualidade | 3 tentativas fixas (62/52/42%) | **Busca binária** entre 42% e 86%: a maior que cabe | Foto simples sai com qualidade alta; foto muito detalhada desce só o necessário |
| Limite | 60 mil caracteres (~45 KB) | **80 mil** no app (~60 KB); 90 mil na regra | Mais qualidade sem dobrar o custo |
| Redução | direta | **por etapas** (metade por vez) | Menos serrilhado e mais nitidez |
| Foto do perfil | 96 px | **128 px**, até 12 mil caracteres (regra: 16 mil) | Avatar de 38–40 px em tela 3× |
| **Prazo** | 7 dias | **48 horas** em tudo | Ver seção 2 |

Medido nos testes:
- foto comum de 3000×4000 → 600×800, WebP, qualidade 86%, 31 mil caracteres (~23 KB);
- pior caso, foto de 12 MP só de ruído (9,9 MB) → 800×600, WebP, qualidade 60%, 78 mil caracteres (~57 KB);
- linhas finas de 1 px continuam nítidas no feed e na ampliação.

## 2. Prazo: 7 dias × 48 h × 24 h
| | 24 h | **48 h** | 7 dias |
|---|---|---|---|
| Experiência | quem abre o app dia sim, dia não, perde | quem treina e abre o app a cada 1–2 dias vê | melhor |
| Armazenamento (100 pessoas, 1 foto/dia, ~45 KB) | ~4,5 MB | **~9 MB** | ~32 MB |
| Armazenamento (1.000 pessoas) | ~45 MB | **~90 MB** | ~315 MB (+ os documentos de treino de cada um no mesmo 1 GB) |
| Tráfego de saída | o mesmo nos três: cada foto é baixada uma vez por aparelho, e quase todo mundo vê no 1º dia | | |
| Operações | 1 gravação + 1 exclusão por foto nos três | | |
| Limpeza | igual nos três (seção 3) | | |

**Escolha: 48 horas.** Com um público maior, 7 dias ocuparia uma fatia grande do 1 GB grátis, que é dividido com os dados de treino. 24 horas faria muita gente perder as fotos. O prazo está numa constante só (`SOC_FOTO_HORAS`) usada no feed, na ampliação ("A foto some em X horas"), no cache e na limpeza. Nas regras, o mesmo valor está escrito em `duration.value(48, 'h')` e em `172800000` ms.

## 3. Limpeza confiável (sem TTL, que é pago)
- **RC 30.3:** quem apagava era a autora (ao voltar ao app) ou quem visse a publicação no feed. **Problema:** a foto de quem não voltava e que ninguém mais via ficava para sempre.
- **RC 30.4:** cada foto ganha um **índice** `fotosVencem/{id}`, que guarda só o horário, sem autora e sem publicação.
  - **Qualquer aparelho** com a Comunidade aberta, no máximo 1× a cada 6 h, lista até 20 fotos vencidas e apaga a foto e o índice.
  - Custo por rodada: uma consulta pequena e até 40 exclusões.
  - Testado: a autora nunca volta, e outra conta apaga a foto sozinha ao abrir a Comunidade (teste E3).
- Depois de 48 h, **o servidor já não deixa ler** a foto, mesmo que a limpeza ainda não tenha passado. O aparelho também apaga do cache e não mostra a vencida (testes E1 e E2).

## 4. Segurança — achados e correções
| # | Gravidade | Achado | Correção |
|---|---|---|---|
| 1 | **Alto** | **Injeção de código (XSS):** a RC 30.3 colocava a imagem vinda do servidor dentro do HTML sem conferir o conteúdo. A regra só exigia "começar com `data:image/...;base64,`", então alguém gravando direto no Firestore poderia esconder código na "imagem" e ele rodaria no celular de quem visse. O mesmo valia para a foto do perfil (no estilo CSS) | Regra: a imagem só pode ter caracteres base64 (`mtsImgOk`). App: toda imagem, do servidor **ou do cache**, passa por `socImgValida` e entra na tela por DOM (`img.src`), nunca como texto HTML. Testado com uma "imagem" maliciosa gravada à força: não aparece e nada roda (L5) |
| 2 | Médio | Fotos de quem não volta ao app nunca eram apagadas | Índice + limpeza por qualquer conta (seção 3) |
| 3 | Médio | O interruptor `config/comunidade.fotos` só valia no app; um app modificado continuaria enviando e baixando | Também nas regras: com `fotos:false`, o servidor recusa envio e leitura (I1) |
| 4 | Baixo | Na RC 30.3 a foto ficava em `posts/{id}/foto/f`, e qualquer leitora conseguia ver se havia foto e quando | A foto vai para `fotos/{id}` aleatório, ligado à publicação por `fotoId`; o índice não diz de quem é |
| 5 | — | Limite de 5 por dia | Mantido, agora amarrado por `limites.fotoUlt` (o id da última foto). Cada foto nova exige que o contador do dia suba 1 no mesmo lote, e o documento de limites não pode ser apagado. Testado: 6ª foto, contador pulando, contador de outra foto, foto avulsa e apagar os limites (L1 e L3) |

Conferido e sem problema:
- bloqueio (foto e foto do perfil) (B1, F4);
- tamanho acima do limite, arquivo que não é imagem e conteúdo que não é WebP/JPEG (L2, L3);
- exclusão da publicação e saída da comunidade levam foto, índice e foto do perfil (I2, I3);
- cache sem foto vencida (E2).

## 5. Arquivos alterados (em relação à RC 30.3)
| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/99999-rc303-f-fotos.js` | reescrito: compressão, 48 h, validação, DOM, cache, limpeza pelo índice, foto do perfil 128 px |
| `fonte/app-plus/99999-rc292-c-social.js` | publicar com `fotos/{fid}` + `fotoId` + índice + `fotoUlt`; mostrar por `fotoId`; apagar publicação leva foto e índice; texto "48 horas" |
| `firestore.rules.social-rc30` | `mtsImgOk`, `mtsFotosLigadas`, `fotoUlt` nos limites, `fotoId` na publicação, coleções `fotos` e `fotosVencem`; saiu `posts/{id}/foto` |
| `firestore-regras-completas-rc30.4.rules` | novo arquivo inteiro para colar; substitui o da 30.3, que saiu do pacote. Beta 49 sem alteração (só o título) |
| `testes/rc18-kit/regras-social.js` | modelo das regras com as mesmas mudanças |
| `testes/rc30-regras-social.emulador.test.js` | caso de fotos reescrito para a 30.4 (não executado) |
| `testes/rc304-fotos.py` | bateria nova (substitui `rc303-fotos.py`, que saiu) |
| `app.js`, `index.html`, `service-worker.js`, `app-plus.js` | versão `2027-rc.30.4` (`app-plus.js` remontado das partes) |
| `COMUNIDADE-ATIVACAO.md`, `NOTAS-DA-VERSAO.md`, `MAPA-DO-CODIGO.md`, `ROTEIRO-DE-TESTES.md`, este relatório, `RESULTADOS-TESTES-RC30.4.txt` | documentação |

## 6. Riscos restantes e o que não pôde ser testado
1. **Regras sem validação real.** É preciso rodar o emulador (`COMUNIDADE-ATIVACAO.md`, passo 1). Dois pontos que só o Firestore real confirma:
   - publicar com foto avalia várias regras no mesmo lote, perto do limite de 20 leituras de documentos por pedido;
   - a conferência por expressão regular (`matches`) em textos de até 90 mil caracteres.
   Se publicar **com foto** der erro de permissão e **sem foto** funcionar, é um desses dois.
2. **Tráfego de saída:** com fotos de ~25–60 KB, o limite grátis de 10 GB/mês, que é do app inteiro, aguenta algo como 150–300 mil visualizações de foto por mês (estimativa). Ao passar dele, o plano grátis para o Firestore até renovar, e isso pararia o app todo. Acompanhe o uso no Console e, se encostar, use o interruptor.
3. **Limpeza depende de alguém usar a Comunidade.** Se ninguém abrir a Comunidade por dias, as fotos vencidas ficam guardadas (já ilegíveis) até alguém abrir. Isso não é risco de privacidade, só de espaço.
4. **WebP no iPhone:** lá o app gera JPEG (funciona, um pouco maior). A exibição de WebP funciona em iPhone desde o iOS 14.
5. **Fuso do contador diário:** o "dia" das 5 fotos é o dia UTC, que vira às 20h no horário de Cuiabá/Manaus.
6. **Não testado:** câmera real, fotos HEIC do iPhone (o navegador converte ao abrir, mas não foi conferido), rotação de foto em pé (EXIF) num celular real, emulador oficial e Firebase real. Os "aparelhos diferentes" foram simulados com o cache local apagado entre contas, no mesmo navegador.

## 7. Voltar atrás
- **Para a RC 30.3:** publique `MetaTreino-2027-RC30.3.zip` **e** volte a regra para `firestore-regras-completas-rc30.3.rules`. As estruturas de foto são diferentes; com a regra da 30.4, a 30.3 não envia fotos.
- **Para a RC 30.2:** basta o ZIP. Ela não usa fotos e funciona com qualquer uma das regras.
- As fotos são temporárias (48 h), então nenhuma volta de versão perde dado permanente.
