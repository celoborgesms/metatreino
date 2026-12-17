# MetaTreino RC 35.7 — configurações, falta, dupla, comunidade, Premium e conquistas

Sobre a RC 35.6, sem RC36/remodelação, sem publicar nada por Muse.
`firestore.rules` byte a byte igual à 35.6 (`cmp` conferido). Há uma regra
separada opcional para convite do grupo, descrita abaixo; o app funciona sem
ela. A página `conheca/` foi atualizada porque a tabela Premium mudou de
verdade.

## O que mudou

### 1. Bug visual das configurações

Causa raiz: uma regra antiga tratava o primeiro `span` de toda linha das
Configurações como ícone de 20×20px. Nas linhas em que o ícone é texto solto
(“Estou com dor”, “Meu grupo”, “Botão Usei carga extra”), o primeiro span é o
rótulo: quebrava palavra por palavra, com altura fixa vazando sobre as linhas
seguintes.

A correção classifica ícone/rótulo/valor/ação sem reestruturar o DOM nem
quebrar cliques. O rótulo tem largura mínima legível, o valor desce ou
encurta, a altura da linha cresce e nada sobrepõe a linha seguinte. Vale para
configurações, Perfil, admin e modais, em 320/360/412px, fonte ampliada e
temas AMOLED, claro e Natal.

### 2. Card “treino ficou para trás” sem falta falsa

A leitura de falta agora reconcilia o histórico real da semana: treino feito
no dia, mesmo treino em outro dia, treino equivalente por partes/nome/
exercícios, registro manual/importado, plano reorganizado ou já deslocado,
séries registradas ainda sem salvar e volume real da semana. Pulado de
propósito, plano novo e férias não viram falta. Histórico nunca é apagado.

Se faltou de verdade, o card é compacto, sem culpa, com texto inteiro e duas
ações: **Recuperar em outro dia** e **Deixar para lá**. Deixar para lá
dispensa aquela semana de forma definitiva, sem repetir o aviso.

### 3. Equipamentos e treino em dupla

O vínculo atual é o grupo de “Meu grupo”; não havia entidade separada de
dupla. A tela agora mostra conectado com quem, desde quando quando há registro
real, o que é compartilhado, o que é só meu, equipamentos dos dois lado a lado
(os do parceiro só leitura) e conflitos explicados.

- **Desconectar treino em dupla** com confirmação: desliga localmente, apaga o
  que estava publicado e preserva plano, histórico, cargas e equipamentos dos
  dois. Sem conexão, a limpeza fica pendente de forma honesta.
- **Sair do grupo** com confirmação; administrador escolhe quem fica
  administrando. Dupla/desafio desligam antes para não compartilhar sozinho em
  grupo futuro.
- Administrador pode remover o parceiro pela regra atual. Quem não é
  administrador vê o limite e pode desconectar a dupla ou sair do grupo.
- Organizar continua com prévia e aceite, deixando explícito que muda só o
  plano de quem organiza, nunca o do parceiro.

Convite fechável/renovável exige regra nova porque hoje o código é o próprio
ID permanente do grupo. Ela vai separada em
`firestore-regras-rc357-dupla.rules`, sem alterar `firestore.rules`. Sem
publicar essa regra, desconectar/sair/remover funcionam, mas o código antigo
continua válido e o app avisa isso sem fingir revogação.

### 4. Comunidade

Sem leitura ou escrita nova no Firestore e sem regra nova:

- filtros **Todos/Treinos/Fotos/Seguindo** e busca no que já carregou, com
  contagem honesta e estado vazio com saída;
- estado vazio útil, com publicar, compartilhar treino e achar pessoas;
- rascunho preservado ao sair/voltar para publicação livre, compartilhar
  treino, comentário e resposta, com descarte explícito e contador;
- comentários com total, @, selo do autor, respostas agrupadas e opções;
- notificações agrupadas e deduplicadas;
- silenciar pessoa neste aparelho, de forma local e reversível; bloquear
  continua sendo o bloqueio real já existente;
- opções no cartão e moderação do admin mais rápida;
- privacidade mais clara, incluindo foto opcional de 48h e resumo em
  Privacidade e comunidade.

Denunciar não entrou: não há coleção/regra/fila de denúncias hoje, e um botão
que não entrega a denúncia seria funcionalidade falsa.

### 5. Premium “Plano que se ajusta”

Somente o pacote aprovado, com regras locais e sem IA paga:

- **Ajuste semanal inteligente:** uma mudança principal usando fechamento,
  aderência, esforço/RPE, falhas/dor, corrida + musculação, equipamentos e
  tempo, com motivo, antes/depois, Aceitar/Agora não/Desfazer.
- **Plano B do dia:** academia fechada, viagem/sem equipamento, 20/30 min,
  dor leve e dupla indisponível, sem destruir o plano principal.
- **Diagnóstico de equilíbrio e estagnação:** volume por músculo, empurrar ×
  puxar, quadríceps × posteriores, deltoide anterior/lateral/posterior,
  corrida × pernas e próximo ajuste, sem régua universal falsa.
- **Modo meta/prova:** marcos, semana leve, reta final e ritmo pelos
  registros, sem promessa de resultado.
- **Relatório mensal compartilhável:** sessões, km, volume, esforço,
  recordes, falhas e decisões com dados reais, para compartilhar/baixar/PDF.

