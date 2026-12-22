# MetaTreino — página oficial de apresentação e planos

**Endereço final:** https://metatreino.app/conheca/ (também abre como `metatreino.app/conheca`)
**Versão do app no pacote:** 2027-rc.30.5. O app não mudou por dentro: só o service worker ganhou a exceção da página.
**Regras do Firebase:** sem mudança (as mesmas da 30.4).

---

## 1. Arquivos

### Criados
| Arquivo | O que é |
|---|---|
| `conheca/index.html` | A página: topo, recursos, galeria de telas, 30 dias de Premium, Básico × Premium, planos, 5 passos, instalação, 11 perguntas, chamada final e rodapé. Também tem as tags de busca e de compartilhamento (Google, WhatsApp e redes). |
| `conheca/conheca.css` | Visual da página. Usa a mesma paleta, as mesmas fontes (Outfit e JetBrains Mono) e a mesma marca (montanha com bandeira) do app. Funciona do celular de 360 px até telas de 1920 px e respeita o "reduzir movimento" do aparelho. |
| `conheca/conheca.js` | Menu do celular, galeria, simulação de instalação, cálculo dos planos e busca do contato. Tem também o botão de instalação de verdade, que só aparece onde o navegador oferece instalar. |
| `conheca/config.js` | **O único arquivo a editar:** preços, pacotes, contato e Comunidade (ver seção 3). |
| `conheca/img/*.webp` | 9 telas reais do app capturadas com dados de demonstração (Início, Treinos, Séries, Progresso, Corrida, Primeiro passo, Biblioteca, Assistente, Desafios). |
| `conheca/img/compartilhar.jpg` | Imagem de compartilhamento 1200×630 (marca, frase principal, selo dos 30 dias e duas telas reais). |
| `testes/conheca.py` | 33 verificações automáticas da página. |
| `RELATORIO-PAGINA-CONHECA.md` | Este relatório. |

### Alterados
| Arquivo | Mudança |
|---|---|
| `service-worker.js` | Uma linha nova: o endereço `/conheca` fica **fora do cache do app**. Sem ela, quem já tem o app instalado veria preços antigos até sair uma versão nova do app. |
| `app.js`, `app-plus.js`, `index.html`, `service-worker.js` | Versão 2027-rc.30.5, gerada pelo `montar.py`. Os celulares recebem o service worker novo. |
| `NOTAS-DA-VERSAO.md`, `MAPA-DO-CODIGO.md`, `ROTEIRO-DE-TESTES.md` | Documentação da página e checklist P1–P10 para testar no celular. |

Nenhum arquivo foi apagado e nenhuma função do app foi removida ou alterada. As permissões Básico/Premium e as regras do Firebase continuam iguais.

---

## 2. O que a página afirma, e de onde isso foi tirado (código do app)

- **30 dias de Premium:** `TESTE_PREMIUM_DIAS = 30`. Toda conta nova com e-mail confirmado recebe o período de teste automaticamente, uma vez por conta (garantido pelas regras). O app não tem etapa de pagamento, por isso a página diz que "o app não pede cartão nem nenhuma forma de pagamento" para o teste. Isso é um fato do código, não uma promessa.
- **Depois dos 30 dias:** a conta passa para o plano Básico, gratuito e sem prazo. Nada é apagado: o que é do Premium fica guardado e volta junto com ele.
- **Comparação Básico × Premium:** é a mesma tabela da tela Planos do app (`openPlanos`), com textos mais claros. Foi incluída a "Previsão das metas", que é Premium no código.
- **Como assinar:** igual ao app. O aluno fala com a equipe (WhatsApp do painel ou e-mail) e o Premium é ativado na conta pelo administrador. A página não tem checkout, não mostra Pix e não simula compra.
- **Não aparece:** Alimentação (saiu do app), temas de Natal e Ano-Novo, versões ou nomes técnicos, depoimentos, avaliações, números de usuários, lojas de aplicativo e APK.
- **Comunidade:** está escondida até você ligar no `config.js`, porque as regras dela ainda não foram publicadas no Firebase.

### ⚠️ Divergência encontrada no app (não corrigida, por sua regra de não mexer no app)
A tabela da tela Planos **dentro do app** diz "Temas: 2 no Básico, 10 no Premium". O código libera **4 temas no Básico** (Brasa, Areia, Ametista e Ardósia) e **9 temas fixos no Premium**, sem contar os sazonais. A página mostra o número real: "4 (Brasa, Areia, Ametista e Ardósia) / todos os 9". Se quiser, corrijo o texto do app numa próxima versão. É só um texto, nenhuma permissão muda.

---

## 3. Como mudar preços, pacotes e contato

Tudo fica em `conheca/config.js`. Edite pelo próprio GitHub (abrir o arquivo → lápis → "Commit changes").

- **Preço mensal:** `mensalReferencia: 29.99` e o `total` do plano Mensal (use ponto, não vírgula).
- **Ativar um pacote** (ex.: anual por R$ 299,00): no pacote, `total: 299.00` e `ativo: true`. A página calcula sozinha:
  - o valor por mês (R$ 24,92);
  - a economia em relação ao mensal (R$ 60,88, ou 17%);
  - o total e o período.

  Pacote sem `total` ou com `ativo: false` **não aparece**, então nenhum preço não confirmado é publicado. Hoje só o Mensal (R$ 29,99) está ativo.
