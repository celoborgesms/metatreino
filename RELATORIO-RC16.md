# Relatório 2027 RC 16 — Ano Novo

Base: RC 15.

## Temporadas (parte 87 e `index.html`)
- `temporadaAtual(d)` → `'natal'` (1º/11 a 26/12), `'anonovo'` (27/12 a 2/1) ou `null`, pelo fuso America/Sao_Paulo.
- `natalTemporada` e `anoNovoTemporada` são derivadas dela. Também foram criadas `temaSazonal(k)` e `temaVisivel(k)`, que mostra só o tema da temporada vigente.
- **Família sazonal:**
  - `applyTheme` e `currentTheme` trocam qualquer tema de temporada pelo da temporada vigente;
  - fora das temporadas, usam `temaForaNatal()`, o tema de antes.
  - Em `setTheme`, um tema de temporada fora do período não é aceito e mostra um aviso.
- **Parte 89:** `temaPadraoApp()` usa `temporadaAtual()`, e `mtAnimacoesConfere` liga `mt-anim-anonovo` no tema Ano Novo.
- **Parte 36:** os textos do plano Básico citam o tema da temporada vigente.
- **`index.html`:** o script inicial calcula a temporada e abre direto no tema certo. Também ganhou as variáveis `[data-theme="anonovo"]` e os ajustes de identidade.

## Ano Novo (parte 90, nova)
- **`CENA.fogos`:** virou um grupo `.c-fogo` com 8 raios e 8 pontos, em 3 cores do tema (primary, prep e pink), com atraso diferente para cada fogo.
- **`_anoNovoCena()`:**
  - estrelas à noite, 3 fogos, serra baixa e chão, sem a montanha e a bandeira, para dar espaço;
  - mensagem `FELIZ ANO NOVO` e o ano (`anoDaVirada()`) alinhados à direita.
- **Quando a cena aparece:** no tema Ano Novo, durante a temporada, e em todos os temas em 31/12 e 1º/1 (`data-anonovo`). Aniversário e prova continuam tendo prioridade.
- **`#anonovo-orn`:** brilhos no alto das outras abas, no lugar do fio de luzes do Natal.
- **Animações:**
  - `anFogo` (escala e opacidade, 3,3 s) e `anBrilho`;
  - ligadas no tema Ano Novo para todos os planos, e com `mt-anim-clima` (Premium) nos outros temas;
  - mesma pausa e "reduzir movimento" da parte 89.

## Testes (navegador simulado)
- `rc16-ano-novo.py`: 23 ok. Cobre:
  - datas das temporadas e o ano da mensagem;
  - sequência do tema padrão;
  - Natal escolhido passando ao Ano Novo;
  - Ardósia mantida;
  - Ano Novo gratuito;
  - fogos e mensagem sem cruzar o texto (360 e 412 px);
  - brilhos nas outras abas;
  - 31/12 em Ardósia (Básico parado, Premium animado);
  - contraste;
  - abrir sem piscar;
  - "reduzir movimento".
- **Testes antigos ajustados às datas novas:**
  - `rc12-temas.py` (23 ok) e `rc13-natal-animacoes.py` (44 ok): o Natal vai até 26/12, e o "depois da temporada" passou a ser 3/1;
  - `acabamento.py` (32 ok): a lista de temas mostra só o tema de temporada vigente.
- **Regressão:**
  - RC 4 a 12; beta39, 46, 51, 54, 55 e 58;
  - dois-aparelhos (RC 12, RC 13 e o antigo); regras; sincronização.
  - Todas ok.
- `rc3`: a mesma falha antiga do "tema da conta A".
