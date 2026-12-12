// Trang quản lý tổng: mọi máy chủ phòng tự gọi về đây, báo tình hình và nhận lệnh (sau khi kiểm tra mã quản lý).
(function () {
  const HASH = "2dc8f04c134cf788ebcaa72f4ed36a5c5e3556e35ccc48ec0f95559276339c07";
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sha256 = async (t) => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t))); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join(""); };
  const Q = new URLSearchParams(location.search);
  let KEY = null, peer = null;
  const rooms = {}; // code -> { info, conn, at, gone }
  const sig = Q.get("signal");

  function log(t) { const el = $("#log"); el.innerHTML = "<div>" + new Date().toLocaleTimeString("vi-VN") + " · " + esc(t) + "</div>" + el.innerHTML; }

  async function login(k) {
    if (!k) return;
    if (KbsNet.mode !== "server" && (await sha256(k)) !== HASH) { $("#loginErr").textContent = "Mã quản lý không đúng."; return; } // có máy chủ: máy chủ tự kiểm mã
    KEY = k; try { localStorage.setItem("kbs-admin-key", k); } catch (e) {}
    $("#login").hidden = true; $("#main").hidden = false; $("#logoutBtn").hidden = false;
    open();
    setInterval(render, 1000);
    KbsLobby.update({ kind: "admin", admin: true });
    KbsLobby.start("quanly", (sum) => { $("#sVisit").textContent = sum.online; });
  }
  $("#loginBtn").onclick = () => login($("#keyIn").value.trim());
  $("#keyIn").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#loginBtn").click(); });
  window.__ql = { get rooms() { return rooms; } };
  $("#logoutBtn").onclick = () => { try { localStorage.removeItem("kbs-admin-key"); } catch (e) {} location.reload(); };

  function setNet(t, ok) { const el = $("#netState"); el.textContent = t; el.style.background = ok ? "rgba(60,160,90,.35)" : "rgba(180,60,60,.35)"; }

  // có máy chủ thật: hỏi thẳng máy chủ danh sách phòng và gửi lệnh qua máy chủ
  let sock = null;
  function openServer() {
    setNet("Đang kết nối…", false);
    sock = new KbsNet.Sock({
      onOpen() { sock.raw({ t: "admin", key: KEY }); },
      onStatus(s) { if (s === "lost") setNet("Mất kết nối với máy chủ, đang thử lại…", false); },
      onMessage(m) {
        if (m.t === "setKey") { $("#keyMsg").textContent = m.ok ? "✓ Đã đổi mã. Từ giờ đăng nhập và link xem bí mật dùng mã mới." : m.text; if (m.ok) { KEY = $("#newKey1").value; try { localStorage.setItem("kbs-admin-key", KEY); } catch (e) {} $("#newKey1").value = $("#newKey2").value = ""; } return; }
        if (m.t === "slots") { SLOTS = m.slots || {}; lastDetail = ""; render(); return; }
        if (m.t === "vipPass") { if (m.err) alert(m.err); else { newPass[m.code] = m.pass; log("Đã đổi mật khẩu " + m.code + "."); lastDetail = ""; render(); } return; }
        if (m.t === "sheet") { $("#sheetMsg").textContent = m.err ? "⚠️ " + m.err : m.on ? "✓ Đã nối Google Sheet, đã chép " + m.sent + " đánh giá." + (m.at ? " Lần cuối " + new Date(m.at).toLocaleString("vi-VN") + "." : "") : "Chưa nối Google Sheet."; return; }
        if (m.t === "feedback") { FB = m.add ? FB.concat(m.list || []) : (m.list || []); renderFb(); if (m.add) log("Có đánh giá mới " + (m.list[0] || {}).stars + "★ ở phòng " + (m.list[0] || {}).room + "."); return; }
        if (m.t === "adminOk") { sock.raw({ t: "feedback" }); $("#keyBox").hidden = false; setNet("● Đang theo dõi mọi phòng trên máy chủ", true); log("Trang quản lý đã sẵn sàng."); return; }
        if (m.t === "adminErr") { // sai mã: về ô đăng nhập
          try { localStorage.removeItem("kbs-admin-key"); } catch (e) {}
          sock.close(); $("#main").hidden = true; $("#login").hidden = false; $("#loginErr").textContent = m.text; return;
        }
        if (m.t === "closed" && rooms[m.code]) { delete rooms[m.code]; log("Đã đóng phòng " + m.code + "."); render(); return; }
        if (m.t !== "rooms") return;
        const seen = {};
        (m.list || []).forEach((info) => { seen[info.code] = 1; if (!rooms[info.code]) log("Phòng " + info.code + " đang mở."); rooms[info.code] = { info, conn: { open: true }, at: Date.now(), gone: false }; });
        Object.keys(rooms).forEach((c) => { if (!seen[c]) delete rooms[c]; });
        render();
      },
    });
  }
  // đánh giá sau ván (máy chủ lưu ở DATA_DIR/feedback.jsonl)
  let FB = [];
  function renderFb() {
    const n = FB.length, avg = n ? FB.reduce((a, f) => a + f.stars, 0) / n : 0;
    $("#fbSum").textContent = n ? "· " + n + " lượt, trung bình " + avg.toFixed(1) + "★" : "· chưa có";
    const cnt = {}; FB.forEach((f) => (f.tags || []).forEach((t) => (cnt[t] = (cnt[t] || 0) + 1)));
    $("#fbTags").textContent = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map((t) => t + " (" + cnt[t] + ")").join(" · ");
    $("#fbList").innerHTML = FB.slice().reverse().map((f) => '<div style="border-top:1px solid var(--line);padding:8px 0"><b style="color:var(--gold)">' + "★".repeat(f.stars) + "</b><span class=hint>" + "★".repeat(5 - f.stars) + "</span> · <b>" + esc(f.name) + "</b> <span class=hint>(" + esc(f.room) + " · " + esc(f.title || f.caseId) + " · " + new Date(f.at).toLocaleString("vi-VN") + ")</span>" + ((f.tags || []).length ? '<div class="hint">' + esc(f.tags.join(", ")) + "</div>" : "") + (f.text ? "<div>" + esc(f.text) + "</div>" : "") + "</div>").join("") || '<p class="hint">Chưa có đánh giá nào.</p>';
  }
  $("#sheetBtn").onclick = () => {
    if (!sock || !sock.send({ t: "sheetUrl", url: $("#sheetUrl").value.trim() })) { alert("Trang quản lý chưa nối máy chủ."); return; }
    $("#sheetUrl").value = ""; $("#sheetMsg").textContent = "Đang chép đánh giá sang Google Sheet…";
  };
  // đổi mã quản lý (chỉ khi có máy chủ): mã mới chỉ lưu dạng băm trên máy chủ
  $("#keyBtn").onclick = () => {
    const a = $("#newKey1").value, b = $("#newKey2").value;
    if (a.length < 10) { $("#keyMsg").textContent = "Mã mới phải dài ít nhất 10 ký tự."; return; }
    if (a !== b) { $("#keyMsg").textContent = "Hai lần nhập mã mới không khớp."; return; }
    if (!sock || !sock.send({ t: "setKey", key: KEY, newKey: a })) { $("#keyMsg").textContent = "Đang mất kết nối với máy chủ, thử lại sau."; return; }
    $("#keyMsg").textContent = "Đang đổi…";
  };
  function open() {
    if (KbsNet.mode === "server") { openServer(); return; }
    if (peer) try { peer.destroy(); } catch (e) {}
    setNet("Đang kết nối…", false);
    peer = new Peer(KbsNet.ADMIN_ID, KbsNet.peerConfig());
    peer.on("open", () => { setNet("● Đang nhận báo cáo từ các phòng", true); log("Trang quản lý đã sẵn sàng."); });
    peer.on("error", (err) => {
      if (err.type === "unavailable-id") { setNet("Trang quản lý đang mở ở tab hoặc máy khác. Đóng chỗ đó đi, trang này tự thử lại…", false); setTimeout(open, 8000); return; }
      if (/network|server-error|socket-error|socket-closed/.test(err.type)) { setNet("Mất kết nối, đang thử lại…", false); setTimeout(() => { if (peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) {} else if (peer.destroyed) open(); }, 3000); }
    });
    peer.on("disconnected", () => { setNet("Mất kết nối, đang thử lại…", false); setTimeout(() => { if (!peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 2000); });
    peer.on("connection", (conn) => {
      let code = null;
      conn.on("open", () => conn.send({ t: "auth", key: KEY }));
      conn.on("data", (m) => {
        if (m && m.t === "closed" && m.code && rooms[m.code]) { delete rooms[m.code]; log("Đã đóng phòng " + m.code + "."); render(); return; }
        if (!m || m.t !== "room" || !m.info || !m.info.code) return;
        if (code && code !== m.info.code) delete rooms[code];
        code = String(m.info.code);
        const r = rooms[code];
        if (!r || r.gone) log("Phòng " + code + " đã kết nối.");
        rooms[code] = { info: m.info, conn, at: Date.now(), gone: false };
        render();
      });
      conn.on("close", () => { if (code && rooms[code] && rooms[code].conn === conn) { rooms[code].gone = Date.now(); log("Mất liên lạc với phòng " + code + "."); render(); } });
      conn.on("error", () => {});
    });
  }

  function cmd(code, c) {
    const r = rooms[code]; if (!r || !r.conn || !r.conn.open) { alert("Phòng này đang mất liên lạc hoặc đã đóng."); return; }
    if (sock) { if (!sock.send({ t: "cmd", code, cmd: c })) alert("Đang mất kết nối với máy chủ, thử lại sau ít giây."); return; }
    try { r.conn.send({ t: "cmd", cmd: c }); } catch (e) {}
  }
  const mmss = (ms) => { if (ms == null) return ""; const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const when = (iso) => { if (!iso) return ""; const d = new Date(iso); return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + d.toLocaleDateString("vi-VN"); };
  function roomLink(code) {
    const u = new URL("index.html", location.href);
    u.searchParams.set("room", code); u.searchParams.set("xem", KEY);
    if (sig) u.searchParams.set("signal", sig);
    if (Q.get("server")) u.searchParams.set("server", Q.get("server")); // chạy thử với máy chủ khác
    return u.toString();
  }

  // ---------- phòng cố định (sảnh chờ): danh sách từ máy chủ, chưa có thì lấy từ slots.js ----------
  function slotList() {
    const all = SLOTS || window.KBS_SLOTS || {}, out = [];
    Object.keys(all).forEach((id) => {
      const S = all[id];
      (S.vip || []).forEach((v, i) => out.push({ code: v.code, label: S.vip.length === 1 && !(S.free || []).length ? "Phòng chờ" : "VIP " + (i + 1), vip: v, caseId: id, price: S.price }));
      (S.free || []).forEach((c, i) => out.push({ code: c, label: (S.free.length === 1 ? "Phòng chờ" : "Phòng " + (i + 1)), caseId: id }));
    });
    return out;
  }
  let SLOTS = null, sel = null, lastGrid = "", lastDetail = "";
  const newPass = {}; // mã phòng VIP -> mật khẩu vừa tạo (chỉ hiện trên trang này)
  function stateOf(r) {
    if (!r) return { st: "empty", lbl: "Trống" };
    const i = r.info;
    if (r.gone) return { st: "end", lbl: "Mất liên lạc" };
    if (i.final) return { st: "end", lbl: "Vừa chơi xong" };
    if (i.phase >= 0) return { st: "play", lbl: i.paused ? "⏸ Tạm dừng" : "Đang chơi" };
    return { st: "wait", lbl: i.locked ? "🔒 Đang chờ" : "Đang chờ" };
  }
  const online = (i) => i.players.filter((p) => p.online).length + i.watchers.filter((w) => w.online && !w.admin && !w.host).length + (i.watchers.some((w) => w.host && w.online) ? 1 : 0);
  // phòng cần xem: đang chơi mà có người rớt mạng, hoặc bị dừng quá lâu
  function warnOf(r) {
    if (!r || r.gone) return r && r.gone ? "Mất liên lạc với phòng" : "";
    const i = r.info; if (i.phase < 0 || i.final) return "";
    const off = i.players.filter((p) => !p.online).length;
    if (off) return off + " người rớt mạng";
    if (i.paused) return "Đang tạm dừng";
    if (!online(i)) return "Không còn ai trong phòng";
    return "";
  }
  function tile(code, label, vip) {
    const r = rooms[code], s = stateOf(r), i = r && r.info, w = warnOf(r);
    const need = i ? Math.max(i.players.length, 5) : 5, ps = i ? i.players : [];
    const seats = '<div class="seats">' + Array.from({ length: need }, (_, k) => '<span class="seat' + (ps[k] ? (ps[k].online ? " f" : " off") : "") + '"></span>').join("") + "</div>";
    const host = i && (i.players.find((p) => p.host) || i.watchers.find((x) => x.host));
    const left = i && i.remaining != null && i.phase >= 0 && !i.final ? mmss(i.paused ? i.remaining : i.remaining - (Date.now() - r.at)) : "";
    const meta = !i ? '<span class="dim">Chưa ai mở</span>' : "<b>" + ps.length + "</b> người" + (i.phase >= 0 && !i.final ? " · " + esc(i.phaseName) + (left ? " · còn " + left : "") : "") + "<br>" + (host ? "👑 " + esc(host.name) : "");
    return '<button class="tile' + (vip ? " vip" : "") + (s.st === "play" ? " playing" : "") + (w ? " warn" : "") + (sel === code ? " sel" : "") + '" data-sel="' + esc(code) + '"><div class="hd"><span class="no">' + esc(label) + '</span><span class="chip2 ' + s.st + '">' + s.lbl + "</span></div>" + seats + '<div class="meta">' + meta + "</div>" + (w ? '<div class="why">⚠ ' + esc(w) + "</div>" : "") + "</button>";
  }
  function render() {
    Object.keys(rooms).forEach((c) => { if (rooms[c].gone && Date.now() - rooms[c].gone > 120000) delete rooms[c]; });
    const sl = slotList(), inSlot = {}; sl.forEach((x) => (inSlot[x.code] = x));
    const live = Object.values(rooms).filter((r) => !r.gone), others = Object.keys(rooms).filter((c) => !inSlot[c]).sort();
    const states = sl.map((x) => stateOf(rooms[x.code]).st).concat(others.map((c) => stateOf(rooms[c]).st));
    $("#sPlaying").textContent = states.filter((x) => x === "play").length;
    $("#sWait").textContent = states.filter((x) => x === "wait").length;
    $("#sEmpty").textContent = states.filter((x) => x === "empty").length;
    $("#sOnline").textContent = live.reduce((n, r) => n + online(r.info), 0);
    $("#sVoice").textContent = live.reduce((n, r) => n + r.info.players.filter((p) => p.online && p.voice && !p.muted).length, 0);
    const warns = sl.map((x) => x.code).concat(others).filter((c) => warnOf(rooms[c])).length;
    $("#sWarn").textContent = warns; $("#sWarnBox").classList.toggle("alert", warns > 0);
    const vips = sl.filter((x) => x.vip), frees = sl.filter((x) => !x.vip);
    const price = (vips[0] && vips[0].price) || "";
    let html = "";
    if (vips.length) html += '<div class="qsec">' + (vips.length === 1 && !frees.length ? "🔑 Phòng chờ (có mật khẩu)" : "👑 Phòng VIP") + (price ? " <small>" + esc(price) + "</small>" : "") + '</div><div class="qgrid">' + vips.map((x) => tile(x.code, x.label, true)).join("") + "</div>";
    if (frees.length) html += '<div class="qsec">🚪 ' + (frees.length === 1 ? "Phòng chờ" : "Phòng thường <small>miễn phí</small>") + '</div><div class="qgrid">' + frees.map((x) => tile(x.code, x.label)).join("") + "</div>";
    if (others.length || !sl.length) html += '<div class="qsec">🗂 Phòng khác <small>vụ không có sảnh chờ</small></div>' + (others.length ? '<div class="qgrid">' + others.map((c) => tile(c, "Phòng " + c)).join("") + "</div>" : '<p class="dim" style="font-size:13px">Không có phòng nào.</p>');
    if (html !== lastGrid) { lastGrid = html; $("#grid").innerHTML = html; }
    renderDetail(inSlot);
  }
  function renderDetail(inSlot) {
    const box = $("#detail");
    if (!sel) { const h = '<div class="empty-d">👈 Bấm vào một phòng để xem người chơi và điều khiển phòng đó.</div>'; if (h !== lastDetail) { lastDetail = h; box.innerHTML = h; } return; }
    const code = sel, r = rooms[code], i = r && !r.gone && r.info, slot = (inSlot || {})[code], s = stateOf(r), label = slot ? slot.label : "Phòng " + code;
    const left = i && i.remaining != null && i.phase >= 0 && !i.final ? mmss(i.paused ? i.remaining : i.remaining - (Date.now() - r.at)) : "";
    const playing = i && i.phase >= 0 && !i.final, C = esc(code);
    let h = '<div class="row" style="justify-content:space-between;gap:8px"><h2>' + esc(label) + '</h2><span class="chip2 ' + s.st + '">' + s.lbl + '</span><button class="btn small ghost closeD" data-a="closeD">✕</button></div>' +
      '<div class="sub">Mã phòng <b>' + C + "</b>" + (i ? " · " + esc(i.title) + (playing ? " · " + esc(i.phaseName) + " (" + (i.phase + 1) + "/" + i.total + ")" + (left ? " · còn " + left : "") : "") : "") + "</div>";
    const w = warnOf(r); if (w) h += '<div class="why danger" style="font-size:13px;margin-bottom:6px">⚠ ' + esc(w) + "</div>";
    if (!i) h += '<p class="muted" style="font-size:14px">' + (r && r.gone ? "Mất liên lạc với phòng này." : "Phòng đang trống, chưa ai mở.") + "</p>";
    else {
      h += '<div class="ctl">' +
        (playing ? '<button class="btn small" data-a="pause">' + (i.paused ? "▶ Chạy tiếp" : "⏸ Tạm dừng") + '</button><button class="btn small" data-a="add">➕ Thêm 5 phút</button><button class="btn small" data-a="next">⏭ Sang vòng tiếp</button>' : "") +
        '<button class="btn small ghost" data-a="lock">' + (i.locked ? "🔓 Mở khóa" : "🔒 Khóa phòng") + "</button>" +
        (i.phase < 0 && i.ver >= 2 ? '<button class="btn small ' + (i.missingOk ? "gold" : "ghost") + '" data-a="missing" title="Cho phòng này bắt đầu khi chưa đủ người, để thử kịch bản">' + (i.missingOk ? "🧪 Đang cho chơi thiếu người (bấm để tắt)" : "🧪 Cho chơi thiếu người") + "</button>" : "") +
        '<a class="btn small primary" target="_blank" rel="noopener" href="' + esc(roomLink(code)) + '">👁 Vào xem bí mật</a>' +
        '<button class="btn small ghost danger" data-a="close">❌ Đóng phòng</button></div>';
      h += '<div class="blk"><b>NGƯỜI CHƠI (' + i.players.length + ")</b>" + (i.players.length ? i.players.map((p) => '<div class="prow' + (p.online ? "" : " off") + '"><span class="dot"></span><div class="nm">' + (p.host ? "👑 " : "") + esc(p.name) + "<small>" + (p.char ? esc(p.char) : "chưa chọn vai") + (p.online ? "" : " · rớt mạng") + "</small></div>" +
          (p.voice && p.online ? (p.muted ? '<span class="dim" title="Đã tắt mic">🎙✕</span>' : '<button class="btn small ghost" title="Tắt mic người này" data-a="muteP" data-p="' + esc(p.pid) + '">🔇</button>') : "") +
          (!p.host ? '<button class="btn small ghost danger" title="Mời ra khỏi phòng" data-a="kick" data-p="' + esc(p.pid) + '" data-n="' + esc(p.name) + '">🚪</button>' : "") + "</div>").join("") : '<p class="dim" style="font-size:13px;margin:0">Chưa có ai.</p>');
      const ws = i.watchers.filter((x) => !x.admin);
      if (ws.length) h += '<b style="margin-top:10px">NGƯỜI XEM (' + ws.length + ")</b>" + ws.map((x) => '<div class="prow' + (x.online ? "" : " off") + '"><span class="dot"></span><div class="nm">👁 ' + esc(x.name) + "<small>" + (x.host ? "chủ phòng đang xem" : "người xem") + (x.online ? "" : " · rớt mạng") + "</small></div>" +
        (!x.host ? '<button class="btn small ghost danger" title="Mời người xem ra khỏi phòng" data-a="kickW" data-p="' + esc(x.pid) + '" data-n="' + esc(x.name) + '">🚪</button>' : "") + "</div>").join("");
      if (i.watchers.some((x) => x.admin && x.online)) h += '<p class="hint">🗝 Bạn đang có mặt (xem bí mật) trong phòng này.</p>';
      h += "</div>";
      h += '<div class="blk"><b>NHẮN CHO PHÒNG NÀY</b><div class="row2"><input class="input" maxlength="300" placeholder="Ví dụ: còn 10 phút nhé" data-ann="' + C + '"><button class="btn small gold" data-a="announce">Gửi</button></div></div>';
      if (i.owner) h += '<div class="blk"><b>NGƯỜI MỞ PHÒNG</b><div class="row2" style="align-items:center"><div style="flex:1;min-width:0;font-size:14px">' + esc(i.owner.name) + '<br><span class="dim" style="font-size:12px">' + esc(i.owner.email) + '</span></div><button class="btn small ghost danger" data-a="banOwner" data-n="' + esc(i.owner.email) + '">⛔ Chặn</button></div></div>';
    }
    if (slot && slot.vip) {
      const v = slot.vip;
      h += '<div class="blk"><b>' + (slot.label === "Phòng chờ" ? "MẬT KHẨU PHÒNG" : "PHÒNG VIP") + '' + (slot.price ? " · " + esc(slot.price).toUpperCase() : "") + "</b>" +
        '<div class="row2" style="align-items:center;margin-bottom:8px"><span class="hint" style="flex:1;margin:0">' + (v.open ? "🔓 Đang MỞ: vào không cần mật khẩu" : "🔒 Đang khóa bằng mật khẩu") + '</span><button class="btn small ' + (v.open ? "primary" : "ghost") + '" data-a="vipOpen">' + (v.open ? "🔒 Bật lại mật khẩu" : "🔓 Mở, bỏ mật khẩu") + "</button></div>" +
        '<textarea class="input" rows="3" maxlength="500" data-note="' + C + '" placeholder="Ghi chú: ai đã trả tiền, lúc nào, nhóm mấy người…" style="width:100%;resize:vertical">' + esc(v.note || "") + "</textarea>" +
        '<div class="row2" style="align-items:center;margin-top:6px"><span class="hint" style="flex:1;margin:0">' + (v.noteAt ? "Ghi lúc " + esc(when(v.noteAt)) : "Chưa có ghi chú") + '</span><button class="btn small" data-a="saveNote">💾 Lưu ghi chú</button></div>' +
        (newPass[code] ? '<div class="newpass">' + esc(newPass[code]) + '</div><div class="row2"><button class="btn small gold" data-a="copyPass" style="flex:1;justify-content:center">📋 Chép mật khẩu</button></div><p class="hint">Gửi mật khẩu này cho nhóm vừa trả tiền. Mật khẩu cũ đã hết tác dụng. Người đang ở trong phòng không bị ảnh hưởng.</p>' : "") +
        '<div class="row2" style="margin-top:8px"><input class="input" data-vp="' + C + '" maxlength="40" autocomplete="off" placeholder="Mật khẩu tự đặt (để trống = tạo ngẫu nhiên)" style="flex:1"></div>' +
        '<div class="row2" style="margin-top:6px"><button class="btn small primary" data-a="vipPass" style="flex:1;justify-content:center">🔁 Đổi mật khẩu phòng</button></div>' +
        '<p class="hint">Tự đặt: chỉ dùng chữ không dấu và số, ít nhất 4 ký tự, không phân biệt hoa thường.</p>' +
        '<p class="hint">' + (v.passAt ? "Đổi lần cuối: " + esc(when(v.passAt)) + ". " : "") + "Đổi sau mỗi nhóm để nhóm cũ không vào lại được.</p></div>";
    }
    const f = document.activeElement, typing = f && box.contains(f) && /INPUT|TEXTAREA/.test(f.tagName);
    if (h !== lastDetail && !typing) { lastDetail = h; box.innerHTML = h; }
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-sel]");
    if (t) { sel = t.dataset.sel; lastGrid = ""; render(); $("#detail").classList.add("open"); return; }
    const b = e.target.closest("[data-a]"); if (!b) return;
    const a = b.dataset.a, code = sel; if (a === "closeD") { $("#detail").classList.remove("open"); return; }
    if (!code) return;
    const r = rooms[code];
    if (a === "vipPass") {
      if (!sock) { alert("Cần máy chủ để đổi mật khẩu VIP."); return; }
      const inp = document.querySelector('[data-vp="' + code + '"]'), mine = inp ? inp.value.trim() : "";
      if (mine && /[^A-Za-z0-9\s-]/.test(mine)) { alert("Mật khẩu chỉ dùng chữ không dấu và số."); return; }
      if (mine && mine.replace(/[^A-Za-z0-9]/g, "").length < 4) { alert("Mật khẩu phải có ít nhất 4 chữ/số."); return; }
      if (!confirm((mine ? "Đặt mật khẩu \"" + mine + "\" cho phòng này?" : "Tạo mật khẩu ngẫu nhiên cho phòng này?") + " Mật khẩu cũ sẽ hết tác dụng ngay.")) return;
      if (inp) inp.value = "";
      if (!sock.send({ t: "vipPass", code, pass: mine || undefined })) alert("Đang mất kết nối với máy chủ, thử lại sau."); return;
    }
    if (a === "vipOpen") {
      const sl = (inSlot || {})[code], on = !(sl && sl.vip && sl.vip.open);
      if (!sock || !confirm(on ? "Mở phòng này: ai có mã phòng cũng vào được, không cần mật khẩu?" : "Bật lại mật khẩu cho phòng này?")) return;
      if (!sock.send({ t: "vipOpen", code, on })) alert("Đang mất kết nối với máy chủ, thử lại sau."); return;
    }
    if (a === "copyPass") { const p = newPass[code]; if (navigator.clipboard) navigator.clipboard.writeText(p).then(() => log("Đã chép mật khẩu " + code + ".")); return; }
    if (a === "saveNote") {
      const ta = document.querySelector('[data-note="' + code + '"]'); if (!sock || !ta) return;
      if (sock.send({ t: "vipNote", code, note: ta.value })) { ta.blur(); log("Đã lưu ghi chú " + code + "."); } else alert("Đang mất kết nối với máy chủ, thử lại sau.");
      return;
    }
    if (!r) return;
    if (a === "pause") cmd(code, { t: "pause", on: !r.info.paused });
    else if (a === "add") cmd(code, { t: "add" });
    else if (a === "next") { if (confirm("Chuyển phòng " + code + " sang vòng tiếp theo?")) cmd(code, { t: "next" }); }
    else if (a === "lock") cmd(code, { t: "lock", on: !r.info.locked });
    else if (a === "missing") cmd(code, { t: "allowMissing", on: !r.info.missingOk });
    else if (a === "close") { if (confirm("Đóng hẳn phòng " + code + "? Mọi người trong phòng sẽ bị đưa về trang chủ, ván đang chơi mất luôn.")) closeRoom(code); }
    else if (a === "banOwner") { if (confirm("Chặn tài khoản " + b.dataset.n + "? Tài khoản này sẽ không tạo phòng được nữa, phòng " + code + " bị đóng.")) cmd(code, { t: "banOwner" }); }
    else if (a === "kickW") { if (confirm("Mời người xem " + b.dataset.n + " ra khỏi phòng " + code + "? Máy đó sẽ không vào lại được phòng này.")) cmd(code, { t: "kickW", pid: b.dataset.p }); }
    else if (a === "muteP") cmd(code, { t: "muteP", pid: b.dataset.p });
    else if (a === "kick") { if (confirm("Mời " + b.dataset.n + " ra khỏi phòng " + code + "? Máy đó sẽ không vào lại được phòng này.")) cmd(code, { t: "kick", pid: b.dataset.p }); }
    else if (a === "announce") {
      const inp = document.querySelector('[data-ann="' + code + '"]'); const t = inp && inp.value.trim(); if (!t) return;
      cmd(code, { t: "announce", text: t }); inp.value = ""; inp.blur(); log("Đã gửi thông báo tới phòng " + code + ".");
    }
    render();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset && e.target.dataset.ann) { const b = document.querySelector('#detail [data-a="announce"]'); b && b.click(); } });
  try { $("#newName").value = localStorage.getItem("kbs-admin-name") || ""; } catch (e) {}
  $("#newBtn").onclick = () => {
    const name = $("#newName").value.trim() || "Quản lý";
    try { localStorage.setItem("kbs-admin-name", name); } catch (e) {}
    const u = new URL("index.html", location.href);
    u.searchParams.set("tao", "1"); u.searchParams.set("ten", name);
    if ($("#newWatch").checked) u.searchParams.set("chixem", "1");
    if (sig) { u.searchParams.set("signal", sig); u.searchParams.set("dev", "1"); }
    window.open(u.toString(), "_blank");
    log("Đã mở tab tạo phòng mới.");
  };
  // đóng phòng. Máy chủ phòng chạy bản cũ (chưa biết lệnh đóng): mời hết người ra và khóa phòng
  function closeRoom(code) {
    const r = rooms[code]; if (!r) return;
    cmd(code, { t: "close" });
    if ((r.info.ver || 1) < 2) {
      cmd(code, { t: "lock", on: true });
      r.info.players.filter((p) => !p.host).forEach((p) => cmd(code, { t: "kick", pid: p.pid }));
      cmd(code, { t: "announce", text: "Quản lý đã đóng phòng này. Chủ phòng vui lòng tắt trang hoặc tải lại trang." });
      log("Phòng " + code + " chạy bản cũ: đã mời hết người chơi ra và khóa phòng. Phòng biến mất khi chủ phòng tắt trang.");
    } else log("Đang đóng phòng " + code + "…");
  }
  // dọn phòng bỏ hoang: phòng chờ chỉ còn 0-1 người trực tuyến
  const idle = () => Object.values(rooms).filter((r) => !r.gone && r.info.phase < 0 && r.info.players.filter((p) => p.online).length + r.info.watchers.filter((w) => w.online && !w.admin && !w.host).length <= 1);
  $("#cleanBtn").onclick = () => {
    const list = idle(); if (!list.length) { alert("Không có phòng chờ nào bỏ hoang."); return; }
    if (!confirm("Đóng " + list.length + " phòng chờ chỉ có 1 người (" + list.map((r) => r.info.code).join(", ") + ")?")) return;
    list.forEach((r) => closeRoom(r.info.code)); log("Đang đóng " + list.length + " phòng bỏ hoang.");
  };
  $("#annAllBtn").onclick = () => {
    const t = $("#annAll").value.trim(); if (!t) return;
    const live = Object.keys(rooms).filter((c) => !rooms[c].gone);
    live.forEach((c) => cmd(c, { t: "announce", text: t }));
    $("#annAll").value = ""; log("Đã gửi thông báo tới " + live.length + " phòng.");
  };
  // đăng nhập sẵn bằng mã đã lưu: để cuối file, khi mọi biến bên trên đã khai báo xong
  try { const k = localStorage.getItem("kbs-admin-key"); if (k) login(k); } catch (e) {}
})();
