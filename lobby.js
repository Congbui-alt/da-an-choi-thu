// Sảnh chung: đếm người đang truy cập, người đang chơi, và danh sách phòng còn chỗ.
// Không có máy chủ riêng: máy nào giữ được mã "sảnh" thì làm sổ ghi chung, các máy khác nối vào báo tình hình.
// Máy giữ sổ tắt trang thì các máy còn lại tự tranh nhau giữ lại.
(function () {
  // có máy chủ thật: máy chủ tự biết mọi phòng, trang chỉ cần nghe bảng tổng hợp
  if (window.KbsNet && KbsNet.mode === "server") {
    let sock = null;
    window.KbsLobby = {
      start(me, onUpdate) {
        if (sock) return;
        sock = new KbsNet.Sock({ onOpen() { sock.raw({ t: "lobby", id: me }); }, onMessage(m) { if (m.t === "sum" && onUpdate) onUpdate(m.s); } });
      },
      update() {}, isDir: () => false,
    };
    return;
  }
  if (!window.Peer || !window.KbsNet || KbsNet.mode !== "p2p") { window.KbsLobby = { start() {}, update() {} }; return; }
  const DIR_ID = KbsNet.PREFIX + "sanh-chung";
  const L = { me: null, report: null, onUpdate: null, peer: null, conn: null, isDir: false, members: {}, sumTimer: null, started: false };

  function start(me, onUpdate) {
    if (L.started) return; L.started = true;
    L.me = me; L.onUpdate = onUpdate;
    claim();
    setInterval(() => {
      if (L.isDir) return;
      sendReport();
      // máy giữ sổ im quá 10 giây (đã tắt trang): tự tranh giữ sổ
      if (L.conn && L.conn.open && Date.now() - L.lastSum > 10000) later();
    }, 5000);
  }
  function update(report) { L.report = report; sendReport(); }

  function reset() {
    clearInterval(L.sumTimer); L.sumTimer = null; L.isDir = false; L.members = {};
    try { L.conn && L.conn.close(); } catch (e) {} L.conn = null;
    try { L.peer && L.peer.destroy(); } catch (e) {} L.peer = null;
  }
  function later() { reset(); setTimeout(claim, 1000 + Math.random() * 3000); }

  // thử giữ mã sảnh; có người giữ rồi thì nối vào người đó
  function claim() {
    reset();
    const p = (L.peer = new Peer(DIR_ID, KbsNet.peerConfig()));
    p.on("open", () => { L.isDir = true; L.sumTimer = setInterval(publish, 3000); publish(); });
    p.on("connection", (c) => {
      c.on("data", (m) => { if (m && m.t === "rep" && m.r && m.r.id) { c._id = String(m.r.id).slice(0, 40); L.members[c._id] = { r: m.r, c, at: Date.now() }; } });
      c.on("close", () => { if (c._id && L.members[c._id] && L.members[c._id].c === c) delete L.members[c._id]; });
      c.on("error", () => {});
    });
    p.on("error", (err) => {
      if (L.peer !== p) return;
      if (err.type === "unavailable-id") { join(); return; }
      if (/network|server-error|socket-error|socket-closed/.test(err.type)) later();
    });
    p.on("disconnected", () => { if (L.peer === p && L.isDir) setTimeout(() => { if (L.peer === p && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 2000); });
  }
  function join() {
    reset();
    const p = (L.peer = new Peer(KbsNet.peerConfig()));
    p.on("open", () => {
      const c = (L.conn = p.connect(DIR_ID, { reliable: true, serialization: "json" }));
      const t = setTimeout(() => { if (L.conn === c && !c.open) later(); }, 12000);
      c.on("open", () => { clearTimeout(t); sendReport(); });
      L.lastSum = Date.now();
      c.on("data", (m) => { if (m && m.t === "sum") { L.lastSum = Date.now(); if (L.onUpdate) L.onUpdate(m.s); } });
      c.on("close", () => { if (L.conn === c) later(); });
      c.on("error", () => {});
    });
    p.on("error", (err) => { if (L.peer !== p) return; if (err.type === "peer-unavailable" || /network|server-error|socket/.test(err.type)) later(); });
  }
  function sendReport() {
    const c = L.conn; if (!c || !c.open || !L.report) return;
    try { c.send({ t: "rep", r: Object.assign({ id: L.me }, L.report) }); } catch (e) {}
  }
  // máy giữ sổ: gộp báo cáo của mọi máy rồi gửi lại cho tất cả
  function publish() {
    const now = Date.now();
    const reps = Object.values(L.members).filter((m) => now - m.at < 14000).map((m) => m.r);
    if (L.report) reps.push(Object.assign({ id: L.me }, L.report));
    const seen = {}, rooms = {};
    reps.forEach((r) => { if (!r.admin) seen[r.id] = r; if (r.room && r.room.code) rooms[r.room.code] = r.room; });
    const people = Object.values(seen);
    const s = {
      online: people.length,
      playing: Object.values(rooms).reduce((n, r) => n + (r.phase >= 0 && !r.final ? r.online : 0), 0),
      rooms: Object.values(rooms).map((r) => ({ code: r.code, title: r.title, phase: r.phase, phaseName: r.phaseName, seated: r.seated, need: r.need, online: r.online, locked: !!r.locked, open: r.phase < 0 && !r.locked && r.seated < r.need, final: !!r.final })),
    };
    Object.values(L.members).forEach((m) => { try { m.c.open && m.c.send({ t: "sum", s }); } catch (e) {} });
    if (L.onUpdate) L.onUpdate(s);
  }
  window.KbsLobby = { start, update, isDir: () => L.isDir };
})();
