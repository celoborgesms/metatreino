# MetaTreino

Aplicativo web instalável de musculação, corrida e acompanhamento de evolução.

## Publicação

- Aplicativo: [metatreino.app](https://metatreino.app/)
- Página de apresentação: [metatreino.app/conheca](https://metatreino.app/conheca/)

## Estrutura principal

- `index.html`, `app.js`, `app-plus.js`, `service-worker.js`: aplicação publicada.
- `conheca/`: página pública de apresentação e planos. **Não remover nem renomear.**
- `manifest.json`, `icon.svg`, `icon-512.png`: instalação e identidade visual.
- `jspdf.umd.min.js`, `fit-parser.min.js`: bibliotecas usadas pelo aplicativo.
- `fonte/`: fontes e montagem do código complementar.
- `testes/`: testes automatizados.
- `firestore.rules` e arquivos de regras: regras atuais e referências de segurança; não publicar regras sem validação e autorização.
- `docs/historico/`: relatórios e resultados de versões anteriores, preservados para consulta.

## Arquivos importantes para não excluir

Não apagar ou renomear sem auditoria de dependências: `CNAME`, `.nojekyll`, `index.html`, `app.js`, `app-plus.js`, `service-worker.js`, `manifest.json`, `icon.svg`, `icon-512.png`, `jspdf.umd.min.js`, `fit-parser.min.js` e a pasta inteira `conheca/`.

A página `/conheca/` depende das imagens em `conheca/img/`, dos arquivos `conheca/conheca.css`, `conheca/conheca.js`, `conheca/config.js` e dos ícones/manifesto da raiz. O service worker exclui essa rota do cache do aplicativo.

## Documentação ativa

- `NOTAS-DA-VERSAO.md`: histórico resumido de versões.
- `MAPA-DO-CODIGO.md`: mapa técnico do projeto.
- `ROTEIRO-DE-TESTES.md`: roteiro de validação em aparelho real.
- `RELATORIO-PAGINA-CONHECA.md`: documentação da página de divulgação.
- `COMUNIDADE-ATIVACAO.md`: orientações de ativação da Comunidade.
- `LICENCAS-TERCEIROS.md`: licenças de bibliotecas de terceiros.
- `GITHUB-ORGANIZACAO.md`: orientação de organização do repositório.

## Histórico

Relatórios e resultados antigos foram agrupados em `docs/historico/`. Os arquivos foram movidos sem alterar seu conteúdo; os ZIPs de versões e backups externos não são substituídos por esta organização.
