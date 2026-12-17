# MetaTreino RC 35.8 — correção de rumo

Base: RC 35.7. Sem RC36/remodelação, sem publicação por Muse.
Versão `2027 RC 35.8` / `2027-rc.35.8` igual em app, `index.html`, `app-plus.js`
gerado e service worker, via `python3 fonte/montar.py --versao 35.8` (66 partes).

## O que mudou

### Treinos limpa
- Saíram da tela principal os cards permanentes **AJUSTAR HOJE**,
  **Programação semanal**, **Progressão das cargas** e
  **PLANO QUE SE AJUSTA PREMIUM** (também em Progresso), além dos atalhos
  Meu plano/Biblioteca/Semana de corrida que ocupavam o topo.
- Nada foi apagado: ficam duas ações compactas, **Ajustar hoje** e
  **Resumo da semana**. O menu Ajustar hoje guarda ajuste do dia, cansaço,
  pouco tempo, dor, Plano B, porquê da leitura, carga da semana, resumo,
  Biblioteca e Meu plano. Programação semanal e Progressão das cargas vivem
  dentro do Resumo/Fechamento. Premium continua em Perfil/Meu plano e só
  aparece no Fechamento quando há decisão/proposta.
- A linha “Semana:” alternando texto saiu da tela principal; a leitura vive
  no Fechamento, sem reescrita entre renderizações.

### Home limpa
- Prontidão compacta: título, motivo curto, primeiro motivo e só
  **Ajustar hoje** + **Entendi** discreto.
- Saíram da pilha permanente “Como esta leitura é feita”, Carga da semana,
  Estou cansado/Pouco tempo/Estou com dor e Resumo da semana; tudo continua
  acessível pelo menu Ajustar hoje.
- Frase do dia permanente e rodapé/progresso do card do plano foram
  escondidos na Home para reduzir ruído.

### Piscadas e fantasma da tela anterior
- Troca de aba renderiza o destino antes de mostrar a tela, uma vez por
  navegação; repetição rápida da mesma aba não re-renderiza e a rolagem é
  preservada ao re-renderizar a mesma aba.
- Animações de tela/modal/entrada foram desligadas; `prefers-reduced-motion`
  continua respeitado.
- Fundo de modal e barra inferior ficaram opacos, sem texto da tela anterior
  vazando por transparência/blur.
- Perfil/configurações não redesenham a mesma vista/seção; modal/sheet
  fecham antes de trocar de aba.
- Toast com modal aberto vira aviso inline no topo do modal; com sheet de
  vídeo aberta, espera fechar. Não sobrepõe mais a ação.

### Exercício e registro
- **Registrar/Editar séries** é a ação principal em largura total.
  **Ver execução**, **Como fazer**, Trocar, Pular e Evolução são secundários
  compactos.
- Informação escrita restaurada: **Como fazer** expansível no cartão e na
  folha de registro, com músculos/ênfase/movimento, como executar, dicas e
  erro comum da ficha existente.
- Folha de registro mostra alvo séries×reps, descanso, última vez e grupo;
  campos de peso/reps grandes, copiar última vez preservado, Voltar/Salvar
  em grade clara.

### Vídeo sem cortar
- Sheet nova em largura total, topo fixo com nome e **Voltar**, sem tocar no
  formulário de registro embaixo.
- Vertical usa palco 9/16 contido; horizontal usa 16/9. Capa com
  `object-fit:contain`, sem corte. Play claro em círculo; player do YouTube
  só nasce após o toque e dentro do app.
- **Ajustar formato** alterna vertical/horizontal e lembra por vídeo neste
  aparelho; **Tela cheia** usa fullscreen do palco.
- Resumo da série e **Voltar para marcar** preservam peso/reps digitados.
  Sem vídeo, a técnica escrita continua disponível e não há link externo.
- Vídeo do admin continua vencendo o automático; busca automática existente
  é reaproveitada sem leitura/escrita nova além do fluxo já existente.

### Consistência
- Fechamento separa **feitos**, **hoje**, **ainda por vir** e **faltas reais**
  de dias já passados. Treino futuro não é mais chamado de falta; cumprimento
  durante a semana é calculado sobre o que já era devido.
- Desafio mensal acima da meta mostra, por exemplo,
  `6/6 · meta cumprida (+1 além da meta)`, sem parecer erro. A correção de
  texto só atua com contexto de dias/metas/níveis, para não mexer em razões
  como deltoide anterior/lateral/posterior.
- Botão voltar fecha primeiro a sheet de vídeo, depois o modal/registro, e
  só então navega.

## Arquitetura e compatibilidade
- Camada nova no fim: `fonte/app-plus/999999-rc358-limpeza-registro.js`.
- CSS novo no fim do `<style>` do `index.html`.
- `app-plus.js` não foi editado à mão; foi gerado por `fonte/montar.py`.
- `firestore.rules` byte a byte igual à RC 35.7. `conheca/` intacta.
- Nenhum formato de dado mudou; nenhum direito Premium/Básico/cupom foi
  removido; comunidade e mapa Frente/Costas preservados.
- Preferência de formato de vídeo é local (`localStorage`), limitada a 80
  vídeos. Sem leituras/escritas novas no Firestore.

## Testes
- Lógica nova RC35.8: **9/0** — onde cada função vive, semana
  futuro/hoje/falta real/passada/futura, desafio 7/6, formato de vídeo,
  decisão do voltar e resumo da série.
- Chromium headless com Firebase simulado RC35.8: **24/0**, clicando
  Home/Treinos/Resumo/registro/vídeo/voltar/toast/Perfil/configurações/
  Desafios, contando uma renderização por troca de aba, matriz
  320/360/412px × AMOLED/claro/Natal com fonte ampliada, zero erros de página.
- Regressões de lógica: RC35.7 33+62+61+99+101, RC35.6 50, RC35.5 33,
  RC35.4 23, RC35.3 21, RC35 mapa 23, RC34 vídeos 29, treinos 29 e falhas 20,
  todas sem falha.
- Regressões de navegador com Firebase simulado: RC35.7 **22/0**,
  RC35.6 **24/0**, RC35.5 **21/0**, RC35.4 **21/0**, RC35 mapa **25/0** e
  RC34 **29/0**. Asserções antigas de versão, card permanente de Ajustar hoje
  e ausência de “Como fazer” foram atualizadas para a decisão intencional da
  RC35.8, mantendo a cobertura do comportamento novo.
- Capturas inspecionadas: `rc358-home-amoled.png`,
  `rc358-treinos-amoled.png`, `rc358-resumo-amoled.png`,
  `rc358-registro-amoled.png`, `rc358-video-vertical-amoled.png` e
  `rc358-config-amoled.png`.

## Não testado
Aparelho físico, Firebase real, YouTube Data API real, notificação/vibração
real e publicação. A capa do vídeo nas capturas headless foi interceptada;
o palco, Play, proporção e preservação de valores foram conferidos, mas só o
aparelho confirma a sensação final de piscada, voltar e vídeo.

## Publicação manual e rollback
1. Publicar o ZIP completo da RC 35.8.
2. Conferir **2027 RC 35.8** no Perfil.
3. Testar Home, Treinos, Resumo da semana, registrar série, Ver execução,
   Como fazer, voltar com vídeo aberto, Perfil/configurações e Desafios.
4. Não mexer em regras do Firestore por esta versão.
Rollback: republicar o ZIP completo da RC 35.7. Nenhum formato de dado foi
alterado; a preferência local de formato de vídeo pode ficar no aparelho sem
efeito na versão anterior.
