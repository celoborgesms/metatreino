# MetaTreino RC 35.10 — musculação igual à RC29.1 + tempo que começa no primeiro registro

Data: 2026-12-17. Base: RC 35.9. Referência de musculação: ZIP da RC29.1 enviado por Marcelo (`MetaTreino-2027-RC29.1_0_frep.zip`, 135 arquivos, integridade conferida).

Pedido de Marcelo: usar a RC29.1 como base da parte de musculação (botões etc., igual àquela), manter o tempo de treino e fazer o tempo iniciar sozinho após o clique do primeiro registro, caso a pessoa esqueceu de apertar para iniciar.

## O que a auditoria achou

O núcleo da musculação da RC29.1 nunca saiu do app: `renderExerciseCard`, `openSetLog`, `renderSetLogModal`, `concluirSerie`, `addSet`, `updateSet`, `delSet` e `closeSetLog` são idênticos entre a RC29.1 e a RC35.9. O que mudou a cara foram camadas posteriores:

- RC34: botão **Pular** e selo "pulado hoje" no cartão (não existiam na RC29.1);
- RC35.4/35.6: **Ver execução** dentro do registro e remoção do Como fazer do cartão;
- RC35.8: Registrar gigante, secundários em grade ampliada, chips/técnica/vídeo no registro e campos maiores;
- RC35.9: vídeo fora do registro (mantido), mas rótulo "▶ Como fazer o exercício" e dica de progressão removida do registro.

Por isso não foi copiado arquivo da RC29.1 por cima do app atual (isso regrediria dados, Firebase, comunidade, Premium e correções). Entrou uma camada nova no fim de `fonte/app-plus/` que devolve o cartão/registro ao padrão da RC29.1, mais CSS no fim do `index.html` com as medidas antigas.

## O que voltou a ser igual à RC29.1

### Cartão do exercício
- Número/✓, nome, selos, alvo/descanso, última vez e feito/hoje como antes.
- Botões na ordem e nos tamanhos da RC29.1: **Registrar/Editar séries** ocupando a linha; abaixo, dividindo por igual, **Como fazer**, **Trocar** (ou **Remover** no extra) e **Evolução** quando houver. Fonte 12,5px (11,5px em tela estreita), como na base.
- Sem **Ver execução**, sem sheet de vídeo e sem **Pular** visível no cartão. A função de falha continua: salvar o treino com exercício sem séries registra pulado/incompleto, padrões geram proposta de troca com aceite/recusa e os dados `exFalhas`/`exTrocas` seguem intactos. Só o botão saiu do cartão, porque na RC29.1 ele não existia.
- Ícone de linha do Registrar de volta (a 35.8 apagava o emoji antes de ele virar ícone).

### Registro de séries
- Folha igual à da RC29.1: instrução, aviso do halter quando houver, dica de progressão com a última vez, Copiar a última vez, cabeçalho das séries, campos nas medidas antigas, + Registrar a 1ª série/+ Nova série, descanso, Voltar/Salvar.
- Vídeo somente fora do registro, como Marcelo determinou. Sem chips, sem técnica expansível e sem botões de vídeo/texto dentro da folha.
- Diferença menor conhecida: o título da folha fica sem o ícone de anotação da RC29.1, porque uma camada posterior apaga esse ícone a cada mutação do modal e recolocá-lo criaria loop de observer. Nome, instrução, dica, campos e botões são os mesmos.

### Como fazer
- Ficha antiga fora do registro: vídeo grande no topo, Músculos trabalhados com desenho do corpo Frente/Costas e principal destacado, Como executar, Dicas técnicas e Erro comum, sem pilha de contexto técnico em cima.
- Vídeo do admin continua vencendo o automático; nada abre fora do app sozinho.

## Tempo de treino: começa no clique do primeiro registro

- O cronômetro atual foi mantido (Começar agora, Pausar, Continuar, Reiniciar tempo, Encerrar sessão, duração ao salvar).
- Se a sessão estiver **parada/não iniciada** e a pessoa clicar em **Registrar** pela primeira vez, o tempo começa na hora do clique — não precisa salvar a série antes, e voltar sem salvar mantém contando.
- **Pausado de propósito não retoma** ao registrar. **Encerrado de propósito não religa** ao registrar; só o Começar agora religa.
- Registrar o segundo exercício não reinicia nem duplica: o instante inicial é preservado.
- Editar séries de exercício que já tinha séries não é primeiro registro e não liga o tempo sozinho.
- Sem toast novo e sem notificação nova: a barra do treino atrás da folha já mostra o tempo contando, e a parcimônia de notificações da 35.9 foi preservada.

## O que foi preservado da RC35.9

