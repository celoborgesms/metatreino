// =====================================================================
// RC 36.62 — MONTADOR DE VÍDEO (retrospectiva e conquista especial). Teste: testes/ia/rc3662_video.py
//  O gravador do navegador (MediaRecorder) faz um MP4 em pedaços, sem a duração total: a galeria do Android mostrava só os 3,5 s do primeiro pedaço.
//  E gravava em tempo real: cada engasgo do celular ia para o vídeo. Aqui cada quadro é desenhado, codificado (WebCodecs) e guardado num MP4 comum,
//  com a duração no começo do arquivo. São sempre 30 quadros por segundo, com som em AAC quando o aparelho sabe fazer.
//  Sem WebCodecs, continua o gravador antigo, sem som.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const FPS = 30, V = ['avc1.640028', 'avc1.4d0028', 'avc1.42002a', 'avc1.42e028']; let lib = null, sabe = null;
  const pegaLib = () => lib || (lib = new Promise((ok, no) => { if(window.Mp4Muxer) return ok(window.Mp4Muxer); const s = document.createElement('script'); s.src = './mp4-muxer.min.js?v=' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : '1'); s.onload = () => ok(window.Mp4Muxer); s.onerror = () => { lib = null; s.remove(); no(new Error('sem a peça do vídeo')); }; document.head.appendChild(s); }));
  // o que este aparelho faz: { v: configuração de vídeo, a: configuração de som ou null }, ou null
  const pode = () => sabe || (sabe = (async () => { if(!window.VideoEncoder || !window.VideoFrame) return null; let v = null, a = null;
    for(const codec of V){ const c = { codec, width:1080, height:1920, bitrate:6e6, framerate:FPS, avc:{ format:'avc' } }; try{ if((await VideoEncoder.isConfigSupported(c)).supported){ v = c; break; } }catch(e){} } if(!v) return null;
    if(window.AudioEncoder && window.AudioData) for(const codec of ['mp4a.40.2', 'opus']){ const c = { codec, sampleRate:48000, numberOfChannels:2, bitrate:160000 }; try{ if((await AudioEncoder.isConfigSupported(c)).supported){ a = c; break; } }catch(e){} }
    return { v, a }; })());
  const respira = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  // o = { dur, desenha(g, W, H, t), som: AudioBuffer 48 kHz ou null, anda(0..1), ctl: { off } }
  async function cria(o){
    const p = await pode(); if(!p) throw new Error('sem WebCodecs'); const M = await pegaLib(), W = 1080, H = 1920, N = Math.round(o.dur*FPS), ctl = o.ctl || {}, som = o.som && p.a ? o.som : null; let erro = null; const falha = e => { erro = erro || e; };
    const alvo = new M.ArrayBufferTarget(), mux = new M.Muxer({ target:alvo, fastStart:'in-memory', firstTimestampBehavior:'offset', video:{ codec:'avc', width:W, height:H, frameRate:FPS }, audio:som ? { codec:p.a.codec === 'opus' ? 'opus' : 'aac', sampleRate:48000, numberOfChannels:2 } : undefined });
    const ve = new VideoEncoder({ output:(c, m) => { try{ mux.addVideoChunk(c, m); }catch(e){ falha(e); } }, error:falha }); ve.configure(p.v); let ae = null; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { alpha:false });
    try{
      if(som){ ae = new AudioEncoder({ output:(c, m) => { try{ mux.addAudioChunk(c, m); }catch(e){ falha(e); } }, error:falha }); ae.configure(p.a); const L = som.getChannelData(0), R = som.numberOfChannels > 1 ? som.getChannelData(1) : L, T = Math.min(som.length, Math.round(o.dur*48000)), Q = 4800; for(let i = 0; i < T && !erro; i += Q){ const n = Math.min(Q, T - i), d = new Float32Array(n*2); d.set(L.subarray(i, i + n), 0); d.set(R.subarray(i, i + n), n); const a = new AudioData({ format:'f32-planar', sampleRate:48000, numberOfFrames:n, numberOfChannels:2, timestamp:Math.round(i/48000*1e6), data:d }); ae.encode(a); a.close(); } }
      for(let i = 0; i < N; i++){ if(erro) throw erro; if(ctl.off) return null; o.desenha(g, W, H, i/FPS); const f = new VideoFrame(cv, { timestamp:Math.round(i*1e6/FPS), duration:Math.round(1e6/FPS) }); ve.encode(f, { keyFrame:i % 60 === 0 }); f.close(); if(o.anda) o.anda((i + 1)/N*.97);
        if(i % 3 === 0) await respira(); while(ve.encodeQueueSize > 6 && !erro && !ctl.off) await new Promise(r => setTimeout(r, 6)); }
      await ve.flush(); if(ae) await ae.flush(); if(erro) throw erro; if(ctl.off) return null; mux.finalize(); if(o.anda) o.anda(1); return { blob:new Blob([alvo.buffer], { type:'video/mp4' }), ext:'mp4', som:!!som };
    } finally { [ve, ae].forEach(e => { try{ e && e.state !== 'closed' && e.close(); }catch(x){} }); cv.width = cv.height = 0; } }
  window.mt62Video = { pode, cria };

  // ---------- conquista especial: mesmo montador, com a escolha do som ----------
  if(typeof saGravarVideo === 'function'){ const antigo = saGravarVideo; window.saGravarVideo = saGravarVideo = async function(sa, anda){ const p = await pode().catch(() => null); if(!p) return antigo.apply(this, arguments);
      const dados = Object.assign({}, sa, { nome:saNome(sa) }), c = document.getElementById('mt62-somc'), quer = !!(c && c.checked), som = quer && p.a && window.mt62Som ? await mt62Som.final().catch(() => null) : null; if(typeof mt62PreparaFim === 'function') await mt62PreparaFim(dados);
      for(const q of som ? [som, null] : [null]) try{ return await cria({ dur:SA_DUR + .5, desenha:(g, W, H, t) => saFrame(g, W, H, t, dados), som:q, anda }); }catch(e){ console.log('vídeo:', e); } return antigo.apply(this, arguments); }; }
  ['openMinhaConquistaShare', 'openSpecialShare'].forEach(f => { if(typeof window[f] === 'function' && typeof mtGancho === 'function') mtGancho(f, { depois(){ pode().then(p => { const b = document.querySelector('#sa-vid-minha,#sa-vid-btn'); if(!b || document.getElementById('mt62-somc') || !p || !p.a || !window.mt62Som) return; b.insertAdjacentHTML('beforebegin', '<div role="radiogroup" aria-label="Som do vídeo" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">' + [['mt62-somn', 'Sem som', 1], ['mt62-somc', 'Com som', 0]].map(q => `<label class="btn btn-ghost" style="display:flex;align-items:center;justify-content:center;gap:9px;min-height:46px;margin:0;text-transform:none"><input type="radio" name="mt62-som" id="${q[0]}"${q[2] ? ' checked' : ''} style="width:20px;height:20px;margin:0;accent-color:var(--primary)">${q[1]}</label>`).join('') + '</div>'); }).catch(() => {}); } }); });
})();
