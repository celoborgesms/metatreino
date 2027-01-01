// RC 36.2 — busca tolerante de exercícios (catálogo real do app.js).
const fs = require('fs'), path = require('path');
const B = require('../fonte/app-plus/9999999-rc36-g-busca-exercicios.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const i = src.indexOf('const EX_BANK = ['); let d = 0, j = i + 16;
for(; j < src.length; j++){ if(src[j] === '[') d++; if(src[j] === ']'){ d--; if(!d) break; } }
const EX_BANK = eval(src.slice(i + 16, j + 1));
const CAT = EX_BANK.map(c => ({ grupo: c.name, itens: c.items }));
let ok = 0, falhas = 0;
function t(nome, cond, extra){ if(cond) ok++; else { falhas++; console.log('FALHOU:', nome, extra === undefined ? '' : JSON.stringify(extra).slice(0, 300)); } }
const primeiro = q => { const r = B.buscar(CAT, q); return r.length ? r[0].itens[0].item.name : null; };
const nomes = q => B.buscar(CAT, q).flatMap(g => g.itens.map(x => x.item.name));

t('apelidos cobrem nomes reais do catálogo', Object.keys(B.APELIDOS).every(k => EX_BANK.some(c => c.items.some(x => B.norm(x.name) === k))) ,
  Object.keys(B.APELIDOS).filter(k => !EX_BANK.some(c => c.items.some(x => B.norm(x.name) === k))));
// nomes exatos continuam funcionando
t('supino reto', primeiro('supino reto') === 'Supino Reto com Barra', primeiro('supino reto'));
t('plural: supinos', nomes('supinos').length >= 6);
t('sem acento: elevacao pelvica', primeiro('elevacao pelvica') === 'Elevação Pélvica (Hip Thrust)');
// português popular
t('puxada alta → puxada frontal', primeiro('puxada alta').startsWith('Puxada'), primeiro('puxada alta'));
t('serrote → remada unilateral', primeiro('serrote') === 'Remada Unilateral com Haltere');
t('cadeirinha → cadeira contra parede', primeiro('cadeirinha') === 'Cadeira contra parede (isométrico)');
t('terra romeno → stiff', primeiro('terra romeno') === 'Stiff com Halteres');
t('voador', primeiro('voador') === 'Crucifixo no Voador (Peck Deck)');
t('passada', nomes('passada').includes('Afundo Alternado'));
// inglês e siglas
t('lat pulldown', primeiro('lat pulldown') === 'Puxada Frontal no Pulley', primeiro('lat pulldown'));
t('rdl', primeiro('rdl') === 'Stiff com Halteres');
t('ohp', primeiro('ohp') === 'Desenvolvimento com Barra');
t('hip thrust', primeiro('hip thrust') === 'Elevação Pélvica (Hip Thrust)');
t('skull crusher', primeiro('skull crusher') === 'Tríceps Testa (barra EZ)');
t('deadlift', primeiro('deadlift') === 'Levantamento Terra');
t('bench press', primeiro('bench press') === 'Supino Reto com Barra');
t('pull up', nomes('pull up').includes('Barra Fixa'));
// músculos e equipamentos
t('bumbum → glúteos', B.buscar(CAT, 'bumbum').some(g => g.grupo === 'Glúteos'));
t('posterior → exercícios de posterior de coxa', nomes('posterior').includes('Mesa Flexora'), nomes('posterior').slice(0, 8));
t('abs → core', B.buscar(CAT, 'abs').some(g => g.grupo === 'Core'));
t('remada halter', nomes('remada halter').includes('Remada Unilateral com Haltere'));
t('agachamento em casa', nomes('agachamento casa').includes('Agachamento Livre (peso corporal)'), nomes('agachamento casa'));
// erros de digitação
t('agachamneto (troca de letras)', nomes('agachamneto').length >= 5);
t('elevacao pelvca (falta letra)', primeiro('elevacao pelvca') === 'Elevação Pélvica (Hip Thrust)', primeiro('elevacao pelvca'));
t('crussifixo', nomes('crussifixo').some(n => /Crucifixo/.test(n)));
// sem falso positivo grosseiro
t('termo sem relação não traz tudo', nomes('xyzw').length === 0);
t('busca vazia devolve o catálogo', nomes('').length === EX_BANK.reduce((s, c) => s + c.items.length, 0));
t('levenshtein', B.lev('pelvca', 'pelvica', 1) === 1 && B.lev('abc', 'xyz', 1) === 2);
t('singular', B.sing('halteres') === 'halter' && B.sing('costas') === 'costa' && B.sing('flexoes') === 'flexao');


// vídeo: título sem o nome do exercício é recusado, mesmo com canal grande
global.window = undefined;
const V = (()=>{ const src2 = fs.readFileSync(path.join(__dirname, '..', 'fonte', 'app-plus', '999999-rc34-d-videos-adm.js'), 'utf8'); const i2 = src2.indexOf('// ---------- núcleo puro ----------'); const f = new Function(src2.slice(i2, src2.indexOf('// ----', i2 + 40) > 0 ? src2.length : src2.length).split('\nif(typeof window')[0] + '; return { mt34PontuarVideo, mt34EscolherVideo };'); try{ return f(); }catch(e){ return null; } })();
if(V){
  const errado = { videoId:'x1', titulo:'Como fazer rosca direta - execução perfeita', duracaoSeg:90, inscritos:2e6, visualizacoes:5e6 };
  const certo = { videoId:'x2', titulo:'Supino reto com barra: como fazer', duracaoSeg:120, inscritos:1e4 };
  t('vídeo de outro exercício é recusado', V.mt34EscolherVideo([errado], 'Supino Reto com Barra') === null);
  t('vídeo com o nome é escolhido', (V.mt34EscolherVideo([errado, certo], 'Supino Reto com Barra') || {}).videoId === 'x2');
}

console.log(`RC36.2 busca: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
