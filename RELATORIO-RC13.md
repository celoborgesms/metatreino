# Relatório 2027 RC 13

Base: `MetaTreino-2027-RC12-final.zip`. Atualização incremental: nada do RC 12 foi refeito nem removido.

## 1. Perfil sem ilustração (parte 89)
- `decoChaveDaTela('scr-profile')` agora devolve `null`, então o Perfil fica sem desenho em todos os temas.
- Avatar, foto e o fio de luzes (`#natal-orn`) não dependem disso e continuam.
- O teste `acabamento.py` deixou de exigir desenho no Perfil.

## 2. Presépio e árvore (partes 87 e 28)
- **`NATAL_CENA`:**
  - `feixe` e `estrelaBelem` vão atrás da paisagem;
  - `arvore` (pinheiro em 3 camadas, 70% do tamanho do RC 12, verde natural) e `presepio` (lapa, teto, vigas, Maria, José com cajado, manjedoura com o Menino e um halo dourado) vão na frente da montanha.
- Fica no canto direito da cena (x de 326 a 386 de 390). O teste confere que não cruza o texto da saudação, a foto nem os cartões, em 360 e 412 px, de dia e à noite.
- **Cena de 24/25/12:** `CENA.natal` passou a ser o presépio e vem depois do chão (parte 28), em todos os temas.
- **Cores:** todas vêm do tema (`--primary`, `--text`, `--bg`). Só o pinheiro usa um verde natural fixo, misturado ao fundo do tema, e as luzes usam dourado, para nunca sair laranja ou vermelho.
- **Fio de luzes:** é gerado na largura real da tela, em arcos pequenos na borda de cima, e é redesenhado ao girar a tela.
- **Por que presépio, e sem texto:** mantém Jesus no centro da decoração de Natal de forma visual, como é tradição no Brasil, sem frases nem versículos que possam incomodar quem não é cristão.

## 3. Animações (parte 89)
- **Classes no `<html>`:**
  - `mt-anim-natal`: tema Natal na temporada, para todos os planos;
  - `mt-anim-clima`: Premium, ou tema Natal;
  - nenhuma das duas sem "Fundo decorativo" ou com `prefers-reduced-motion`.
- `mtAnimacoesConfere()` roda em `applyTheme`, `goTab`, `updateDeco`, `toggleDeco` e `mtPlanoVerifica`.
- **Pausa:** `mt-anim-pausa` com `document.hidden` (evento `visibilitychange`) e com `IntersectionObserver` no `#app-deco` (cena fora da tela). Usa `animation-play-state: paused`.
- **Animações:**
  - `.c-gira`: só os raios do sol cheio; a parte 28 ganhou essa classe;
  - `.c-halo`: respira;
  - `.c-nuvem`: anda;
  - `.c-chuva` e `.c-chuva2`: caem defasadas; a chuva e a garoa foram divididas em 2 grupos na parte 28;
  - `.c-relampago`: pisca 2 vezes a cada 6 s;
  - `.c-floco`, `.c-nevoa`, `.c-estrela`;
  - Natal: `.nl`, `.nat-estrela`, `.c-luzes`, `.nat-luz`.
- Só `opacity` e `transform`; nenhum elemento novo; nenhum JavaScript por quadro.
- **Temas claros:** halo mais contido. As cores seguem a paleta de cada tema; o teste confere estrelas de cores diferentes em Ardósia, Areia, Natal e Oceano.

## 4. Natal como tema padrão (parte 89 + `index.html`)
- **Escolha manual:**
  - é o mesmo `state.prefs.tema` que já existia, gravado só por `setTheme` e sincronizado pela conta;
  - conta antiga com tema escolhido só no aparelho (diferente de Brasa e marcado como dessa conta) também conta como escolha.
- **`mtTemaPadraoConfere()`:**
  - sem escolha e na temporada, aplica o Natal com `applyTheme('natal', true)`, sem gravar na conta nem no aparelho;
  - se depois chega uma escolha de outro aparelho, ela passa a valer no próximo toque de aba;
  - não reaplica o Natal à força.
- **`index.html`:** aparelho sem tema guardado abre no padrão da data (Natal na temporada, Brasa fora), sem piscar.
- **Correção encontrada no teste:** o `app.js` aplicava o tema antes de o app-plus registrar o Natal, e caía em Brasa. A parte 89 reaplica o padrão logo depois.
- **Sair da conta:** a tela de entrada fica no padrão da data, e a chave `metatreino_tema_fora_natal` também é limpa.
- **Fora da temporada:** quem escolheu Natal volta ao tema de antes (regra do RC 12); quem nunca escolheu fica em Brasa.

