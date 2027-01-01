// RC 36.24 — simula a parte de ENTRADA e de ADMINISTRADOR das regras de /familias (não é o emulador oficial do Firebase).
const assert = require('assert'); let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const chaves = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])), so = (l, p) => l.every(x => p.includes(x));
function valido(d){ return (!('conviteAberto' in d) || typeof d.conviteAberto === 'boolean') && (!('codigoConvite' in d) || /^[A-Z2-9]{6}$/.test(d.codigoConvite)) && (!('conviteUsado' in d) || /^[A-Z2-9]{6}-.{1,128}$/.test(d.conviteUsado)); }
function entra(r, d, uid){ return d.membros.length <= 6 && valido(d) && !r.membros.includes(uid) && r.conviteAberto !== false && (!('codigoConvite' in r) || (d.conviteUsado || '') === r.codigoConvite + '-' + uid)
  && r.membros.every(m => d.membros.includes(m)) && d.membros.length === r.membros.length + 1 && d.membros.includes(uid) && so(chaves(r, d), ['membros', 'nomes', 'perfis', 'conviteUsado']) && so(chaves(r.nomes, d.nomes), [uid]); }
function adm(r, d, uid){ return valido(d) && r.dono === uid && so(chaves(r, d), ['config','cardapio','registro','dono','membros','nomes','perfis','v','conviteAberto','codigoConvite','conviteUsado']) && d.membros.every(m => r.membros.includes(m)) && d.membros.includes(d.dono); }
const g0 = { membros:['adm'], dono:'adm', nomes:{ adm:'A' } }, junta = (g, u, seg) => Object.assign({}, g, { membros:[...g.membros, u], nomes:Object.assign({}, g.nomes, { [u]:u }) }, seg ? { conviteUsado:seg + '-' + u } : {});
ok(entra(g0, junta(g0, 'bia'), 'bia'), 'grupo antigo, sem código novo: entra como hoje');
const g1 = Object.assign({}, g0, { codigoConvite:'AAAAAA', conviteAberto:true }); ok(adm(g0, g1, 'adm'), 'administrador gera código'); ok(!adm(g0, g1, 'bia'), 'outra pessoa não gera');
ok(!entra(g1, junta(g1, 'bia'), 'bia'), 'código antigo (só do grupo) não entra mais'); ok(entra(g1, junta(g1, 'bia', 'AAAAAA'), 'bia'), 'código novo entra');
const g2 = junta(g1, 'bia', 'AAAAAA'); ok(!entra(g2, junta(g2, 'caio'), 'caio'), 'A FALHA: depois que alguém entrou, o código antigo continua sem valer'); ok(entra(g2, junta(g2, 'caio', 'AAAAAA'), 'caio'), 'com o código certo, entra');
ok(!entra(g2, Object.assign(junta(g2, 'caio'), { conviteUsado:'AAAAAA-bia' }), 'caio'), 'não dá para usar o convite de outra conta');
const g3 = Object.assign({}, g2, { codigoConvite:'BBBBBB' }); ok(adm(g2, g3, 'adm') && !entra(g3, junta(g3, 'caio', 'AAAAAA'), 'caio') && entra(g3, junta(g3, 'caio', 'BBBBBB'), 'caio'), 'renovar invalida o anterior');
const g4 = Object.assign({}, g3, { conviteAberto:false }); ok(adm(g3, g4, 'adm') && !entra(g4, junta(g4, 'caio', 'BBBBBB'), 'caio'), 'convite fechado: ninguém entra');
const cheio = Object.assign({}, g3, { membros:['adm','b','c','d','e','f'] }); ok(!entra(cheio, junta(cheio, 'g', 'BBBBBB'), 'g'), 'limite de 6');
console.log('rc3624-convite: ' + n + ' ok');