- **"Mais vantajoso":** `destaque: true` em um pacote. A etiqueta só aparece quando há mais de um pacote ativo.
- **Contato:** deixe vazio para a página usar o **Contato do treinador do Painel Admin**, o mesmo da tela de login do app. Mudou no painel, muda na página. Se preencher `whatsapp` no config, ele vale no lugar do painel. O botão "Quero assinar" abre o WhatsApp com a mensagem pronta do plano escolhido. Sem WhatsApp, abre o e-mail `metatreinooficial@gmail.com`.
- **Comunidade:** `comunidade: true` depois de publicar as regras da Comunidade.

Como a página fica fora do cache do app, a mudança aparece assim que o GitHub Pages atualizar (1 a 10 minutos).

### Sobre editar preços pelo Painel Admin
O **contato já é editado pelo painel**. **Preços pelo painel não foram feitos**, por dois motivos:
1. O botão Salvar do Contato no painel **regrava o documento `config/contato` inteiro**. Um preço guardado ali seria apagado na próxima vez que você salvasse o contato.
2. Um documento próprio de preços exigiria **mudar as regras do Firebase** e **mudar o app** (tela nova no painel), e as duas coisas estavam proibidas neste pedido.

Se quiser, numa próxima versão faço "Painel Admin › Preços da página". Isso pede uma linha nova nas regras (leitura pública, escrita só do admin) e uma tela no painel, e a página passaria a ler de lá, com o `config.js` como reserva.

---

## 4. Testes (onde rodaram e o que NÃO foi testado)

Ambiente: Chrome sem tela (Playwright) com o site montado localmente, Firebase simulado nos testes do app e resposta do Firestore simulada no teste de contato.

| Bateria | Resultado |
|---|---|
| **`testes/conheca.py` (nova)** | **33 ok / 0 falhas** |
| rc304-fotos | 30 / 0 |
| rc30 | 51 / 0 |
| rc302-config | 13 / 0 |
| rc301-sessao · nomes · importação | 10 / 0 · 8 / 0 · 12 / 0 |
| rc292 | 78 / 0 |
| rc291 | 64 / 0 |
| rc29 | 82 / 0 |
| navegador (app) | 0 páginas mais largas que a tela, 0 janelas falhando, 0 ids repetidos, 0 contrastes baixos. Os 3 erros de console são de endereços bloqueados no ambiente de teste. |
| `montar.py --conferir app-plus.js` | idêntico byte a byte |

O que a bateria nova confere:
- **Telas:** 9 tamanhos (Android 360/412, iPhone 375/390, tablets, PC 1280/1440/1920) sem rolagem lateral. Imagens carregam. Botões têm pelo menos 40 px de altura e textos pelo menos 12 px. Sem erros de página.
- **Links:** âncoras e botões de cadastro (para o app). O texto público não tem RC, beta, nomes técnicos, lojas, Alimentação nem temas sazonais.
- **Planos:**
  - só o Mensal R$ 29,99 aparece;
  - com uma configuração de exemplo (usada só no teste, não publicada), os cálculos batem: trimestral R$ 79,90 → R$ 26,63/mês, economia R$ 10,07 (11%); anual R$ 299,00 → R$ 24,92/mês, economia R$ 60,88 (17%);
  - pacote sem valor some.
- **Contato:** WhatsApp do config, contato do Painel Admin e e-mail reserva.
- **Galeria:** toque e teclado.
- **Simulação de instalação:** passos do Android e do iPhone. O iPhone abre direto no passo a passo dele, e o ícone mostrado é o mesmo que o celular instala.
- **Menu e perguntas:** o menu abre, fecha com Esc e fecha ao tocar num item; as perguntas abrem.
- **Acessibilidade:** um título principal, níveis em ordem, alt nas imagens, contraste AA e "reduzir movimento".
- **Busca e compartilhamento:** título, descrição, endereço canônico e imagem 1200×630 com 87 KB. A primeira tela carrega 131 KB.
- **Convivência com o app:** com o service worker do app ativo, `/conheca` abre a página certa e não entra no cache, e o app continua abrindo em `/`.

**NÃO testado:**
- **Celular real:** use o checklist P1–P10 do `ROTEIRO-DE-TESTES.md`.
- **Fontes:** o Google Fonts estava bloqueado no ambiente de teste. A página usou a fonte reserva do sistema.
- **Leitura real do `config/contato` no Firestore:** foi simulada no teste. A regra é `allow read: if true`, então deve funcionar.
- **Prévia do link no WhatsApp:** só dá para ver depois de publicado.

---

## 5. Publicar no GitHub (repositório `celoborgesms/metatreino`)

1. Abra o repositório no GitHub → **Add file › Upload files**.
2. Arraste **a pasta `conheca` inteira**, que já leva `img/` dentro.
3. Na mesma leva, arraste estes arquivos da raiz do ZIP, substituindo os atuais: `service-worker.js`, `app.js`, `app-plus.js`, `index.html`. Se quiser, envie também `NOTAS-DA-VERSAO.md`, `MAPA-DO-CODIGO.md`, `ROTEIRO-DE-TESTES.md`, `RELATORIO-PAGINA-CONHECA.md` e `testes/conheca.py`.
4. **Commit changes.** Aguarde 1 a 10 minutos e abra https://metatreino.app/conheca/.
5. **Não apague** `CNAME`, `.nojekyll`, `manifest.json`, `icon.svg` nem `icon-512.png`. A página usa os ícones e o manifesto do app.
6. Não é preciso publicar nada no Firebase.

**Voltar atrás:** apague a pasta `conheca` no GitHub e reenvie os 4 arquivos do `MetaTreino-2027-RC30.4.zip`. A página é independente: removê-la não afeta o app.