## Arquivos
- **Novos:** `fonte/app-plus/89-rc13-animacoes-tema-padrao.js`, `testes/rc13-natal-animacoes.py`, `testes/rc13-dois-aparelhos.py`, `RELATORIO-RC13.md`.
- **Modificados:**
  - `index.html`: script inicial e versão;
  - `app.js`, `app-plus.js`, `service-worker.js`, `fonte/app-plus/00-base-utilitarios-ganchos.js`: só a versão, e o app-plus remontado;
  - `fonte/app-plus/28-inicio-cena-ordem.js`: classes de animação e presépio do dia 25;
  - `fonte/app-plus/87-rc12-temas-natal-ardosia.js`: presépio, pinheiro e fio de luzes;
  - testes ajustados ao comportamento novo: `testes/rc3.py` (tema padrão da data), `testes/acabamento.py` (Perfil sem desenho), `testes/rc12-temas.py` (quantidade de luzes);
  - documentos: `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md`, `MAPA-DO-CODIGO.md`.
- **Sem alteração:** todo o resto, incluindo `firestore.rules`, `manifest`, ícones e as partes 01 a 86 e 88.

## Testes (navegador simulado: Chromium sem tela; não em aparelho real)
- `rc13-natal-animacoes.py`: 37 ok.
- `rc13-dois-aparelhos.py`: 9 ok (nuvem simulada, celular, computador e tablet).
- RC 12:
  - `rc12-temas.py`: 23 ok;
  - `rc12-cards.py`: 41 ok;
  - `rc12-desafios-avatares.py`: 38 ok;
  - `rc12-dois-aparelhos.py`: 15 ok.
- Regressão:
  - RC 4 a 11; beta39, 46, 51, 54, 55 e 58; acabamento 32;
  - regras 61; sincronização 18; semana 34; dois-aparelhos 20; beta35; auditoria de musculação; simulação de corrida.
  - Todas ok.
- `rc3.py`: 98 ok, 1 falha antiga. O item "A volta: tema da conta A (Oceano)" já falhava desde o RC 4, porque o teste liga o Premium simulado só depois de abrir o app. A volta do tema depois de sair e entrar foi conferida no `rc13-dois-aparelhos.py`, com nuvem simulada.
- **Desempenho (simulado, 3 aberturas):**

  | Medida | RC 12 | RC 13 |
  |---|---|---|
  | abertura (DOMContentLoaded) | 282 a 342 ms | 286 a 345 ms |
  | CPU em 5 s parado no Início com chuva animada | 45 a 96 ms | 52 a 67 ms |

  Nenhum recálculo de layout a mais. São 13 animações ativas na tela.

## Precisa de teste em aparelho real
- Fluidez da rolagem e consumo de bateria com as animações, em Android (principalmente modelos mais simples) e iPhone. Os números acima são de navegador simulado e não comprovam desempenho em celular.
- Pausa em segundo plano no iPhone com o app instalado (PWA).
- "Reduzir movimento" (Android: Remover animações; iPhone: Reduzir movimento).
- Visual do presépio e do pinheiro em telas pequenas e com fonte grande.

## RC 14 (ajuste sobre o RC 13)
- **Parte 28:** a cena de 24/25/12 voltou à ordem original (`CENA.natal` antes do chão), igual ao RC 12.
- **Parte 87:**
  - removida a troca global de `CENA.natal`;
  - no tema Natal, em 24/25/12, a cena tira a árvore antiga e põe o presépio (`data-natal-natal`);
  - estrela de Belém e feixe em `#f5cd4f`, independente do tema.
- **Testes:**
  - `rc13-natal-animacoes.py`: 42 ok. Confere a estrela amarela; 25/12 em Ardósia sem presépio; 25/12 no Natal com o presépio uma única vez.
  - `rc13-dois-aparelhos.py`: 9 ok.
  - `rc12-cards`, `rc12-desafios-avatares`, `rc12-temas` e RC 4 a 11: ok.
  - beta39, 55 e 58; acabamento; dois-aparelhos; regras; sincronização: ok.

## RC 15 (ajuste sobre o RC 14)
- **24/25/12 em todos os temas:**
  - `CENA.natal` = presépio + pinheiro (parte 87), desenhado depois do chão (parte 28);
  - a estrela de Belém e o feixe entram na cena `data-natal` em qualquer tema;
  - o fio de luzes continua só no tema Natal.
- **Pisca-pisca:**
  - lâmpadas do fio com rx 2,4 e ry 3 (antes 1,9 e 2,4) e halo r 5,6 com opacidade ,22; o fio passou a ter 18 px;
  - `natPisca` vai de 1 a ,12 (antes ,28), com duração de 2,2 a 2,4 s;
  - luzes do pinheiro com r 1,8 a 2,1.
- **Testes:** `rc13-natal-animacoes.py`: 43 ok. Confere:
  - presépio e estrela em 25/12 em Ardósia, e não em 20/12;
  - presépio uma única vez no tema Natal.
- **Regressão:** RC 4, 10, 11 e 12; beta39; acabamento: ok.