Básico mantém treino, registro, vídeo do treino, prontidão, avisos de
cansaço/tempo/dor, fechamento/resumo da semana, mapa, comunidade, metas e
provas. Premium/cupom/teste/admin existentes continuam valendo pelos gates
atuais. A tabela do app e de `conheca/` foi atualizada com os cinco itens.

### 6. Conquistas, medalhas mensais e eventos

Auditoria: o catálogo tinha 51 conquistas, secretas, XP por raridade, metas do
mês bronze/prata/ouro, selo, eventos temáticos, medalha exclusiva e histórico.
Nenhuma conquista nova e nenhum XP novo foram criados.

- **Próximas alcançáveis:** progresso real, quanto falta e relevância pela
  modalidade, sem lista morta.
- **Filtros da coleção:** Musculação, Corrida e cardio, Constância,
  Comunidade e Secretas, além dos filtros por estado já existentes. Detalhe
  continua com data/critério/XP e compartilhar.
- **Medalha mensal de constância:** bronze/prata/ouro relativos aos dias
  planejados da pessoa. Descanso planejado não entra, férias saem da conta,
  treino adaptado por dor conta, extra compensa troca mas não passa de 100%.
  Sem XP extra. Histórico por mês em Medalhas.
- **Metas do mês ajustadas:** antes todas as 17 bases apareciam todo mês e
  alguns alvos passavam do plano real. Agora há rotação de 4 bases/mês sem
  repetir base em meses vizinhos, teto pelo plano, sequência máxima de 4 e XP
  de cada degrau visível. Degrau já ganho continua ganho.
- **Eventos mantidos:** os temáticos mensais e Carnaval/Páscoa/Halloween foram
  mantidos porque a estrutura de dias ativos, medalha e resgate já funciona.
  Foram ajustados para a meta não passar dos dias planejados do período,
  missões não repetirem em meses vizinhos, missão ficar marcada como opcional
  e período/progresso/recompensa/próximo evento aparecerem.
- **Anti-farm:** treino vazio, duplicado em até 30 min e ritmo impossível não
  contam para progresso/metas/constância nem destravam conquista de contagem.
  Reconstrução pelo histórico só acrescenta, sem apagar conquista, medalha ou
  data e sem ressuscitar revogadas.

## Arquitetura

Camadas novas no fim de `fonte/app-plus/`:

- `999999-rc357-a-config-falta.js`
- `999999-rc357-b-dupla.js`
- `999999-rc357-c-comunidade.js`
- `999999-rc357-d-premium.js`
- `999999-rc357-e-conquistas.js`

`app-plus.js` gerado por `python3 fonte/montar.py --versao 35.7` (65 partes).
Versão **2027 RC 35.7** igual em app/index/app-plus/service worker.
`app-plus.js` nunca editado direto. Estados novos são aditivos. Comunidade não
ganhou leituras novas; dupla usa poucas escritas e só nas ações da pessoa.

## Testes (honestos)

- Lógica nova: configurações/falta **33/0**, dupla **62/0**, comunidade
  **61/0**, Premium **99/0**, conquistas **101/0** — total **356/0**.
- Chromium headless + Firebase simulado: **22/0** (`testes/rc357.py`),
  incluindo geometria das configurações em 320/360/412px × Natal/AMOLED/claro
  × fonte ampliada, Home sem falta falsa, falta real com ações, dupla,
  comunidade, Premium/tabela, conquistas e medalha mensal, zero erros de
  página.
- Regressões de lógica: 35.6 50/0, 35.5 33/0, 35.4 23/0, 35.3 21/0, RC35 mapa
  23/0, RC34 vídeos/treinos/falhas 29/29/20.
- Regressões de navegador: 35.6 **24/0**, 35.5 **21/0**.
- Capturas: `rc357-config-natal.png`, `rc357-home-sem-falta-amoled.png`,
  `rc357-dupla-amoled.png`, `rc357-comunidade-amoled.png`,
  `rc357-premium-amoled.png`, `rc357-conquistas-amoled.png`,
  `rc357-medalha-mensal-amoled.png`.
- **Não testado:** aparelho físico, Firebase real, regra separada publicada,
  YouTube real, notificação real, publicação.

## Passos manuais (Marcelo)

1. Publicar o ZIP completo da RC 35.7, incluindo `conheca/`.
2. Conferir **“2027 RC 35.7”** no Perfil.
3. Configurações › Treino e plano: conferir Estou com dor, Meu grupo e Botão
   “Usei carga extra” sem quebra/sobreposição.
4. Home: confirmar que treino feito não aparece como falta.
5. Equipamentos/dupla: conferir conectado/compartilhado/só meu e testar
   Desconectar/Sair apenas se quiser realmente desfazer o vínculo.
6. Comunidade: testar filtros, busca no carregado e rascunho ao sair/voltar.
7. Premium: abrir “Plano que se ajusta”, ajuste semanal, Plano B, diagnóstico,
   meta/prova e relatório mensal.
8. Desafios: conferir Próximas alcançáveis, filtros, medalha de constância e
   próximo evento.
9. Regra do convite: só publicar `firestore-regras-rc357-dupla.rules` se
   quiser fechar/renovar código do grupo, guardando cópia das regras atuais e
   substituindo o bloco `match /familias/{famId}` conforme o cabeçalho do
   arquivo. Não é necessária para o restante da 35.7.

## Rollback

Republicar o ZIP completo da RC 35.6. Campos novos são aditivos. Desconectar
dupla/sair do grupo/remover parceiro são ações reais da pessoa e não são
desfeitas só por voltar a versão.
