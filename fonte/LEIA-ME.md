# Como o MetaTreino é montado

`app-plus.js` é a soma, em ordem alfabética, dos arquivos de `fonte/app-plus/`. Nunca edite o `app-plus.js` direto: mude a parte e rode
`python3 fonte/montar.py --versao 2027.X.Y` (acrescente `--teste N` para a cópia de teste).

Uma parte com nome maior na ordem vem depois e pode substituir a anterior. Para mudar algo, procure primeiro a **última** parte que trata do assunto:

| Assunto | Parte |
| --- | --- |
| Início (os treinos de hoje, ordem, concluído) | `99999999-rc3700-a-hoje.js` |
| Registro e tela final do treino | `99999999-rc3700-b-registro.js` |
| Configurações | `99999999-rc3700-d-config.js` |
| Correções da bateria de testes de 1º/1/2027 | `99999999-rc3700-e-correcoes.js` |
| Cadastro, saúde e termo | `99999999-rc3700-g-cadastro.js` |
| Assistente sem IA | `99999999-rc3700-f-respostas.js`, `9999999-rc3614-a-planejador.js` |
| Assistente com IA | `9999999-rc367-*`, `9999999-rc369-*` |
| Paisagem do Início | `99999999-rc3630-a-paisagem.js` |
| Base antiga (telas, geração do plano) | `01-94-legado-extraido-rc28.1.js` |

Paisagem: o parque é feito em 3D por `fonte/arte/cena27.py` (Blender) e acertado em cor por `fonte/arte/cena27_cor.py`. Ao trocar uma imagem,
use **nome de arquivo novo**: o aparelho guarda as imagens entre versões.
