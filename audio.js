// Âm thanh tổng hợp bằng Web Audio (không cần file âm thanh) + giọng đọc dẫn truyện.
(function () {
  let ctx = null, master, sfxBus, ambBus, voiceBus, noiseBuf, rainBuf;
  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  // ---------- giọng thu sẵn (file mp3 trong audio/<vụ án>/) ----------
  let voiceBase = null, manifest = {}, curSrc = null, filesOnly = false, manifestReady = Promise.resolve(); const bufCache = {};
  // filesOnly: vụ chỉ dùng giọng thu sẵn; câu chưa có file thì bỏ qua, không đọc bằng giọng máy
  function setCase(caseId, onlyFiles) {
    voiceBase = "audio/" + caseId + "/"; filesOnly = !!onlyFiles;
    manifestReady = fetch(voiceBase + "manifest.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).then((m) => { manifest = m || {}; }).catch(() => {});
    // hiệu ứng + nhạc nền bằng file thật (audio/<vụ>/fx.json); vụ không có file này giữ âm thanh tự tạo
    fetch(voiceBase + "fx.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((m) => {
      if (!m) return; fx = { sfx: m.sfx || {}, amb: m.amb || {}, voice: m.voice || {}, v: m.v || "1", voiceSpeed: !!m.voiceSpeed };
      if (ctx) preloadFx();
      if (ctx && amb.name && fx.amb[amb.name]) { const n = amb.name; amb.name = null; setAmbience(n); } // đang phát nền tự tạo: chuyển sang file
    }).catch(() => {});
  }

  // ---------- hiệu ứng / nhạc nền bằng file (audio/<vụ>/fx/*.mp3) ----------
  // fx.sfx[tên] = { p: [{ f, at, vol, off, dur, rate }], amb }: ghép nhiều file theo thời điểm (giây); amb: đổi nền kèm theo
  // fx.amb[tên] = [{ f, vol, xf } | { drip: [f…], every, chance, vol }]: các lớp lặp vô hạn, nối vòng bằng chồng mờ xf giây
  let fx = null; const fxCache = {}; let ambCache = {};
  const fxUrl = (f) => voiceBase + "fx/" + f + ".mp3?v=" + fx.v;
  function loadFx(f, cache) {
    cache = cache || fxCache;
    if (!cache[f]) cache[f] = fetch(fxUrl(f)).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((ab) => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no))).catch((e) => { delete cache[f]; throw e; });
    return cache[f];
  }
  function preloadFx() { Object.values(fx.sfx).forEach((e) => (e.p || []).forEach((p) => loadFx(p.f).catch(() => {}))); }
  function playFx(e) {
    const t0 = now();
    (e.p || []).forEach((p) => loadFx(p.f).then((buf) => {
      const t = Math.max(now(), t0 + (p.at || 0)), off = p.off || 0, dur = Math.min(p.dur || buf.duration, buf.duration - off);
      const s = ctx.createBufferSource(), g = gain(p.vol == null ? 1 : p.vol); s.buffer = buf; if (p.rate) s.playbackRate.value = p.rate;
      s.connect(g); g.connect(sfxBus);
      if (p.dur) { const fo = Math.min(0.6, dur / 3); g.gain.setValueAtTime(g.gain.value, t + dur - fo); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
      s.start(t, off, dur + 0.05);
    }).catch(() => {}));
    if (e.amb) setAmbience(e.amb);
  }
  // một lớp nền lặp: mỗi vòng chồng mờ với vòng sau xf giây nên không nghe chỗ nối
  function loopLayer(L, name) {
    const g = gain(0); g.connect(ambBus); amb.nodes.push(g);
    loadFx(L.f, ambCache).then((buf) => {
      if (amb.name !== name) return;
      g.gain.setTargetAtTime(L.vol == null ? 1 : L.vol, now(), 1.2);
      const xf = Math.min(L.xf == null ? 3 : L.xf, buf.duration / 4);
      const one = (when, first) => {
        if (amb.name !== name) return;
        const s = ctx.createBufferSource(), sg = gain(first ? 1 : 0); s.buffer = buf; s.connect(sg); sg.connect(g);
        const end = when + buf.duration;
        if (!first) { sg.gain.setValueAtTime(0.0001, when); sg.gain.linearRampToValueAtTime(1, when + xf); }
        sg.gain.setValueAtTime(1, end - xf); sg.gain.linearRampToValueAtTime(0.0001, end);
        s.start(when); s.stop(end + 0.05); amb.nodes.push(s);
        amb.timers.push(setTimeout(() => one(end - xf), Math.max(0, (end - xf - now() - 1.5) * 1000)));
      };
      one(now() + 0.05, true);
    }).catch(() => {});
  }
  // giọt nước / tiếng lẻ phát ngẫu nhiên
  function sprinkle(L) {
    amb.timers.push(setInterval(() => {
      if (Math.random() > (L.chance == null ? 0.5 : L.chance)) return;
      const f = L.drip[Math.floor(Math.random() * L.drip.length)];
      loadFx(f).then((buf) => {
        const s = ctx.createBufferSource(), g = gain((L.vol || 0.3) * (0.6 + Math.random() * 0.4)); s.buffer = buf;
        s.playbackRate.value = 0.85 + Math.random() * 0.3; s.connect(g); g.connect(ambBus); s.start();
      }).catch(() => {});
    }, (L.every || 5) * 1000));
  }
  function setAmbienceFx(name) {
    const keep = {}; fx.amb[name].forEach((L) => { if (L.f && ambCache[L.f]) keep[L.f] = ambCache[L.f]; });
    ambCache = keep; // chỉ giữ nhạc của cảnh đang phát cho nhẹ máy (iPhone)
    fx.amb[name].forEach((L) => (L.drip ? sprinkle(L) : loopLayer(L, name)));
  }
  const hasFile = (id) => !!(id && manifest[id]);
  function loadBuf(id) {
    if (!bufCache[id]) bufCache[id] = fetch(voiceBase + id + ".mp3?v=" + manifest[id]).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((ab) => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no))).catch((e) => { delete bufCache[id]; throw e; });
    return bufCache[id];
  }
  function preload(ids) { init(); if (ctx) ids.filter(hasFile).forEach((id) => loadBuf(id).catch(() => {})); }
  // giọng phát qua loa âm trần (vd. băng ghi âm của "V."): cắt trầm, cắt bổng, hơi rè
  let speakerIn = null;
  function speakerChain() {
    if (speakerIn) return speakerIn;
    const hp = filt("highpass", 320, 0.7), lp = filt("lowpass", 3400, 0.9), mid = filt("peaking", 1500);
    mid.gain.value = 5; mid.Q.value = 0.8;
    const sh = ctx.createWaveShaper(), n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
    sh.curve = curve;
    const g = gain(0.85);
    hp.connect(mid); mid.connect(sh); sh.connect(lp); lp.connect(g); g.connect(voiceBus);
    return (speakerIn = hp);
  }
  // Đổi tốc độ giọng mp3 mà không đổi độ cao giọng (WSOLA): cắt thành khung 40 ms chồng nhau,
  // mỗi khung dịch nhẹ (±10 ms) cho khớp sóng với khung trước nên không nghe tiếng rè, tiếng vọng.
  const stretchCache = {};
  function stretch(buf, r) {
    const sr = buf.sampleRate, W = Math.round(sr * 0.04) & ~1, Hs = W / 2, D = Math.round(sr * 0.01);
    const len = buf.length, outLen = Math.floor(len / r), C = buf.numberOfChannels;
    const out = ctx.createBuffer(C, outLen, sr), x0 = buf.getChannelData(0);
    const win = new Float32Array(W); for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W);
    const outs = [], ins = []; for (let c = 0; c < C; c++) { outs.push(out.getChannelData(c)); ins.push(buf.getChannelData(c)); }
    let prev = 0;
    for (let k = 0, o = 0; o < outLen; k++, o += Hs) {
      let best = Math.min(Math.round(k * Hs * r), Math.max(0, len - W));
      if (k > 0) {
        const nat = prev + Hs, target = best; let bestScore = -Infinity;
        for (let d = -D; d <= D; d += 3) {
          const c = target + d; if (c < 0 || c + W > len || nat + W > len) continue;
          let sc = 0; for (let i = 0; i < W; i += 8) sc += x0[c + i] * x0[nat + i];
          if (sc > bestScore) { bestScore = sc; best = c; }
        }
      }
      for (let c = 0; c < C; c++) { const a = ins[c], b = outs[c]; for (let i = 0; i < W && o + i < outLen && best + i < len; i++) b[o + i] += a[best + i] * win[i]; }
      prev = best;
    }
    return out;
  }
  function voiceBuf(id, buf) {
    const r = fx && fx.voiceSpeed ? settings.rate : 1; // vụ có fx.json { voiceSpeed: true }: thanh "Tốc độ đọc" áp cho cả giọng mp3
    if (Math.abs(r - 1) < 0.01) return buf;
    const k = id + "@" + r;
    if (!stretchCache[k]) { Object.keys(stretchCache).forEach((x) => { if (!x.startsWith(id + "@")) return; delete stretchCache[x]; }); stretchCache[k] = stretch(buf, r); }
    return stretchCache[k];
  }
  function playFile(id, opts) {
    return loadBuf(id).then((buf0) => new Promise((resolve) => {
      const buf = voiceBuf(id, buf0);
      if (curSrc) try { curSrc.stop(); } catch (e) {}
      const fxName = fx && opts && opts.voice && fx.voice[opts.voice]; // vụ có fx.json: { voice: { old: "speaker" } }
      const s = ctx.createBufferSource(); s.buffer = buf; s.connect(fxName === "speaker" ? speakerChain() : voiceBus); curSrc = s;
      ambBus.gain.setTargetAtTime(ambLevel() * 0.33, now(), 0.3); // hạ âm nền khi có lời
      s.onended = () => { if (curSrc === s) { curSrc = null; ambBus.gain.setTargetAtTime(ambLevel(), now(), 0.8); } resolve(); };
      s.start();
    }));
  }
  const amb = { name: null, nodes: [], timers: [] };
  const settings = { volume: 0.8, voice: true, rate: 1.25, amb: 0.6, muted: false };
  const ambLevel = () => 0.55 * settings.amb;
  try { Object.assign(settings, JSON.parse(localStorage.getItem("kbs-audio") || "{}")); } catch (e) {}
  if (settings.rv !== 2) { settings.rate = 1.25; settings.rv = 2; save(); } // tốc độ đọc mặc định mới: máy đã lưu mức cũ cũng chuyển sang 1,25

  function save() { try { localStorage.setItem("kbs-audio", JSON.stringify(settings)); } catch (e) {} }

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = settings.muted ? 0 : settings.volume;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = ambLevel(); ambBus.connect(master);
    // giọng thu sẵn: thêm chút vang phòng gỗ cũ cho có không khí
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1.15;
    const warm = ctx.createBiquadFilter(); warm.type = "lowshelf"; warm.frequency.value = 220; warm.gain.value = 3;
    voiceBus.connect(warm); warm.connect(master);
    const verb = ctx.createConvolver(); verb.buffer = impulse(2.6, 2.8);
    const wet = ctx.createGain(); wet.gain.value = 0.28; warm.connect(verb); verb.connect(wet); wet.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.98 * b + 0.02 * w; d[i] = w * 0.6 + b * 2.5; }
    // tiếng mưa nền: nhiễu hồng stereo dài 9 giây (2 kênh khác nhau) nên nghe rộng, mềm và không lộ chỗ lặp
    rainBuf = ctx.createBuffer(2, ctx.sampleRate * 9, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const x = rainBuf.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < x.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
      const f = ctx.sampleRate; // nối mượt đầu cuối để vòng lặp không bị "tách"
      for (let i = 0; i < f * 0.05; i++) { const k = i / (f * 0.05); x[i] = x[i] * k + x[x.length - Math.floor(f * 0.05) + i] * (1 - k); }
    }
    if (fx) preloadFx();
  }

  const now = () => ctx.currentTime;
  function noise(dest, loop) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; s.connect(dest); return s; }
  function filt(type, f, q) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; }
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function env(g, t, a, peak, dcy) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }

  // ---------- Hiệu ứng ----------
  const SFX = {
    thunder() {
      const t = now(), g = gain(0), lp = filt("lowpass", 1800);
      g.connect(sfxBus); lp.connect(g);
      const n = noise(lp); n.start(t); n.stop(t + 6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.4, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.5); g.gain.linearRampToValueAtTime(0.8, t + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 5.5);
      lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(120, t + 4);
      const rum = ctx.createOscillator(), rg = gain(0); rum.type = "sine"; rum.frequency.value = 38;
      rum.connect(rg); rg.connect(sfxBus); env(rg, t + 0.1, 0.3, 0.6, 4); rum.start(t); rum.stop(t + 5);
    },
    rainUp() { setAmbience("storm"); },
    wind() {
      const t = now(), bp = filt("bandpass", 400, 3), g = gain(0);
      const n = noise(bp); bp.connect(g); g.connect(sfxBus);
      bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(900, t + 2); bp.frequency.linearRampToValueAtTime(250, t + 5);
      env(g, t, 1.5, 0.7, 3.5); n.start(t); n.stop(t + 6);
    },
    glass() { bell(2400, 1.5, 0.25, 3); setTimeout(() => bell(2400, 1.2, 0.2, 3), 260); setTimeout(() => bell(2400, 1, 0.18, 3), 520); },
    chime1() { bell(392, 6, 0.6); },
    clockStrike() { [0, 1.6, 3.2].forEach((d, i) => setTimeout(() => bell(330, 5, 0.45 - i * 0.08), d * 1000)); },
    shatter() {
      const t = now();
      const hp = filt("highpass", 2500), g = gain(0); hp.connect(g); g.connect(sfxBus);
      const n = noise(hp); env(g, t, 0.005, 1.2, 0.5); n.start(t); n.stop(t + 1);
      const th = gain(0), lp = filt("lowpass", 300); lp.connect(th); th.connect(sfxBus);
      const n2 = noise(lp); env(th, t, 0.005, 1.5, 0.25); n2.start(t); n2.stop(t + 0.5);
      for (let i = 0; i < 18; i++) {
        const dt = 0.05 + Math.random() * 1.2;
        setTimeout(() => bell(3000 + Math.random() * 4000, 0.25 + Math.random() * 0.4, 0.05 + Math.random() * 0.12, 2), dt * 1000);
      }
    },
    powerDown() {
      const t = now(), o = ctx.createOscillator(), g = gain(0);
      o.type = "sawtooth"; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
      const lp = filt("lowpass", 600); o.connect(lp); lp.connect(g); g.connect(sfxBus);
      env(g, t, 0.01, 0.4, 1.3); o.start(t); o.stop(t + 1.5);
      setAmbience("dark");
    },
    scream() {
      // tiếng rít chói kiểu phim kinh dị (stinger): chùm dây đàn nghịch tai + tiếng hét lọc
      const t = now(), out = gain(0); out.connect(sfxBus);
      out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.9, t + 0.03);
      out.gain.setValueAtTime(0.9, t + 0.9); out.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      [880, 932, 1245, 1318, 622].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t);
        o.frequency.linearRampToValueAtTime(f * (1.04 + i * 0.01), t + 2.5);
        const vib = ctx.createOscillator(), vg = gain(f * 0.012); vib.frequency.value = 6 + i; vib.connect(vg); vg.connect(o.frequency);
        const bp = filt("bandpass", f * 1.5, 1.5); o.connect(bp); bp.connect(out);
        o.start(t); o.stop(t + 3.3); vib.start(t); vib.stop(t + 3.3);
      });
      const bp2 = filt("bandpass", 1500, 2), g2 = gain(0.5); bp2.connect(g2); g2.connect(out);
      const n = noise(bp2); n.start(t); n.stop(t + 1.5);
      const hit = gain(0), lp = filt("lowpass", 200); lp.connect(hit); hit.connect(sfxBus);
      const n2 = noise(lp); env(hit, t, 0.005, 2, 1.2); n2.start(t); n2.stop(t + 1.5);
    },
    sting() {
      const t = now(), out = gain(0); out.connect(sfxBus); env(out, t, 0.02, 0.7, 2.6);
      [55, 58.3, 110, 116.5, 233].forEach((f) => {
        const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
        const lp = filt("lowpass", 900); o.connect(lp); lp.connect(out); o.start(t); o.stop(t + 3);
      });
    },
    heartbeat() { heartbeat(6); },
    paper() {
      const t = now();
      for (let i = 0; i < 3; i++) {
        const bp = filt("bandpass", 3000 + Math.random() * 2000, 0.8), g = gain(0); bp.connect(g); g.connect(sfxBus);
        const n = noise(bp); env(g, t + i * 0.07, 0.01, 0.35, 0.12); n.start(t + i * 0.07); n.stop(t + i * 0.07 + 0.3);
      }
    },
    doorCreak() {
      const t = now(), o = ctx.createOscillator(), g = gain(0);
      o.type = "sawtooth"; o.frequency.setValueAtTime(70, t);
      for (let i = 1; i < 20; i++) o.frequency.linearRampToValueAtTime(60 + Math.random() * 60, t + i * 0.08);
      const bp = filt("bandpass", 900, 6); o.connect(bp); bp.connect(g); g.connect(sfxBus);
      env(g, t, 0.15, 0.5, 1.5); o.start(t); o.stop(t + 1.8);
    },
    fireCrackle() { crackles(25, 4); },
    dawn() {
      setAmbience("dawn");
      [523, 659, 784].forEach((f, i) => setTimeout(() => bell(f, 3, 0.15, 1.5), i * 400));
    },
    whoosh() {
      const t = now(), bp = filt("bandpass", 300, 1), g = gain(0);
      const n = noise(bp); bp.connect(g); g.connect(sfxBus);
      bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(2500, t + 0.6);
      env(g, t, 0.3, 0.5, 0.5); n.start(t); n.stop(t + 1);
    },
    tick() { click(1800, 0.15); },
    footsteps() { // tiếng ủng đế đinh xa dần trên sàn gỗ
      const t = now();
      for (let i = 0; i < 6; i++) {
        const at = t + i * 0.42, v = 0.6 * Math.pow(0.78, i);
        const lp = filt("lowpass", 260, 1.2), g = gain(0); lp.connect(g); g.connect(sfxBus);
        const n = noise(lp); env(g, at, 0.004, v, 0.09); n.start(at); n.stop(at + 0.2);
        const hp = filt("bandpass", 3200, 4), g2 = gain(0); hp.connect(g2); g2.connect(sfxBus);
        const n2 = noise(hp); env(g2, at + 0.01, 0.002, v * 0.35, 0.03); n2.start(at + 0.01); n2.stop(at + 0.08);
      }
    },
    message() { bell(1320, 0.4, 0.08, 2); },
    turn() { bell(660, 1.5, 0.25); setTimeout(() => bell(880, 1.5, 0.2), 180); },
    // ----- vụ Di Chúc Dưới Đáy Ly -----
    glassSet() { burst("lowpass", 900, 0.06, 0.5); bell(2600, 0.6, 0.06, 3); },
    glassClink() { bell(2800, 1.4, 0.18, 3); setTimeout(() => bell(3150, 1.2, 0.14, 3), 90); },
    lockSlam() { burst("lowpass", 160, 0.5, 1.6); tone(48, "sine", 0.9, 0.9, 0, 30); setTimeout(() => { burst("bandpass", 2200, 0.08, 0.5, 0, 6); burst("bandpass", 1600, 0.06, 0.4, 0.09, 6); }, 250); },
    doorClose() { burst("lowpass", 220, 0.35, 1.1); setTimeout(() => burst("bandpass", 1800, 0.05, 0.35, 0, 6), 120); },
    staticBurst() { burst("highpass", 1200, 0.9, 0.55); for (let i = 0; i < 5; i++) setTimeout(() => burst("bandpass", 600 + Math.random() * 3000, 0.04, 0.4, 0, 3), Math.random() * 800); },
    relayOff() { burst("bandpass", 1400, 0.03, 0.8, 0, 5); tone(100, "square", 0.25, 0.25, 0, 40); setAmbience("dark"); },
    powerOn() { burst("bandpass", 1400, 0.03, 0.7, 0, 5); tone(40, "sawtooth", 1.2, 0.25, 0.05, 100); tone(100, "sine", 1.6, 0.12, 0.6); },
    trapdoor() { tone(70, "sawtooth", 1.2, 0.35, 0, 45, 700); setTimeout(() => burst("lowpass", 180, 0.6, 1.3), 900); },
    dataUnlock() { [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, "square", 0.12, 0.08), i * 90)); setTimeout(() => bell(1760, 1, 0.1, 2), 300); },
    sealTear() { const t = now(), bp = filt("bandpass", 2500, 0.7), g = gain(0); bp.connect(g); g.connect(sfxBus); const n = noise(bp); bp.frequency.setValueAtTime(1200, t); bp.frequency.linearRampToValueAtTime(4200, t + 0.5); env(g, t, 0.05, 0.5, 0.5); n.start(t); n.stop(t + 0.7); },
    stainDrop() { tone(1200, "sine", 0.35, 0.22, 0, 300); setTimeout(() => thump(now(), 0.5), 120); },
    tableSlam() { burst("lowpass", 240, 0.4, 1.6); thump(now(), 1); for (let i = 0; i < 3; i++) setTimeout(() => bell(2400 + Math.random() * 1500, 0.4, 0.05, 2), 60 + i * 70); },
    bioAlarm() { for (let i = 0; i < 4; i++) setTimeout(() => { tone(880, "square", 0.18, 0.12); setTimeout(() => tone(660, "square", 0.18, 0.12), 200); }, i * 420); },
    tinnitus() { tone(5200, "sine", 4, 0.06, 0); },
    evilLock() { tone(110, "sawtooth", 1.6, 0.25, 0, 55, 500); bell(196, 2.5, 0.12, 2); },
    scanDeny() { tone(220, "square", 0.22, 0.15); setTimeout(() => tone(165, "square", 0.35, 0.15), 230); },
    voteLock() { burst("bandpass", 1600, 0.04, 0.6, 0, 6); setTimeout(() => thump(now(), 0.6), 60); },
    clockKnock() { [0, 1, 2].forEach((i) => setTimeout(() => { burst("bandpass", 900, 0.06, 0.9, 0, 3); thump(now(), 0.5); }, i * 700)); },
    shutter() { burst("bandpass", 3000, 0.03, 0.7, 0, 3); setTimeout(() => burst("bandpass", 2000, 0.04, 0.6, 0, 3), 90); },
    rewind() { tone(300, "sawtooth", 1.4, 0.12, 0, 2400, 900); burst("highpass", 2000, 1.4, 0.15); },
    safeOpen() { [0, 0.25, 0.5].forEach((d) => setTimeout(() => burst("bandpass", 2200, 0.03, 0.6, 0, 8), d * 1000)); setTimeout(() => { tone(60, "sawtooth", 1, 0.25, 0, 90, 500); [523, 659, 784].forEach((f, i) => setTimeout(() => bell(f, 2, 0.12), i * 180)); }, 800); },
    sirens() { const t = now(), o = ctx.createOscillator(), g = gain(0); o.type = "triangle"; for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(700, t + i * 0.9); o.frequency.linearRampToValueAtTime(1000, t + i * 0.9 + 0.45); o.frequency.linearRampToValueAtTime(700, t + i * 0.9 + 0.9); } o.connect(g); g.connect(sfxBus); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 2); g.gain.exponentialRampToValueAtTime(0.0001, t + 5.4); o.start(t); o.stop(t + 5.5); },
    typingEscape() { for (let i = 0; i < 14; i++) setTimeout(() => burst("bandpass", 2500 + Math.random() * 1500, 0.02, 0.35, 0, 4), i * 90 + Math.random() * 40); setTimeout(() => { burst("lowpass", 300, 0.3, 0.8); tone(80, "sine", 0.6, 0.3); }, 1500); },
    failAlarm() { tone(110, "sawtooth", 2.5, 0.25); tone(116, "sawtooth", 2.5, 0.25); for (let i = 0; i < 3; i++) setTimeout(() => tone(440, "square", 0.3, 0.12), i * 600); },
    override() { tone(200, "square", 0.9, 0.12, 0, 1600); setTimeout(() => SFX.dataUnlock(), 900); },
    shoes() { // giày da gõ trên sàn đá, đi xa dần
      for (let i = 0; i < 6; i++) setTimeout(() => { const v = 0.55 * Math.pow(0.8, i); burst("bandpass", 1600, 0.05, v, 0, 3); burst("lowpass", 300, 0.07, v); }, i * 480);
    },
  };
  // một nốt tạo bằng dao động; f1: tần số đích (trượt), slide: thời gian trượt (ms)
  function tone(f, type, dur, vol, delay, f1, slide) {
    if (!ctx) return;
    const t = now() + (delay || 0), o = ctx.createOscillator(), g = gain(0);
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + (slide ? slide / 1000 : dur));
    o.connect(g); g.connect(sfxBus); env(g, t, 0.01, vol, dur); o.start(t); o.stop(t + dur + 0.05);
  }
  // một chùm nhiễu đã lọc (tiếng va, rắc, xì)
  function burst(type, f, dur, vol, delay, q) {
    if (!ctx) return;
    const t = now() + (delay || 0), fl = filt(type, f, q), g = gain(0); fl.connect(g); g.connect(sfxBus);
    const n = noise(fl); env(g, t, 0.003, vol, dur); n.start(t); n.stop(t + dur + 0.05);
  }

  function bell(f, dur, vol, ratioMode) {
    if (!ctx) return;
    const t = now(), out = gain(0); out.connect(sfxBus); env(out, t, 0.005, vol, dur);
    const partials = ratioMode === 2 ? [1, 2.7] : ratioMode === 3 ? [1, 2.1, 3.3] : [1, 2.01, 2.76, 4.07, 5.4];
    partials.forEach((r, i) => {
      const o = ctx.createOscillator(), g = gain(1 / (i + 1.5)); o.frequency.value = f * r;
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1);
    });
  }
  function click(f, vol) {
    if (!ctx) return;
    const t = now(), bp = filt("bandpass", f, 8), g = gain(0); bp.connect(g); g.connect(ambBus);
    const n = noise(bp); env(g, t, 0.001, vol, 0.04); n.start(t); n.stop(t + 0.08);
  }
  function thump(t, vol) {
    const o = ctx.createOscillator(), g = gain(0); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.15);
    o.connect(g); g.connect(sfxBus); env(g, t, 0.01, vol, 0.25); o.start(t); o.stop(t + 0.35);
  }
  function heartbeat(n) { if (!ctx) return; const t = now(); for (let i = 0; i < n; i++) { thump(t + i * 0.9, 0.9); thump(t + i * 0.9 + 0.22, 0.6); } }
  function crackles(n, span) {
    for (let i = 0; i < n; i++) setTimeout(() => {
      if (!ctx) return; const t = now(), hp = filt("highpass", 1500 + Math.random() * 3000), g = gain(0);
      hp.connect(g); g.connect(ambBus); const s = noise(hp); env(g, t, 0.001, 0.1 + Math.random() * 0.25, 0.03); s.start(t); s.stop(t + 0.06);
    }, Math.random() * span * 1000);
  }

  // ---------- Âm nền theo cảnh ----------
  function stopAmbience() {
    amb.nodes.forEach((n) => { try { n.gain ? n.gain.setTargetAtTime(0, now(), 0.8) : null; } catch (e) {} });
    const old = amb.nodes.slice(); setTimeout(() => old.forEach((n) => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} }), 3000);
    amb.timers.forEach(clearInterval); amb.nodes = []; amb.timers = [];
  }
  function drone(vol) {
    const g = gain(0); g.connect(ambBus); g.gain.setTargetAtTime(vol, now(), 2); amb.nodes.push(g);
    const lp = filt("lowpass", 260); lp.connect(g);
    [55, 55.4, 82.4, 110.7].forEach((f) => {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(lp); o.start(); amb.nodes.push(o);
    });
    const lfo = ctx.createOscillator(), lg = gain(90); lfo.frequency.value = 0.07; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); amb.nodes.push(lfo);
  }
  function rain(vol) {
    // mưa nghe từ trong nhà: nhiễu hồng stereo, lọc rất nghẹt (dưới 900 Hz) nên êm, không xì xì như radio hỏng
    const g = gain(0); g.connect(ambBus); g.gain.setTargetAtTime(vol * 1.4, now(), 3); amb.nodes.push(g);
    const hp = filt("highpass", 120), lp = filt("lowpass", 900, 0.4), lp2 = filt("lowpass", 1400, 0.4);
    hp.connect(lp); lp.connect(lp2); lp2.connect(g);
    const s = ctx.createBufferSource(); s.buffer = rainBuf; s.loop = true; s.connect(hp); s.start(); amb.nodes.push(s);
    // gió hú xa, trầm, lên xuống rất chậm
    const wg = gain(0); wg.connect(ambBus); wg.gain.setTargetAtTime(vol * 0.5, now(), 4); amb.nodes.push(wg);
    const wbp = filt("bandpass", 220, 3); wbp.connect(wg); const wn = ctx.createBufferSource(); wn.buffer = rainBuf; wn.loop = true; wn.playbackRate.value = 0.7; wn.connect(wbp); wn.start(); amb.nodes.push(wn);
    const lfo = ctx.createOscillator(), lg = gain(90); lfo.frequency.value = 0.05; lfo.connect(lg); lg.connect(wbp.frequency); lfo.start(); amb.nodes.push(lfo);
  }
  // lớp rợn người: hợp âm nghịch tai rất khẽ, phồng lên rồi tắt; thỉnh thoảng tiếng gỗ cót két ở xa
  function eerie(vol) {
    const g = gain(0); g.connect(ambBus); amb.nodes.push(g);
    const lp = filt("lowpass", 700); lp.connect(g);
    [98, 103.8, 146.8, 155.6].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = Math.random() * 8 - 4; o.connect(lp); o.start(); amb.nodes.push(o); });
    const swell = () => { if (!ctx) return; const t = now(); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(vol, t, 4); g.gain.setTargetAtTime(vol * 0.15, t + 9, 5); };
    swell(); amb.timers.push(setInterval(swell, 20000));
    amb.timers.push(setInterval(() => { if (Math.random() < 0.45) creak(vol * 2.2); }, 13000));
  }
  function creak(vol) {
    if (!ctx) return;
    const t = now(), o = ctx.createOscillator(), bp = filt("bandpass", 600, 4), cg = gain(0), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.type = "sawtooth"; const f0 = 70 + Math.random() * 50; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (0.6 + Math.random() * 0.3), t + 1.4);
    const am = ctx.createOscillator(), ag = gain(0.5); am.frequency.value = 18 + Math.random() * 14; am.connect(ag); ag.connect(cg.gain);
    o.connect(bp); bp.connect(cg); if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; cg.connect(pan); pan.connect(ambBus); } else cg.connect(ambBus);
    cg.gain.setValueAtTime(0, t); cg.gain.linearRampToValueAtTime(vol, t + 0.3); cg.gain.linearRampToValueAtTime(vol * 0.6, t + 1.1); cg.gain.linearRampToValueAtTime(0, t + 1.6);
    o.start(t); am.start(t); o.stop(t + 1.7); am.stop(t + 1.7);
  }
  function setAmbience(name) {
    if (!ctx || amb.name === name) return;
    stopAmbience(); amb.name = name;
    if (fx && fx.amb[name]) return setAmbienceFx(name);
    if (name === "storm") {
      rain(0.3); drone(0.12); eerie(0.05);
      amb.timers.push(setInterval(() => { if (Math.random() < 0.35) { SFX.thunder(); window.dispatchEvent(new CustomEvent("kbs-vfx", { detail: "lightning" })); } }, 22000));
    } else if (name === "dark") { rain(0.2); drone(0.2); eerie(0.07); }
    else if (name === "clock") {
      rain(0.12); drone(0.08);
      let tk = 0; amb.timers.push(setInterval(() => click(tk++ % 2 ? 1500 : 1900, 0.12), 1000));
    } else if (name === "fire") {
      rain(0.1); drone(0.07);
      const g = gain(0); g.connect(ambBus); g.gain.setTargetAtTime(0.1, now(), 2); amb.nodes.push(g);
      const lp = filt("lowpass", 500); lp.connect(g); const n = noise(lp, true); n.start(); amb.nodes.push(n);
      amb.timers.push(setInterval(() => crackles(6, 2), 2000));
    } else if (name === "heart") {
      drone(0.18); amb.timers.push(setInterval(() => heartbeat(1), 1100));
    } else if (name === "dawn") {
      // bình minh: mưa tạnh dần, thỉnh thoảng vài nốt chuông gió rất khẽ (không còn hợp âm kéo dài gây ù rè)
      rain(0.06);
      const notes = [523.25, 587.33, 659.25, 783.99, 880];
      amb.timers.push(setInterval(() => { if (Math.random() < 0.55) bell(notes[Math.floor(Math.random() * notes.length)], 2.4, 0.035, 3); }, 3500));
    }
    // ----- vụ Di Chúc Dưới Đáy Ly: hầm rượu kín -----
    else if (name === "cellar") { hum(0.07); drone(0.08); amb.timers.push(setInterval(() => { if (Math.random() < 0.5) drip(); }, 4200)); }
    else if (name === "investigate") { hum(0.06); eerie(0.05); amb.timers.push(setInterval(() => { if (Math.random() < 0.4) drip(); }, 6000)); }
    else if (name === "climax") {
      hum(0.06); drone(0.16); eerie(0.07);
      amb.timers.push(setInterval(() => heartbeat(1), 1400));
    } else if (name === "voteroom") {
      hum(0.05); drone(0.1);
      let tk = 0; amb.timers.push(setInterval(() => click(tk++ % 2 ? 1500 : 1900, 0.1), 1000));
    } else if (name === "revealroom") { drone(0.07); eerie(0.04); }
    else if (name === "endGood") {
      const notes = [392, 493.88, 587.33, 783.99];
      amb.timers.push(setInterval(() => { if (Math.random() < 0.6) bell(notes[Math.floor(Math.random() * notes.length)], 2.6, 0.04, 3); }, 3000));
    } else if (name === "endPartial") { drone(0.06); amb.timers.push(setInterval(() => { if (Math.random() < 0.4) bell(330, 3, 0.04, 3); }, 5000)); }
    else if (name === "endBad") { drone(0.18); eerie(0.08); }
  }
  // tiếng ù của tủ lạnh trữ rượu / máy điều hòa trong hầm
  function hum(vol) {
    const g = gain(0); g.connect(ambBus); g.gain.setTargetAtTime(vol, now(), 2); amb.nodes.push(g);
    const lp = filt("lowpass", 400); lp.connect(g);
    [50, 100, 150].forEach((f, i) => { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f; const og = gain(1 / (i + 1)); o.connect(og); og.connect(lp); o.start(); amb.nodes.push(o); });
    const ng = gain(vol * 0.6); ng.connect(ambBus); amb.nodes.push(ng); const bp = filt("bandpass", 300, 0.8); bp.connect(ng); const n = noise(bp, true); n.start(); amb.nodes.push(n);
  }
  function drip() {
    if (!ctx) return;
    const t = now(), o = ctx.createOscillator(), g = gain(0), f = 900 + Math.random() * 700;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.06);
    o.connect(g); g.connect(ambBus); env(g, t, 0.003, 0.08, 0.12); o.start(t); o.stop(t + 0.2);
  }

  // ---------- Giọng đọc ----------
  // Ưu tiên: giọng Claude (nếu trang chạy trong Artifact có tts) -> giọng tiếng Việt của trình duyệt -> chỉ phụ đề.
  let claudeTts = null, viVoice = null, speakingToken = 0;
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const vs = speechSynthesis.getVoices().filter((v) => /^vi/i.test(v.lang));
    // ưu tiên giọng nam trầm cho không khí trinh thám (Edge: NamMinh; Windows: An), rồi tới giọng tự nhiên
    const rank = (v) => (/nam ?minh|\ban\b/i.test(v.name) ? 0 : 2) + (/natural|online|neural/i.test(v.name) ? 0 : 1) + (/google/i.test(v.name) ? 0 : 0.5);
    vs.sort((a, b) => rank(a) - rank(b));
    viVoice = vs[0] || null; return viVoice;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  (async () => {
    try { if (window.claude && window.claude.use) claudeTts = await window.claude.use("tts"); } catch (e) { claudeTts = null; }
  })();

  function voiceInfo() {
    if (Object.keys(manifest).length) return "Giọng dẫn truyện thu sẵn";
    if (claudeTts) return "Giọng Claude";
    if (viVoice) return "Giọng: " + viVoice.name;
    return null;
  }

  function speak(text, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      if (!settings.voice || !text) return resolve();
      if (filesOnly) { if (ctx && hasFile(opts.audio)) playFile(opts.audio, opts).then(resolve, resolve); else resolve(); return; }
      if (ctx && hasFile(opts.audio)) { playFile(opts.audio, opts).then(resolve, () => speakBrowser(text, opts).then(resolve)); return; }
      if (claudeTts) {
        claudeTts.speak(text, { language: "vi", voice: opts.voice === "old" ? "rounded" : "glassy", rate: settings.rate })
          .then(resolve, () => { claudeTts = null; speakBrowser(text, opts).then(resolve); });
        return;
      }
      speakBrowser(text, opts).then(resolve);
    });
  }
  function speakBrowser(text, opts) {
    return new Promise((resolve) => {
      if (settings.muted || !window.speechSynthesis || !(viVoice || pickVoice())) {
        // Không có giọng Việt: chờ theo độ dài câu để phụ đề kịp đọc.
        return setTimeout(resolve, Math.min(9000, 900 + text.length * 55));
      }
      const M = { calm: [1, 0.9], slow: [0.85, 0.8], tense: [1.05, 0.95], shock: [1.12, 1.1], whisper: [0.8, 0.75], old: [0.82, 0.6] }[opts.mood || (opts.voice === "old" ? "old" : "calm")] || [1, 0.9];
      const tok = speakingToken;
      let done = false, safety = null; const fin = () => { if (!done) { done = true; clearTimeout(safety); resolve(); } };
      // Giọng đọc qua mạng (vd. NamMinh trên Edge) hay hỏng câu đầu tiên sau một lúc im lặng:
      // báo lỗi "synthesis-failed" hoặc kẹt mãi không phát. Khi đó hủy rồi đọc lại một lần.
      const attempt = (n) => {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = viVoice; u.lang = viVoice.lang; u.rate = settings.rate * M[0]; u.pitch = M[1]; u.volume = Math.min(1, settings.volume + 0.2);
        let started = false, gone = false;
        const retry = () => {
          if (gone || done) return; gone = true;
          if (tok !== speakingToken) return fin(); // đã có lời dẫn khác chen vào
          if (n >= 1) { try { speechSynthesis.cancel(); } catch (e) {} return fin(); } // thử lại vẫn hỏng: bỏ câu này, gỡ kẹt cho câu sau
          try { speechSynthesis.cancel(); } catch (e) {}
          setTimeout(() => (done || tok !== speakingToken ? fin() : attempt(n + 1)), 300);
        };
        u.onstart = () => { started = true; clearTimeout(safety); safety = setTimeout(fin, 4000 + text.length * 120); }; // chốt an toàn
        u.onend = () => { if (!gone) fin(); };
        u.onerror = (e) => { if (gone) return; if (!started && e.error !== "interrupted" && e.error !== "canceled") retry(); else { gone = true; fin(); } };
        clearTimeout(safety); safety = setTimeout(() => { if (!started) retry(); }, 5000); // 5 giây chưa phát ra tiếng: coi như kẹt
        speechSynthesis.speak(u);
      };
      attempt(0);
    });
  }
  function stopSpeech() {
    speakingToken++;
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
    if (curSrc) { try { curSrc.stop(); } catch (e) {} curSrc = null; if (ctx) ambBus.gain.setTargetAtTime(ambLevel(), now(), 0.8); }
    try { claudeTts && claudeTts.stop(); } catch (e) {}
  }

  // Đọc một chuỗi lời dẫn có kèm hiệu ứng; onLine(line) để hiển thị phụ đề.
  async function narrate(lines, onLine) {
    init(); stopSpeech(); const tok = ++speakingToken;
    if (filesOnly) await manifestReady;
    preload(lines.map((l) => l.audio));
    for (const line of lines) {
      if (tok !== speakingToken) return;
      if (filesOnly && line.say && !hasFile(line.audio)) { if (line.sfx) play(line.sfx); continue; } // câu chưa thu giọng: bỏ qua
      onLine && onLine(line);
      if (line.sfx) play(line.sfx);
      if (line.vfx) window.dispatchEvent(new CustomEvent("kbs-vfx", { detail: line.vfx }));
      if (line.pause) await new Promise((r) => setTimeout(r, line.pause * 1000));
      if (line.say) { await speak(line.say, line); await new Promise((r) => setTimeout(r, 350)); }
    }
    onLine && onLine(null);
  }

  function play(name) {
    init(); if (!ctx) return;
    if (fx && fx.sfx[name]) return playFx(fx.sfx[name]); // có file thật cho tiếng này
    if (SFX[name]) try { SFX[name](); } catch (e) { console.warn(e); }
  }

  window.KbsAudio = {
    init, play, setAmbience, narrate, setCase, preload, speak, stopSpeech, voiceInfo, settings,
    setVolume(v) { settings.volume = v; if (master && !settings.muted) master.gain.value = v; save(); },
    // tắt hẳn mọi âm thanh của game (giọng dẫn, tiếng nền, tiếng động); không ảnh hưởng gọi thoại
    setMuted(m) { settings.muted = !!m; if (master) master.gain.setTargetAtTime(m ? 0 : settings.volume, now(), 0.05); if (m) { try { speechSynthesis.cancel(); } catch (e) {} } save(); },
    setVoice(on) { settings.voice = on; if (!on) stopSpeech(); save(); },
    setRate(r) { settings.rate = r; save(); },
    setAmb(v) { settings.amb = v; if (ambBus && !curSrc) ambBus.gain.setTargetAtTime(ambLevel(), now(), 0.2); save(); },
    hasVietnameseVoice() { return !!(Object.keys(manifest).length || claudeTts || viVoice || pickVoice()); },
  };
})();
