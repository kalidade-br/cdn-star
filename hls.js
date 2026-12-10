// Baixa o primeiro vídeo HLS (.m3u8) da página em 480p (ou o mais próximo),
// incluindo a faixa de áudio separada quando o site usa uma.
// Cole no console do navegador (F12) com o vídeo já carregado/tocando.
(async () => {
  const ALVO = 480;
  const CONCORRENCIA = 6;
  const TENTATIVAS = 3;

  const abs = (u, base) => new URL(u, base).href;
  const ehM3u8 = (u) => /\.m3u8(\?|#|$)/i.test(u);
  const attr = (linha, nome) => {
    const m = new RegExp(`${nome}=("([^"]*)"|[^,]*)`, 'i').exec(linha);
    return m ? (m[2] ?? m[1]) : undefined;
  };

  function acharM3u8() {
    const urls = [];
    document.querySelectorAll('video, source').forEach((el) => {
      const s = el.currentSrc || el.src;
      if (s && ehM3u8(s)) urls.push(s);
    });
    performance.getEntriesByType('resource').forEach((e) => {
      if (ehM3u8(e.name)) urls.push(e.name);
    });
    return urls[0];
  }

  async function buscar(url, tipo = 'text') {
    for (let t = 1; t <= TENTATIVAS; t++) {
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return tipo === 'text' ? r.text() : r.arrayBuffer();
      } catch (e) {
        if (t === TENTATIVAS) throw new Error(`Falha em ${url}: ${e.message}`);
        await new Promise((ok) => setTimeout(ok, 1000 * t));
      }
    }
  }

  // Playlist mestre: variantes de vídeo + faixas de áudio separadas
  function parseMestre(txt, base) {
    const linhas = txt.split(/\r?\n/);
    const variantes = [], audios = [];
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i];
      if (l.startsWith('#EXT-X-MEDIA') && attr(l, 'TYPE') === 'AUDIO' && attr(l, 'URI')) {
        audios.push({
          grupo: attr(l, 'GROUP-ID'),
          nome: attr(l, 'NAME') || attr(l, 'LANGUAGE') || 'audio',
          padrao: attr(l, 'DEFAULT') === 'YES',
          url: abs(attr(l, 'URI'), base),
        });
      } else if (l.startsWith('#EXT-X-STREAM-INF')) {
        const res = /RESOLUTION=(\d+)x(\d+)/i.exec(l);
        let j = i + 1;
        while (j < linhas.length && (!linhas[j].trim() || linhas[j].startsWith('#'))) j++;
        if (j < linhas.length) {
          variantes.push({
            altura: res ? +res[2] : 0,
            banda: +(attr(l, 'BANDWIDTH') || 0),
            grupoAudio: attr(l, 'AUDIO'),
            url: abs(linhas[j].trim(), base),
          });
        }
      }
    }
    return { variantes, audios };
  }

  const escolherVariante = (vs) => [...vs].sort((a, b) =>
    Math.abs(a.altura - ALVO) - Math.abs(b.altura - ALVO) ||
    a.altura - b.altura || b.banda - a.banda)[0];

  function escolherAudio(audios, grupo) {
    const doGrupo = audios.filter((a) => !grupo || a.grupo === grupo);
    const lista = doGrupo.length ? doGrupo : audios;
    return lista.find((a) => a.padrao) || lista[0];
  }

  function parseMidia(txt, base) {
    let seq = 0, chave = null, init = null;
    const segs = [];
    for (const bruta of txt.split(/\r?\n/)) {
      const l = bruta.trim();
      if (!l) continue;
      if (l.startsWith('#EXT-X-MEDIA-SEQUENCE:')) {
        seq = parseInt(l.split(':')[1], 10);
      } else if (l.startsWith('#EXT-X-KEY:')) {
        const metodo = attr(l, 'METHOD');
        if (metodo === 'NONE') chave = null;
        else if (metodo === 'AES-128') {
          chave = { uri: abs(attr(l, 'URI'), base), iv: (/IV=0x([0-9a-f]+)/i.exec(l) || [])[1] };
        } else throw new Error(`Criptografia "${metodo}" não suportada (provável DRM).`);
      } else if (l.startsWith('#EXT-X-MAP:')) {
        init = abs(attr(l, 'URI'), base);
      } else if (!l.startsWith('#')) {
        segs.push({ url: abs(l, base), chave, seq: seq + segs.length });
      }
    }
    return { segs, init, aoVivo: !/#EXT-X-ENDLIST/.test(txt) };
  }

  const cacheChaves = {};
  const obterChave = (uri) => (cacheChaves[uri] ??= buscar(uri, 'buffer')
    .then((b) => crypto.subtle.importKey('raw', b, 'AES-CBC', false, ['decrypt'])));

  function gerarIV(chave, seq) {
    const iv = new Uint8Array(16);
    if (chave.iv) {
      const h = chave.iv.padStart(32, '0');
      for (let i = 0; i < 16; i++) iv[i] = parseInt(h.substr(i * 2, 2), 16);
    } else new DataView(iv.buffer).setUint32(12, seq);
    return iv;
  }

  // Baixa uma playlist de mídia inteira e devolve { blob, ext }
  async function baixarPlaylist(url, rotulo, ehAudio) {
    const { segs, init, aoVivo } = parseMidia(await buscar(url), url);
    if (aoVivo) console.warn(`[${rotulo}] Transmissão ao vivo: só os segmentos atuais.`);
    console.log(`[${rotulo}] ${segs.length} segmentos...`);

    const partes = new Array(segs.length);
    let proximo = 0, feitos = 0;
    async function trabalhador() {
      while (proximo < segs.length) {
        const i = proximo++, s = segs[i];
        let buf = await buscar(s.url, 'buffer');
        if (s.chave) {
          buf = await crypto.subtle.decrypt(
            { name: 'AES-CBC', iv: gerarIV(s.chave, s.seq) }, await obterChave(s.chave.uri), buf);
        }
        partes[i] = buf;
        if (++feitos % 10 === 0 || feitos === segs.length) {
          console.log(`[${rotulo}] ${feitos}/${segs.length} (${Math.round(feitos / segs.length * 100)}%)`);
        }
      }
    }
    await Promise.all(Array.from({ length: CONCORRENCIA }, trabalhador));
    if (init) partes.unshift(await buscar(init, 'buffer'));

    const primeiro = segs[0]?.url.split('?')[0].toLowerCase() || '';
    const ext = init ? (ehAudio ? 'm4a' : 'mp4') : primeiro.endsWith('.aac') ? 'aac' : 'ts';
    return { blob: new Blob(partes), ext };
  }

  function salvar(blob, nome) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // --- Execução ---
  const inicial = acharM3u8();
  if (!inicial) return console.error('Nenhum .m3u8 encontrado. Dê play no vídeo e rode de novo.');
  console.log('HLS encontrado:', inicial);

  let urlVideo = inicial, urlAudio = null;
  const txt = await buscar(inicial);
  if (txt.includes('#EXT-X-STREAM-INF')) {
    const { variantes, audios } = parseMestre(txt, inicial);
    const v = escolherVariante(variantes);
    urlVideo = v.url;
    console.log(`Vídeo: ${v.altura || '?'}p`);
    if (audios.length) {
      const a = escolherAudio(audios, v.grupoAudio);
      urlAudio = a.url;
      console.log(`Áudio separado: ${a.nome}`);
    }
  } else {
    console.warn('Playlist sem variantes — baixando a única qualidade disponível.');
  }

  const base = (document.title || 'video').replace(/[\\/:*?"<>|]/g, '_').trim();
  const [video, audio] = await Promise.all([
    baixarPlaylist(urlVideo, 'vídeo', false),
    urlAudio ? baixarPlaylist(urlAudio, 'áudio', true) : null,
  ]);

  // Junta vídeo + áudio num MP4 dentro do navegador (ffmpeg.wasm, sem recodificar)
  async function carregarScript(src) {
    await new Promise((ok, erro) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = ok;
      el.onerror = () => erro(new Error('O site bloqueou o carregamento do ffmpeg.wasm'));
      document.head.appendChild(el);
    });
  }

  async function juntar(video, audio) {
    if (!window.FFmpeg) {
      await carregarScript('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js');
    }
    const ffmpeg = FFmpeg.createFFmpeg({
      corePath: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core-st@0.11.1/dist/ffmpeg-core.js',
      mainName: 'main', // versão single-thread: funciona sem SharedArrayBuffer
      log: false,
    });
    console.log('Carregando ffmpeg.wasm (~25 MB, só na primeira vez)...');
    await ffmpeg.load();
    ffmpeg.setProgress(({ ratio }) => {
      if (ratio > 0 && ratio <= 1) console.log(`[juntando] ${Math.round(ratio * 100)}%`);
    });

    const entV = `v.${video.ext}`, entA = `a.${audio.ext}`;
    ffmpeg.FS('writeFile', entV, new Uint8Array(await video.blob.arrayBuffer()));
    ffmpeg.FS('writeFile', entA, new Uint8Array(await audio.blob.arrayBuffer()));
    await ffmpeg.run('-i', entV, '-i', entA, '-map', '0:v:0', '-map', '1:a:0',
      '-c', 'copy', '-bsf:a', 'aac_adtstoasc', '-movflags', '+faststart', 'saida.mp4');
    const dados = ffmpeg.FS('readFile', 'saida.mp4');
    try { ffmpeg.exit(); } catch {}
    if (!dados.length) throw new Error('ffmpeg não gerou o arquivo');
    return new Blob([dados.buffer], { type: 'video/mp4' });
  }

  if (!audio) {
    salvar(video.blob, `${base}_480p.${video.ext}`);
    return console.log('Concluído! (o áudio já estava dentro do vídeo)');
  }

  try {
    const mp4 = await juntar(video, audio);
    salvar(mp4, `${base}_480p.mp4`);
    console.log(`%cConcluído! Vídeo com áudio: ${(mp4.size / 1048576).toFixed(1)} MB`, 'font-weight:bold');
  } catch (e) {
    // Plano B: se o site bloquear o ffmpeg.wasm, salva separado
    console.warn(`Não deu para juntar no navegador (${e.message}). Salvando separado.`);
    const nomeVideo = `${base}_480p.${video.ext}`, nomeAudio = `${base}_audio.${audio.ext}`;
    salvar(video.blob, nomeVideo);
    setTimeout(() => salvar(audio.blob, nomeAudio), 800);
    console.log(`ffmpeg -i "${nomeVideo}" -i "${nomeAudio}" -map 0:v -map 1:a -c copy "${base}.mp4"`);
  }
})();
