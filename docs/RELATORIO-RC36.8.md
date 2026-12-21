# Relatório — MetaTreino 2027 RC 36.8

Base: RC 36.7 (Etapa C), preservada em `backup-rc36.7.zip`. Etapa D **não** foi iniciada.

## O que mudou
| Pedido | Arquivo | Como ficou |
|---|---|---|
| Notificação repetida em "Para você" e "Notificações" | `9999999-rc36-b-notificacoes.js` | Fatos do assistente (pausa, falta, frequência, proposta, retomada) não entram mais no registro de notificações; os já salvos são removidos na primeira atualização. Selo do sino = notificações não lidas + cartões novos de "Para você", sem contar duas vezes. |
| Arrastar para limpar / Limpar tudo | idem | Arrastar na horizontal (limiar 35% da largura; rolagem vertical continua normal) ou botão ×; "Limpar tudo" com confirmação. Itens limpos ficam em `state.notifApagados` (chave → data, 46 dias) para não voltarem. Limpar uma conquista marca a conquista como vista. |
| Sono minuto a minuto, mais rápido | `9999999-rc36-f-recuperacao-telas.js` | Um controle "Tempo dormindo" (0–16 h) e um "Tempo acordado no meio da noite" (0–4 h): − / + = 1 min; segurar acelera 1 → 5 → 15 min; barra de 5 em 5 min; tocar no número abre campo para digitar (7:20, 7h20, 7h, 6.5h, 25 min). Teclado e leitor de tela: Enter/Espaço = 1 min. |
| Piscada ao mudar minuto, hora ou dia | idem | O check-in agora remenda o HTML existente (só atributos, textos e nós que mudaram); a janela não é recriada nem reanimada. Rolagem preservada. |
| "Ainda não disponível nesta versão" | `docs/COMO-LIGAR-A-IA.md` | Não é defeito: falta publicar o servidor e colocar o endereço no app. Guia passo a passo para leigos (Windows). |

## Testes
- Node (lógica do app): 28 arquivos, todos sem falhas.
- Servidor da IA: 30/30.
- Ponta a ponta da IA: 62/62.
- Regressão de telas: 270 telas (27 × 2 contas × 5 larguras), 0 problemas.
- /conheca: 33/33. Recarga offline: ok (cache `metatreino-2027-rc.36.8`).
- Sondas específicas: segurar "+" por 2,6 s levou de 7 h 30 a 9 h 15; barra e digitar corretos; troca de dia sem nenhum nó removido nem a janela recriada; avisos do assistente fora de Notificações e ainda em "Para você"; arrastar, × e "Limpar tudo" sem volta após nova atualização.

## Limitações
- Gesto de arrastar e "segurar para acelerar" testados com eventos simulados; vale conferir num Android real.
- "Digitar" usa a caixa de texto do próprio navegador (simples e acessível).
