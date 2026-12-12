// Gọi thoại qua máy chủ thoại (LiveKit), dùng khi web có máy chủ thật.
// Mỗi máy chỉ gửi 1 luồng tiếng lên máy chủ, máy chủ chia lại cho cả bàn: bàn đông người vẫn nhẹ, mạng 4G vẫn nối được.
// Giữ đúng các hàm của voice.js (bản nối thẳng từng máy) để app.js không phải đổi.
(function () {
  if (!window.KbsNet || KbsNet.mode !== "server") return;
  const V = {
    on: false, muted: true, deaf: false, hasMic: false, me: null, code: null, disabled: false,
    levels: {}, onChange: null, onError: null, onLevels: null,
  };
  let room = null, els = {}, meterTimer = null, retryTimer = null, connecting = false, libP = null, gen = 0;

  function lib() {
    if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
    if (libP) return libP;
    libP = new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = "vendor/livekit-client.umd.js?v=2.26.2";
      s.onload = () => (window.LivekitClient ? res(window.LivekitClient) : rej(new Error("lib")));
      s.onerror = () => { libP = null; rej(new Error("lib")); };
      document.head.appendChild(s);
    });
    return libP;
  }
  const client = () => window.__kbs && window.__kbs.client;

  function join(code, pid) {
    if (V.on) return;
    V.on = true; V.code = code; V.me = pid;
    clearInterval(meterTimer); meterTimer = setInterval(meter, 200);
    connect(); changed();
  }
  async function connect() {
    if (!V.on || connecting || (room && room.state !== "disconnected")) return;
    connecting = true; const my = ++gen;
    try {
      const LK = await lib();
      const c = client(); if (!c || !c.ask) throw new Error("offline");
      const r = await c.ask({ t: "voiceToken" });
      if (r.err === "no-voice") { V.disabled = true; changed(); return; } // máy chủ chưa bật thoại
      if (r.err) throw new Error(r.err);
      if (!V.on || my !== gen) return;
      const rm = new LK.Room({ adaptiveStream: false, dynacast: false, audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const E = LK.RoomEvent;
      rm.on(E.TrackSubscribed, (track, pub, p) => {
        if (track.kind !== "audio") return;
        const el = track.attach(); el.style.display = "none"; el.muted = V.deaf; document.body.appendChild(el);
        (els[p.identity] = els[p.identity] || []).push(el); changed();
      });
      rm.on(E.TrackUnsubscribed, (track, pub, p) => {
        track.detach().forEach((el) => el.remove());
        if (els[p.identity]) els[p.identity] = els[p.identity].filter((x) => x.isConnected);
        changed();
      });
      rm.on(E.ParticipantConnected, changed);
      rm.on(E.ParticipantDisconnected, (p) => { (els[p.identity] || []).forEach((el) => el.remove()); delete els[p.identity]; changed(); });
      rm.on(E.AudioPlaybackStatusChanged, () => { if (!rm.canPlaybackAudio && V.onError) V.onError("blocked"); });
      rm.on(E.Disconnected, () => { if (room === rm) { room = null; Object.values(els).forEach((a) => a.forEach((el) => el.remove())); els = {}; changed(); later(); } });
      room = rm;
      await rm.connect(r.url, r.token, { autoSubscribe: true });
      if (!rm.canPlaybackAudio && V.onError) V.onError("blocked");
      if (!V.muted) await rm.localParticipant.setMicrophoneEnabled(true).catch(() => { V.muted = true; });
      changed();
    } catch (e) {
      if (room && room.state === "disconnected") room = null;
      later();
    } finally { connecting = false; }
  }
  function later() { clearTimeout(retryTimer); if (V.on && !V.disabled) retryTimer = setTimeout(connect, 4000); }

  function meter() {
    const lv = {};
    if (room) {
      room.remoteParticipants.forEach((p) => { lv[p.identity] = !V.deaf && p.isSpeaking ? 1 : 0; });
      if (!V.muted && room.localParticipant.isSpeaking) lv[V.me] = 1;
    }
    V.levels = lv;
    if (V.onLevels) V.onLevels(lv);
  }
  function micErr(e) {
    const n = e && e.name;
    return n === "NotAllowedError" ? "Bạn chưa cho phép dùng micro. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép Micro rồi bấm lại."
      : n === "NotFoundError" ? "Không tìm thấy micro trên máy này." : "Không mở được micro (" + (n || "lỗi") + ").";
  }
  async function setMic(on) {
    if (!on) {
      V.muted = true;
      if (room) await room.localParticipant.setMicrophoneEnabled(false).catch(() => {});
      changed(); return true;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fail("Trình duyệt này không hỗ trợ micro. Dùng Chrome, Edge hoặc Safari bản mới."); return false; }
    try {
      if (room && room.state === "connected") await room.localParticipant.setMicrophoneEnabled(true);
      else { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); }
    } catch (e) { fail(micErr(e)); return false; }
    V.hasMic = true; V.muted = false;
    changed(); return true;
  }
  function toggleMic() { return setMic(V.muted); }
  function setDeaf(d) {
    V.deaf = !!d;
    Object.values(els).forEach((a) => a.forEach((el) => (el.muted = V.deaf)));
    changed();
  }
  function leave() {
    if (!V.on) return;
    V.on = false; gen++;
    clearTimeout(retryTimer); clearInterval(meterTimer);
    const rm = room; room = null;
    try { rm && rm.disconnect(); } catch (e) {}
    Object.values(els).forEach((a) => a.forEach((el) => el.remove())); els = {};
    V.hasMic = false; V.muted = true; V.levels = {};
    if (V.onLevels) V.onLevels({});
    changed();
  }
  function resume() {
    if (room && !room.canPlaybackAudio) room.startAudio().catch(() => {});
    Object.values(els).forEach((a) => a.forEach((el) => { if (el.paused) el.play().catch(() => {}); }));
  }
  // số người khác đang ở trong kênh thoại (nghe được ngay khi họ bật mic)
  function connectedCount() { return room && room.state === "connected" ? room.remoteParticipants.size : 0; }
  function changed() { if (V.onChange) V.onChange(); }
  function fail(t) { if (V.onError) V.onError(t); }

  window.addEventListener("beforeunload", leave);
  Object.assign(V, { join, leave, setMic, toggleMic, setDeaf, setPeers() {}, resume, connectedCount });
  V.supported = () => !V.disabled && !!window.RTCPeerConnection;
  window.KbsVoice = V;
})();