Dados e compatibilidade, Firebase/Firestore, comunidade com contador de comentários, Premium/Básico/cupons, dupla, conquistas/medalhas, mapa muscular só Frente/Costas, limpeza de cards permanentes da 35.8, notificações parcimoniosas e central do sino da 35.9, barra inferior totalmente opaca e temas. Ajuste de hoje e Plano B continuam podendo adaptar o treino do dia antes da renderização; o cartão final é o da RC29.1.

`firestore.rules` byte a byte igual ao da RC35.9 (`cmp` conferido) e `conheca/` idêntica. Nenhuma leitura/escrita nova no Firestore. Nenhuma regra nova para publicar.

## Arquitetura

- Camada nova: `fonte/app-plus/9999999-rc3510-musculacao-rc291.js` (um 9 a mais no nome para montar depois da camada da 35.9 na ordem alfabética).
- CSS só no fim do `index.html`, neutralizando os tamanhos ampliados da 35.8 apenas no cartão/registro de musculação.
- `app-plus.js` gerado por `python3 fonte/montar.py --versao 35.10` (68 partes); versão `2027-rc.35.10` igual em app, index, app-plus e service worker. `app-plus.js` não foi editado à mão.

## Testes

- Lógica nova (`testes/rc3510-musculacao-rc291.test.js`): **22 ok / 0 falhas** — início automático só em parado + primeiro registro; rodando/pausado/encerrado/modal fechado/editar séries não iniciam; rótulos e ações do cartão iguais aos da RC29.1.
- Navegador Chromium headless com Firebase simulado (`testes/rc3510.py`): **23 ok / 0 falhas** — cartão igual ao da RC29.1 em botões/ordem/fonte, primeiro clique inicia o tempo antes de salvar, segundo registro não reinicia, pausado não retoma, encerrado não religa e Começar agora religa, registro sem vídeo com dica de progressão, Como fazer com ficha antiga, Trocar e Evolução abrindo no destino certo, matriz 320/360/412px × AMOLED/claro/Natal com fonte ampliada sem transbordo e barra opaca, zero erros de página.
- Capturas comparativas RC29.1 × RC35.10 geradas com a mesma semente/tema/largura e inspecionadas: `rc3510-comparativo-treinos.png`, `rc3510-comparativo-registro.png`, `rc3510-comparativo-ficha.png` (mais `rc3510-treinos-amoled.png`, `rc3510-registro-amoled.png`, `rc3510-ficha-amoled.png`). No registro, a única diferença intencional é o selo "EM ANDAMENTO" na 35.10, porque o tempo já começou no clique.
- Regressões de lógica: 35.9 9/0, 35.8 9/0, 35.7 33+62+61+99+101/0, 35.6 50/0, 35.5 33/0, 35.4 23/0, 35.3 21/0, RC35 mapa 23/0, RC34 falhas/treinos/vídeos 20/29/29/0.
- Regressões de navegador (Chromium headless, Firebase simulado): 35.9 **19/0**, 35.8 **23/0**, 35.7 **22/0**, 35.6 **24/0**, RC35 mapa **25/0**, RC34 **29/0**. As asserções do fluxo revertido foram atualizadas nesses testes (versão, sem Ver execução/Pular no cartão, vídeo fora do registro, ficha sem contexto técnico); o restante das asserções ficou como estava.

## Limitações honestas

- Não testado em aparelho físico, Firebase real, YouTube Data API real nem notificação real do Android. Só o aparelho confirma a sensação final do cartão/registro e o tempo contando no uso real.
- A capa do vídeo nas capturas headless foi interceptada; o vídeo real depende do cadastro/admin/automático já existente.

## Passos manuais para Marcelo

1. Publicar o ZIP completo da RC 35.10 por cima da 35.9.
2. Conferir **"2027 RC 35.10"** no Perfil; se vier versão antiga, fechar e reabrir o app uma vez.
3. Em Treinos, conferir o cartão: Registrar na linha toda; Como fazer/Trocar/Evolução embaixo, sem Pular e sem Ver execução.
4. Sem apertar Começar agora, clicar em Registrar: o tempo deve começar a contar na hora. Voltar e registrar outro exercício não pode zerar o tempo.
5. Pausar de propósito e registrar: não pode retomar sozinho. Encerrar sessão e registrar: não pode religar; Começar agora religa.
6. Abrir Como fazer: vídeo grande, desenho do corpo, execução, dicas e erro comum. No registro, nenhum vídeo.
7. Nada a fazer no Firebase nesta versão.

## Rollback

Republicar o ZIP completo da RC 35.9. Nenhum formato de dado mudou; sessão de treino iniciada na 35.10 continua legível na 35.9.
