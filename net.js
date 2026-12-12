// Kết nối nhiều người chơi qua WebRTC (PeerJS). Người tạo phòng là máy chủ kiêm quản trò.
// Không cần máy chủ riêng: dùng dịch vụ kết nối công khai của PeerJS. ?signal=host:port để dùng máy chủ riêng.
(function () {
  const PREFIX = "kbsvn-v1-";
  const ADMIN_ID = PREFIX + "quanly-8e5ea29e9d5a"; // trang quản lý tổng nhận báo cáo của mọi phòng ở mã này

  function peerConfig() {
    const q = new URLSearchParams(location.search);
    const cfg = {
      debug: 1,
      config: {
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
          { urls: "stun:stun.cloudflare.com:3478" },
          // trạm chuyển tiếp miễn phí, chỉ dùng khi hai máy không nối thẳng được (vd. 4G)
          { urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turn:openrelay.metered.ca:443?transport=tcp"], username: "openrelayproject", credential: "openrelayproject" },
        ],
      },
    };
    const sig = q.get("signal");
    if (sig) {
      const [host, port] = sig.split(":");
      Object.assign(cfg, { host, port: Number(port || 9000), path: "/", secure: location.protocol === "https:" && !/^(localhost|127\.)/.test(host) });
    }
    // Cho phép cấu hình TURN qua window.KBS_TURN (mảng iceServers) để chơi qua mạng 4G/khắt khe.
    if (window.KBS_TURN) cfg.config.iceServers = cfg.config.iceServers.concat(window.KBS_TURN);
    return cfg;
  }

  function randomCode() {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "";
    for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)];
    return s;
  }

  // ---------- Máy chủ phòng ----------
  function Host(code, handlers) {
    this.code = code; this.h = handlers; this.conns = {}; // pid -> conn
    const self = this;
    // máy nào im quá 25 giây (tắt trang, mất sóng) thì coi như đã rời, để bảng người chơi hiện đúng
    this.reaper = setInterval(() => Object.keys(self.conns).forEach((pid) => { if (self.idle(pid) > 25000) try { self.conns[pid].close(); } catch (e) {} }), 5000);
    this.open();
  }
  Host.prototype.open = function () {
    const self = this;
    if (this.peer) try { this.peer.destroy(); } catch (e) {}
    const peer = (this.peer = new Peer(PREFIX + this.code, peerConfig()));
    peer.on("open", () => { self.everOpen = true; self.h.onOpen && self.h.onOpen(); });
    peer.on("error", (err) => {
      // mã đã mở rồi mà nối lại bị báo trùng: dịch vụ còn giữ mã cũ vài chục giây, cứ thử lại đúng mã đó (không đổi mã phòng giữa ván)
      if (err.type === "unavailable-id" && self.everOpen) {
        self.h.onError && self.h.onError("network", err);
        setTimeout(() => { if (peer.destroyed) self.open(); else if (peer.disconnected) try { peer.reconnect(); } catch (e) {} }, 4000);
        return;
      }
      if (err.type === "unavailable-id") return self.h.onError && self.h.onError("code-taken", err);
      if (err.type === "peer-unavailable") return; // trang quản lý chưa mở: bỏ qua
      if (err.type === "network" || err.type === "server-error" || err.type === "socket-error" || err.type === "socket-closed") {
        self.h.onError && self.h.onError("network", err);
        setTimeout(() => { if (peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 3000);
        return;
      }
      console.warn("peer error", err.type, err);
    });
    peer.on("disconnected", () => setTimeout(() => { if (!peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 2000));
    peer.on("connection", (conn) => {
      let pid = null;
      conn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;
        conn._seen = Date.now();
        if (msg.t === "hello") {
          pid = String(msg.pid || "").slice(0, 40); if (!pid) return;
          if (self.conns[pid] && self.conns[pid] !== conn) try { self.conns[pid].close(); } catch (e) {}
          self.conns[pid] = conn;
          self.h.onHello(pid, msg.name, conn, msg);
          return;
        }
        if (msg.t === "ping") { try { conn.send({ t: "pong" }); } catch (e) {} return; }
        if (pid && self.conns[pid] === conn) self.h.onMessage(pid, msg);
      });
      conn.on("close", () => { if (pid && self.conns[pid] === conn) { delete self.conns[pid]; self.h.onLeave(pid); } });
      conn.on("error", () => {});
    });
  };
  // bao lâu rồi không nghe máy này (người chơi hỏi mạch 5 giây/lần)
  Host.prototype.idle = function (pid) { const c = this.conns[pid]; return c && c.open ? Date.now() - (c._seen || 0) : Infinity; };
  Host.prototype.send = function (pid, msg) {
    const c = this.conns[pid]; if (c && c.open) try { c.send(msg); } catch (e) {}
  };
  Host.prototype.reject = function (conn, text) { try { conn.send({ t: "rejected", text }); setTimeout(() => conn.close(), 500); } catch (e) {} };
  // quay lại trang (mở khóa màn hình, chuyển từ ứng dụng khác về): nối lại ngay
  Host.prototype.wake = function () {
    const p = this.peer; if (!p) return;
    if (p.destroyed) this.open(); else if (p.disconnected) try { p.reconnect(); } catch (e) {}
  };
  Host.prototype.close = function () { clearInterval(this.reaper); try { this.peer.destroy(); } catch (e) {} };

  // ---------- Người chơi ----------
  function Client(code, pid, name, handlers) {
    this.code = code; this.pid = pid; this.name = name; this.h = handlers; this.closed = false; this.retry = 0; this.watch = handlers.watch;
    this.outbox = []; this.lastSeen = Date.now();
    const self = this;
    // kiểm tra mạch: 5 giây hỏi một lần, 15 giây không thấy chủ phòng trả lời thì nối lại
    this.beat = setInterval(() => {
      const c = self.conn; if (self.closed || !c || !c.open) return;
      try { c.send({ t: "ping" }); } catch (e) {}
      if (Date.now() - self.lastSeen > 15000) { self.lastSeen = Date.now(); try { c.close(); } catch (e) {} self.h.onStatus("lost"); self.scheduleRetry(); }
    }, 5000);
    this.start();
  }
  Client.prototype.start = function () {
    const self = this;
    const peer = (this.peer = new Peer(peerConfig()));
    peer.on("open", () => self.connect());
    peer.on("error", (err) => {
      if (err.type === "peer-unavailable") { self.h.onStatus("missing"); self.scheduleRetry(); return; }
      if (err.type === "network" || err.type === "server-error" || err.type === "socket-error") { self.h.onStatus("network"); self.scheduleRetry(true); return; }
      console.warn("peer error", err.type, err);
    });
    peer.on("disconnected", () => { if (!self.closed) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 2000); });
  };
  Client.prototype.connect = function () {
    const self = this; if (this.closed) return;
    this.h.onStatus("connecting");
    const conn = (this.conn = this.peer.connect(PREFIX + this.code, { reliable: true, serialization: "json" }));
    const timer = setTimeout(() => { if (!conn.open) { try { conn.close(); } catch (e) {} self.scheduleRetry(); } }, 12000);
    conn.on("open", () => {
      clearTimeout(timer); self.retry = 0;
      conn.send({ t: "hello", pid: self.pid, name: self.name, watch: self.watch || undefined });
      self.lastSeen = Date.now();
      // gửi nốt những gì bấm lúc đang mất kết nối
      const q = self.outbox.splice(0); q.forEach((m) => { try { conn.send(m); } catch (e) {} });
      self.h.onStatus("online");
    });
    conn.on("data", (msg) => { self.lastSeen = Date.now(); if (msg && msg.t === "pong") return; self.h.onMessage(msg); });
    conn.on("close", () => { clearTimeout(timer); if (!self.closed) { self.h.onStatus("lost"); self.scheduleRetry(); } });
    conn.on("error", () => {});
  };
  Client.prototype.scheduleRetry = function (newPeer) {
    const self = this; if (this.closed || this.retryTimer) return;
    const wait = Math.min(5000, 1500 * Math.pow(1.5, this.retry++));
    this.retryTimer = setTimeout(() => {
      self.retryTimer = null; if (self.closed) return;
      if (newPeer || self.peer.destroyed) { try { self.peer.destroy(); } catch (e) {} self.start(); }
      else if (self.peer.disconnected) { try { self.peer.reconnect(); } catch (e) {} setTimeout(() => self.connect(), 1500); }
      else self.connect();
    }, wait);
  };
  Client.prototype.send = function (msg) {
    if (this.conn && this.conn.open) { try { this.conn.send(msg); return true; } catch (e) {} }
    if (msg.t !== "voice") { this.outbox.push(msg); if (this.outbox.length > 30) this.outbox.shift(); }
    return false;
  };
  // quay lại trang: kiểm tra mạch ngay thay vì đợi 15-30 giây
  Client.prototype.wake = function () {
    const self = this; if (this.closed) return;
    const c = this.conn;
    if (this.peer && this.peer.destroyed) { clearTimeout(this.retryTimer); this.retryTimer = null; this.retry = 0; this.start(); return; }
    if (!c || !c.open) { clearTimeout(this.retryTimer); this.retryTimer = null; this.retry = 0; this.scheduleRetry(); return; }
    const t = Date.now(); try { c.send({ t: "ping" }); } catch (e) {}
    setTimeout(() => {
      if (self.closed || self.conn !== c || self.lastSeen >= t) return;
      try { c.close(); } catch (e) {}
      self.h.onStatus("lost"); clearTimeout(self.retryTimer); self.retryTimer = null; self.retry = 0; self.scheduleRetry();
    }, 4000);
  };
  Client.prototype.close = function () { this.closed = true; clearInterval(this.beat); try { this.peer.destroy(); } catch (e) {} };

  // ---------- Bản chạy trong Artifact của claude.ai: dùng kênh "room" thay WebRTC ----------
  // Tin gửi trên kênh đến được mọi người trong phòng; mỗi bên chỉ đọc phần ghi đúng tên mình.
  const CHUNK = 1000; // ký tự mỗi mẩu (tiếng Việt UTF-8 tối đa 3 byte/ký tự, giới hạn 4 KiB)
  const roomName = (code) => "kbs-" + code.toLowerCase();
  async function getRoom(code) {
    const room = await window.claude.use("room");
    if (!room) throw new Error("no-room");
    return room.join(roomName(code));
  }
  function emitBig(r, topic, base, json) {
    if (json.length <= CHUNK) return r.emit(topic, Object.assign({ d: json }, base)).catch(() => {});
    const id = Math.random().toString(36).slice(2, 9), n = Math.ceil(json.length / CHUNK);
    for (let k = 0; k < n; k++) r.emit(topic, Object.assign({ i: id, k, n, d: json.slice(k * CHUNK, (k + 1) * CHUNK) }, base)).catch(() => {});
  }
  function Assembler() { this.parts = {}; }
  Assembler.prototype.add = function (data) {
    if (!data || typeof data.d !== "string") return null;
    if (!data.i) { try { return JSON.parse(data.d); } catch (e) { return null; } }
    const p = (this.parts[data.i] = this.parts[data.i] || { n: data.n, got: 0, a: [], at: Date.now() });
    if (p.a[data.k] == null) { p.a[data.k] = data.d; p.got++; }
    if (p.got < p.n) return null;
    delete this.parts[data.i];
    Object.keys(this.parts).forEach((k) => { if (Date.now() - this.parts[k].at > 30000) delete this.parts[k]; });
    try { return JSON.parse(p.a.join("")); } catch (e) { return null; }
  };

  function RoomHost(code, handlers) { this.code = code; this.h = handlers; this.peerOf = {}; this.last = {}; this.asm = new Assembler(); this.open(); }
  RoomHost.prototype.open = async function () {
    const self = this;
    try { this.r = await getRoom(this.code); } catch (e) { self.h.onError && self.h.onError("network", e); return; }
    this.r.on("c2h", (m) => {
      const msg = self.asm.add(m.data); if (!msg || !msg.pid) return;
      const pid = String(msg.pid).slice(0, 40);
      if (msg.t === "hello") { self.peerOf[pid] = m.peer; delete self.last[pid]; self.h.onHello(pid, msg.name, { pid }, msg); return; }
      if (self.peerOf[pid] === m.peer) self.h.onMessage(pid, msg);
    });
    this.r.onPeers((ch) => ch.left.forEach((p) => {
      Object.keys(self.peerOf).forEach((pid) => { if (self.peerOf[pid] === p.peer) { delete self.peerOf[pid]; self.h.onLeave(pid); } });
    }));
    this.r.onConnection((on) => { if (!on) self.h.onError && self.h.onError("network"); else self.h.onOpen && self.h.onOpen(); });
    self.h.onOpen && self.h.onOpen();
  };
  RoomHost.prototype.send = function (pid, msg) {
    if (!this.r || !this.peerOf[pid]) return;
    const json = JSON.stringify(msg);
    if (msg.t === "view") { if (this.last[pid] === json) return; this.last[pid] = json; }
    emitBig(this.r, "h2c", { p: pid }, json);
  };
  RoomHost.prototype.reject = function (conn, text) { if (this.r) emitBig(this.r, "h2c", { p: conn.pid }, JSON.stringify({ t: "rejected", text })); };
  RoomHost.prototype.close = function () { try { this.r && this.r.leave(); } catch (e) {} };

  function RoomClient(code, pid, name, handlers) {
    this.code = code; this.pid = pid; this.name = name; this.h = handlers; this.watch = handlers.watch; this.asm = new Assembler(); this.got = false; this.start();
  }
  RoomClient.prototype.start = async function () {
    const self = this; this.h.onStatus("connecting");
    try { this.r = await getRoom(this.code); } catch (e) { this.h.onStatus("network"); setTimeout(() => self.start(), 4000); return; }
    this.r.on("h2c", (m) => {
      if (!m.data || m.data.p !== self.pid) return;
      const msg = self.asm.add(m.data); if (!msg) return;
      if (!self.got) { self.got = true; self.h.onStatus("online"); }
      self.h.onMessage(msg);
    });
    this.r.onConnection((on) => { if (on) self.hello(); else self.h.onStatus("lost"); });
    this.hello();
    let tries = 0;
    this.helloTimer = setInterval(() => {
      if (self.got) return clearInterval(self.helloTimer);
      if (++tries === 3) self.h.onStatus("missing");
      self.hello();
    }, 3000);
  };
  RoomClient.prototype.hello = function () { this.send({ t: "hello", name: this.name, watch: this.watch || undefined }); };
  RoomClient.prototype.send = function (msg) {
    if (!this.r || !this.r.connected()) return false;
    emitBig(this.r, "c2h", {}, JSON.stringify(Object.assign({ pid: this.pid }, msg)));
    return true;
  };
  RoomHost.prototype.idle = function (pid) { return this.peerOf[pid] ? 0 : Infinity; };
  RoomHost.prototype.wake = RoomClient.prototype.wake = function () {};
  RoomClient.prototype.close = function () { try { this.r && this.r.leave(); } catch (e) {} };

  // ---------- Máy chủ thật (WebSocket): phòng và luật chơi nằm trên máy chủ, ai tắt trang phòng cũng không sập ----------
  function serverUrl() {
    const q = new URLSearchParams(location.search);
    if (q.has("p2p")) return "";
    let u = q.get("server") || window.KBS_SERVER || "";
    if (u && !/^wss?:\/\//.test(u)) u = (location.protocol === "https:" ? "wss://" : "ws://") + u;
    if (u && !/\/ws$/.test(u)) u = u.replace(/\/+$/, "") + "/ws";
    return u;
  }
  // một đường nối WebSocket tự nối lại; dùng chung cho người chơi, sảnh và trang quản lý
  function Sock(handlers) {
    this.h = handlers; this.closed = false; this.retry = 0; this.lastSeen = Date.now(); this.outbox = []; this.waiters = {};
    const self = this;
    this.beat = setInterval(() => {
      const ws = self.ws; if (self.closed || !ws || ws.readyState !== 1) return;
      try { ws.send('{"t":"ping"}'); } catch (e) {}
      if (Date.now() - self.lastSeen > 15000) { self.lastSeen = Date.now(); try { ws.close(); } catch (e) {} }
    }, 5000);
    this.open();
  }
  Sock.prototype.open = function () {
    const self = this; if (this.closed) return;
    let ws; try { ws = this.ws = new WebSocket(serverUrl()); } catch (e) { this.later(); return; }
    this.h.onStatus && this.h.onStatus("connecting");
    const timer = setTimeout(() => { if (ws.readyState !== 1) try { ws.close(); } catch (e) {} }, 10000);
    ws.onopen = () => {
      clearTimeout(timer); self.retry = 0; self.lastSeen = Date.now();
      self.h.onOpen && self.h.onOpen();
      const q = self.outbox.splice(0); q.forEach((m) => self.raw(m));
    };
    ws.onmessage = (ev) => {
      self.lastSeen = Date.now();
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || m.t === "pong") return;
      const w = self.waiters[m.t]; if (w) { delete self.waiters[m.t]; w(m); return; }
      self.h.onMessage && self.h.onMessage(m);
    };
    ws.onclose = () => { clearTimeout(timer); if (self.ws !== ws || self.closed) return; self.h.onStatus && self.h.onStatus("lost"); self.later(); };
    ws.onerror = () => {};
  };
  Sock.prototype.later = function () {
    const self = this; if (this.closed || this.retryTimer) return;
    const wait = Math.min(5000, 800 * Math.pow(1.6, this.retry++));
    this.retryTimer = setTimeout(() => { self.retryTimer = null; self.open(); }, wait);
  };
  Sock.prototype.raw = function (m) { const ws = this.ws; if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(m)); return true; } catch (e) {} } return false; };
  Sock.prototype.send = function (m, queue) {
    if (this.raw(m)) return true;
    if (queue) { this.outbox.push(m); if (this.outbox.length > 30) this.outbox.shift(); }
    return false;
  };
  // hỏi rồi chờ đúng một câu trả lời cùng loại (vd. xin vé vào kênh thoại)
  Sock.prototype.ask = function (m, timeout) {
    const self = this;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { delete self.waiters[m.t]; rej(new Error("timeout")); }, timeout || 10000);
      self.waiters[m.t] = (r) => { clearTimeout(t); res(r); };
      if (!self.raw(m)) { clearTimeout(t); delete self.waiters[m.t]; rej(new Error("offline")); }
    });
  };
  Sock.prototype.wake = function () {
    const self = this; if (this.closed) return;
    const ws = this.ws;
    if (!ws || ws.readyState > 1) { clearTimeout(this.retryTimer); this.retryTimer = null; this.retry = 0; this.open(); return; }
    if (ws.readyState !== 1) return;
    const t = Date.now(); this.raw({ t: "ping" });
    setTimeout(() => { if (!self.closed && self.ws === ws && self.lastSeen < t) try { ws.close(); } catch (e) {} }, 4000);
  };
  Sock.prototype.close = function () { this.closed = true; clearInterval(this.beat); clearTimeout(this.retryTimer); try { this.ws && this.ws.close(); } catch (e) {} };

  // người chơi (kể cả chủ phòng) nối tới máy chủ; handlers.create = dữ liệu vụ án khi tạo phòng mới
  function ServerClient(code, pid, name, handlers) {
    this.code = code; this.pid = pid; this.name = name; this.h = handlers; this.watch = handlers.watch; this.create = handlers.create || null; this.got = false;
    const self = this;
    this.sock = new Sock({
      onOpen() { self.sock.raw({ t: "hello", room: self.code, pid: self.pid, name: self.name, watch: self.watch || undefined, create: self.got ? undefined : self.create || undefined, auth: self.got || !self.create ? undefined : self.h.auth || undefined, vip: self.h.vip || undefined }); },
      onStatus(s) { if (s === "connecting" && self.got) return; self.h.onStatus(s); },
      onMessage(m) {
        if (m.t === "taken") { self.h.onTaken && self.h.onTaken(); return; }
        if (m.t === "needVip") { self.close(); self.h.onNeedVip && self.h.onNeedVip(m.text); return; }
        if (m.t === "needLogin") { self.close(); self.h.onNeedLogin && self.h.onNeedLogin(m.text); return; }
        if (m.t === "view" && !self.got) { self.got = true; self.create = null; }
        if (m.t === "view" || m.t === "fx") { if (!self.online) { self.online = true; self.h.onStatus("online"); } }
        if (m.t === "rejected") self.close();
        self.h.onMessage(m);
      },
    });
    const st = this.sock.h.onStatus; this.sock.h.onStatus = (s) => { if (s !== "online") self.online = false; st(s); };
  }
  ServerClient.prototype.send = function (msg) { return this.sock.send(msg, msg.t !== "voice"); };
  ServerClient.prototype.ask = function (msg, t) { return this.sock.ask(msg, t); };
  ServerClient.prototype.wake = function () { this.sock.wake(); };
  ServerClient.prototype.close = function () { this.sock.close(); };
  Object.defineProperty(ServerClient.prototype, "conn", { get() { const self = this; return { close() { try { self.sock.ws && self.sock.ws.close(); } catch (e) {} } }; } });

  const inArtifact = /[?&]roommode/.test(location.search) || /claudeusercontent\.com$|claude\.ai$/.test(location.hostname) || (!!(window.claude && window.claude.use) && !/^(localhost|127\.)/.test(location.hostname));
  if (!inArtifact && serverUrl()) { window.KbsNet = { Client: ServerClient, Sock, randomCode, mode: "server", serverUrl, peerConfig, PREFIX }; return; }
  window.KbsNet = inArtifact ? { Host: RoomHost, Client: RoomClient, randomCode, mode: "room", peerConfig, PREFIX } : { Host, Client, randomCode, mode: "p2p", peerConfig, PREFIX, ADMIN_ID };
})();
