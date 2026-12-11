# MetaTreino 2027 RC 28 — Etapa B, lotes B1, B2 e B3

**Aprovado em 06/12** ("pode fazer todos os recomendados"):
- zoom bloqueado junto com a correção dos textos;
- ícones de traço nos elementos de estrutura;
- Início compactado e sem repetições;
- verde-limão só no amoled (nenhuma mudança de cor nos outros temas);
- Metamorfose fora desta atualização.

**Rollback:** `MetaTreino-2027-RC27.2.zip` continua intacto.

**O que não muda:** nenhuma lógica de treino, progressão, carga, cálculo, dado ou regra do Firebase. A Metamorfose e as animações sazonais também ficam iguais.

---

## B1 — Críticos

| # | Antes | Agora |
|---|---|---|
| C1 | Progresso › Evolução: 6 filtros numa linha que **não rolava**. "Volume", "Calistenia" e "Isometria" ficavam fora da tela. Erro meu da RC 25.1: uma regra antiga com `!important` vencia. | A linha rola, a borda esmaece para mostrar que há mais, e o último filtro pode ser escolhido. |
| C2 | "Terreno: **undefined**" em Meu plano (corrida) e no Perfil. | Uma linha sem valor não aparece. |
| C3 | Dava para dar zoom. Os campos de 15,5 px faziam o iPhone dar zoom sozinho ao tocar. | **Android:** meta viewport com `maximum-scale=1, user-scalable=no`. **iPhone:** o gesto de pinça é bloqueado por código (o Safari ignora a meta). **Toque duplo:** desativado (`touch-action: manipulation`). **Campos:** todos com 16 px. **Mapa do percurso:** continua com zoom próprio. |

## B2 — Componentes compartilhados (valem para o app todo)

**Texto legível:**
- rótulos com no mínimo 11 px e textos de leitura com 12 px;
- textos abaixo de 11 px: eram 325 nas 19 telas da auditoria; agora são **0** nas 7 abas e em Conquistas (os números dentro dos gráficos ficaram como estão; as outras telas entram nos lotes B4 e B5);
- números com algarismos de mesma largura (cronômetro, kg, km).

**Botões:**
- 2 alturas (46 e 38 px) e raio único;
- estados de toque (leve afundamento), desativado (esmaecido, sem toque) e foco visível.

**Botão secundário:** passou de contorno verde para **contorno neutro**. O acento fica para a ação principal.

**Segmentados e chips:**
- uma aparência só, com 34–36 px de altura;
- os não selecionados ficam neutros;
- as linhas que rolam ganharam borda esmaecida.

**Alvos de toque:** área de toque ampliada por fora, sem mudar o desenho. Vale para:
- estrela de favoritos;
- ✕ dos cartões;
- links soltos ("Personalizar início", "Termos", "Sair do desafio", "Alterar imagem");
- "Ocultar calendário";
- "Ver músculos trabalhados".

**Cor de destaque com moderação:**
- **Cartões:** clássico, aurora e oceano tinham o fundo dos cartões tingido de verde, violeta ou ciano. Agora usam um neutro com a mesma "temperatura" do tema. O fundo e o acento de cada tema continuam iguais.
- **Bordas dos cartões:** neutras.

**Ícones no estilo emoji:**
- Títulos, botões, etiquetas e chips agora usam o ícone de traço, que fica igual em qualquer celular (acabou o 📅 "July 17").
- Mensagens, avisos, conversa do assistente e comemorações continuam com emoji.
- O estilo minimalista não muda.

## B3 — Início e Treinos

- **Descanso do dia:**
  - de cerca de 420 px para cerca de 190 px de altura;
  - os treinos para antecipar ficam numa linha.
- **Peso uma vez só:** se o bloco "Peso" está visível, o "Seu progresso" não repete a linha do peso. Se o bloco está oculto, o peso continua no "Seu progresso".
- **Aviso "Corrida + musculação hoje":** mais enxuto.
- **Treino do dia (Treinos):**
  - os 3 blocos grandes (Duração, Exercícios, Dia) viraram 2 etiquetas: "59 min" e "7 exercícios" (na corrida, o tempo e os km);
  - o "Dia" saiu, porque repetia o seletor SEG/QUA/SEX logo acima.
- **Topo de Treinos:** diz a modalidade certa (Musculação, Híbrido, Calistenia ou Corrida). Antes dizia "Musculação" no híbrido.
- **Profundidade sutil:** luz suave da cor do tema no cartão principal e reflexo de 1 px no topo dos cartões escuros. Só gradiente, sem imagem.

---

## Arquivos

| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/9999-rc28-visual.js` | **novo**: B1, B2 e B3 (estilos + pequenos ajustes de exibição) |
| `index.html` | meta viewport (zoom); superfícies neutras de aurora, clássico e oceano (3 linhas); versão |
| `app-plus.js` | gerado pela montagem |
| `app.js` (linhas 1–2), `service-worker.js`, parte 00 | versão **2027 RC 28** |
| `testes/rc28-visual.py` | **novo**: 36 verificações |

## Testes (navegador simulado; nenhum teste em aparelho físico)

`testes/rc28-visual.py`: **36 ok, 0 falhas**. Cobre:
- C1, C2 e C3, incluindo o mapa ainda com zoom;
- texto mínimo nas 7 abas e em Conquistas;
- alvos de toque;
- botões e o estado desativado;
- superfícies neutras;
- ícones de estrutura no estilo emoji, com as mensagens ainda com emoji;
- descanso compacto, com "antecipar treino" ainda funcionando;
- peso uma vez só;
- etiquetas do treino na musculação e na corrida;
- os 13 temas e as larguras de 320 e 412 px: sem rolagem lateral e sem erros.

Regressão completa: **851 verificações, 0 falhas**, mais a varredura do navegador sem problemas (`RESULTADOS-TESTES-RC28.txt`).

**Antes e depois:**
- `previa-rc28-antes-depois-emoji.png`: Início e Treinos no clássico, estilo emoji (o seu).
- `previa-rc28-antes-depois-linha.png`: Progresso e Perfil, estilo minimalista.
- `previa-rc28-temas.png`: Início nos 13 temas.

## O que ainda falta (próximos lotes, já aprovados)

- **B4:** Progresso, Histórico, Desafios/Conquistas e Biblioteca (a Biblioteca ainda tem a etiqueta "Academia" repetida em cada linha e filtros de 36 px).
- **B5:** Perfil, Assistente, Login/Cadastro, Admin, modais e avisos (um aviso por vez; ⚠️ da confirmação vira ícone de traço).
- **B6:**
  - ajuste fino de cada tema: ardósia, natal, ano novo e rubi ainda têm textos pequenos com contraste entre 3,1 e 4,4;
  - validação completa de antes e depois.

## Como validar no celular

1. Atualize o app (versão **2027 RC 28** no rodapé do Perfil).
2. **Zoom:** tente a pinça e o toque duplo em várias telas. Não deve dar zoom. Toque num campo de texto (login, peso): a tela não deve aumentar. No mapa de uma corrida com GPS, a pinça deve continuar funcionando.
3. **Progresso › Evolução:** arraste os filtros para o lado e escolha "Isometria".
4. **Meu plano** (corrida/caminhada) e **Perfil:** não deve aparecer "undefined".
5. **Treinos:** as etiquetas "min" e "exercícios" ficam no lugar dos 3 blocos, e os ícones de estrutura viram traço mesmo no estilo emoji.
6. **Início num dia de descanso:** o cartão compacto com os treinos em linha. O peso deve aparecer só uma vez.
7. Troque entre um tema claro e um escuro e confira a leitura.
