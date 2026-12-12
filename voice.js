// Gọi thoại trong phòng: mỗi người nối thẳng âm thanh tới từng người khác (mạng lưới WebRTC qua PeerJS).
// Vào phòng là tự nghe được mọi người; micro mặc định tắt, mỗi người tự bật/tắt bất cứ lúc nào.
// Máy chủ phòng chỉ giữ danh sách ai đang trong kênh thoại; âm thanh không đi qua máy chủ nào.
(function () {
  const V = {
    on: false, // đang ở trong kênh thoại (nghe được người khác)
    muted: true, // micro của mình đang tắt
    deaf: false, // tắt tiếng người khác
    hasMic: false, me: null, code: null, peer: null,
    calls: {}, // pid -> { call, audio, an }
    want: [], levels: {},
    onChange: null, onError: null, onLevels: null,
  };
  let ctx = null, silent = null, micStream = null, myAn = null, retryTimer = null, meterTimer = null;
  const vid = (code, pid) => KbsNet.PREFIX + "v-" + code + "-" + String(pid).replace(/[^a-zA-Z0-9]/g, "");
  const pidFromPeer = (peerId) => { const pre = KbsNet.PREFIX + "v-" + V.code + "-"; return peerId.indexOf(pre) === 0 ? peerId.slice(pre.length) : null; };
  const audioCtx = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; };

  function analyser(stream) {
    try { const an = audioCtx().createAnalyser(); an.fftSize = 512; audioCtx().createMediaStreamSource(stream).connect(an); return an; } catch (e) { return null; }
  }
  function levelOf(an) {
    if (!an) return 0;
    const d = new Uint8Array(an.fftSize); an.getByteTimeDomainData(d);
    let sum = 0; for (let i = 0; i < d.length; i++) { const x = (d[i] - 128) / 128; sum += x * x; }
    return Math.min(1, Math.sqrt(sum / d.length) * 6);
  }
  // luồng gửi đi: micro thật nếu đã bật lần nào, không thì một luồng im lặng (để vẫn nối và nghe được)
  function outStream() {
    if (micStream) return micStream;
    if (!silent) { try { silent = audioCtx().createMediaStreamDestination().stream; } catch (e) { silent = new MediaStream(); } }
    return silent;
  }

  // vào kênh thoại để nghe, chưa cần quyền micro
  function join(code, pid) {
    if (V.on) return;
    V.on = true; V.code = code; V.me = pid;
    openPeer(0);
    clearInterval(retryTimer); retryTimer = setInterval(sync, 5000);
    clearInterval(meterTimer); meterTimer = setInterval(meter, 120);
    changed();
  }
  function openPeer(attempt) {
    if (!V.on) return;
    const peer = (V.peer = new Peer(vid(V.code, V.me), KbsNet.peerConfig()));
    peer.on("open", () => sync());
    peer.on("call", (call) => {
      const pid = pidFromPeer(call.peer); if (!pid || !V.on) { try { call.close(); } catch (e) {} return; }
      drop(pid);
      call.answer(outStream());
      attach(pid, call);
    });
    peer.on("error", (err) => {
      if (err.type === "unavailable-id") { // bản cũ của chính mình còn treo sau khi tải lại trang
        try { peer.destroy(); } catch (e) {}
        if (attempt < 40) setTimeout(() => openPeer(attempt + 1), 3000); // dịch vụ có thể giữ mã cũ tới cả phút
        return;
      }
      if (err.type === "peer-unavailable") {
        const m = String(err.message || "").match(/peer\s+(\S+)/i); const pid = m && pidFromPeer(m[1]); if (pid) drop(pid);
        return;
      }
      if (/network|server-error|socket-error|socket-closed/.test(err.type)) {
        setTimeout(() => { if (V.on && peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 3000);
      }
    });
    peer.on("disconnected", () => setTimeout(() => { if (V.on && !peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 2000));
  }
  function attach(pid, call) {
    const c = (V.calls[pid] = { call, audio: null, an: null });
    call.on("stream", (remote) => {
      if (V.calls[pid] !== c) return;
      if (!c.audio) { c.audio = new Audio(); c.audio.autoplay = true; c.audio.playsInline = true; }
      c.audio.srcObject = remote; c.audio.muted = V.deaf;
      c.audio.play().catch(() => { if (V.onError) V.onError("blocked"); });
      c.an = analyser(remote);
      changed();
    });
    const end = () => { if (V.calls[pid] === c) { drop(pid); changed(); } };
    call.on("close", end); call.on("error", end);
    setTimeout(() => { if (V.calls[pid] === c && !c.audio) end(); }, 15000);
  }
  function drop(pid) {
    const c = V.calls[pid]; if (!c) return;
    delete V.calls[pid]; delete V.levels[pid];
    try { c.call.close(); } catch (e) {}
    if (c.audio) c.audio.srcObject = null;
  }
  // mã nhỏ hơn gọi mã lớn hơn để không gọi trùng
  function sync() {
    if (!V.on || !V.peer || !V.peer.open) return;
    Object.keys(V.calls).forEach((pid) => { if (V.want.indexOf(pid) < 0) drop(pid); });
    V.want.forEach((pid) => {
      if (pid === V.me || V.calls[pid] || V.me > pid) return;
      const call = V.peer.call(vid(V.code, pid), outStream());
      if (call) attach(pid, call);
    });
  }
  function setPeers(pids) { V.want = pids.slice(); if (V.on) sync(); }
  function meter() {
    const lv = {};
    if (V.on && !V.muted) lv[V.me] = levelOf(myAn);
    Object.keys(V.calls).forEach((pid) => { lv[pid] = V.deaf ? 0 : levelOf(V.calls[pid].an); });
    V.levels = lv;
    if (V.onLevels) V.onLevels(lv);
  }
  // bật/tắt micro. Lần bật đầu tiên mới xin quyền micro, rồi thay luồng im lặng bằng micro trên mọi cuộc nối.
  async function setMic(on) {
    if (!on) {
      V.muted = true;
      if (micStream) micStream.getAudioTracks().forEach((t) => (t.enabled = false));
      changed(); return true;
    }
    if (!micStream) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fail("Trình duyệt này không hỗ trợ micro. Dùng Chrome, Edge hoặc Safari bản mới."); return false; }
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        fail(e && e.name === "NotAllowedError" ? "Bạn chưa cho phép dùng micro. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép Micro rồi bấm lại." : "Không mở được micro (" + ((e && e.name) || "lỗi") + ").");
        return false;
      }
      V.hasMic = true; myAn = analyser(micStream);
      const track = micStream.getAudioTracks()[0];
      Object.values(V.calls).forEach((c) => {
        const pc = c.call.peerConnection; if (!pc) return;
        pc.getSenders().forEach((s) => { if (!s.track || s.track.kind === "audio") s.replaceTrack(track).catch(() => {}); });
      });
    }
    micStream.getAudioTracks().forEach((t) => (t.enabled = true));
    V.muted = false;
    changed(); return true;
  }
  function toggleMic() { return setMic(V.muted); }
  function setDeaf(d) {
    V.deaf = !!d;
    Object.values(V.calls).forEach((c) => { if (c.audio) c.audio.muted = V.deaf; });
    changed();
  }
  function leave() {
    if (!V.on) return;
    V.on = false;
    Object.keys(V.calls).forEach(drop);
    try { V.peer && V.peer.destroy(); } catch (e) {}
    if (micStream) micStream.getTracks().forEach((t) => t.stop());
    micStream = null; V.hasMic = false; V.muted = true; V.peer = null; myAn = null; V.levels = {};
    clearInterval(retryTimer); clearInterval(meterTimer);
    if (V.onLevels) V.onLevels({});
    changed();
  }
  function resume() {
    if (ctx && ctx.state === "suspended") ctx.resume();
    Object.values(V.calls).forEach((c) => { if (c.audio && c.audio.paused) c.audio.play().catch(() => {}); });
  }
  function connectedCount() { return Object.values(V.calls).filter((c) => c.audio).length; }
  function changed() { if (V.onChange) V.onChange(); }
  function fail(t) { if (V.onError) V.onError(t); }

  window.addEventListener("beforeunload", leave);
  Object.assign(V, { join, leave, setMic, toggleMic, setDeaf, setPeers, resume, connectedCount });
  V.supported = () => KbsNet.mode === "p2p" && !!window.Peer;
  window.KbsVoice = V;
})();
