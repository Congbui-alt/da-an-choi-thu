// Bộ máy luật chơi, chạy trên máy chủ phòng (người tạo phòng). Không phụ thuộc giao diện.
(function (root) {
  const MAX_CHAT = 300;

  function createState(code, caseId, hostPid, hostName) {
    return {
      v: 1, code, caseId, pace: 1, createdAt: Date.now(),
      hostPid,
      players: { [hostPid]: { pid: hostPid, name: hostName, charId: null, online: true, ready: false } },
      order: [hostPid],
      phase: -1, phaseEndsAt: null, paused: false, pausedRemaining: 0, phaseStartedAt: null,
      piles: {}, holders: {}, public: {}, searchesUsed: {},
      chat: [], seq: 1,
      spotlight: null,
      hintVotes: [], hintsGiven: 0,
      votes: {}, results: null,
      allowMissing: false,
    };
  }

  function Engine(caseData, state) {
    this.c = caseData;
    this.s = state;
    this.fx = []; // hiệu ứng chờ gửi: {to: pid|null, kind, ...}
  }
  const E = Engine.prototype;

  E.phaseDef = function () { return this.s.phase >= 0 ? this.c.phases[this.s.phase] : null; };
  E.charName = function (charId) { const ch = this.c.characters.find((x) => x.id === charId); return ch ? ch.name : "?"; };
  E.playerLabel = function (pid) {
    const p = this.s.players[pid]; if (!p) return "?";
    return p.charId ? this.c.characters.find((x) => x.id === p.charId).short + " (" + p.name + ")" : p.name;
  };
  E.seated = function () { return this.s.order.filter((pid) => this.s.players[pid] && this.s.players[pid].charId); };
  E.pidOfChar = function (charId) { return this.seated().find((pid) => this.s.players[pid].charId === charId) || null; };

  E.log = function (text, opts) {
    opts = opts || {};
    this.s.chat.push({ id: this.s.seq++, at: Date.now(), from: opts.from || "gm", to: opts.to || null, toAlso: opts.toAlso || null, text, kind: opts.kind || "gm" });
    if (this.s.chat.length > MAX_CHAT) this.s.chat.splice(0, this.s.chat.length - MAX_CHAT);
  };
  // tên dễ nhớ cho thẻ: "Manh mối 1, 2, 3…" theo thứ tự trong kịch bản
  E.cardName = function (id) {
    if (this.c.cardIds) return "Thẻ " + id; // vụ dùng mã thẻ riêng (A1, B2…) để lời giải nhắc tới được
    if (!this._cardNo) { this._cardNo = {}; this.allCards().forEach((c, i) => (this._cardNo[c.id] = i + 1)); }
    return "Manh mối " + (this._cardNo[id] || id);
  };
  // thẻ của mọi chồng; "final" (tùy chọn) là hồ sơ cuối, chỉ mở bằng giai đoạn reveal: "final"
  E.allCards = function () { const k = this.c.cards; return [].concat.apply([], Object.keys(k).map((x) => k[x] || [])); };
  E.emit = function (fx) { this.fx.push(fx); };
  E.takeFx = function () { const f = this.fx; this.fx = []; return f; };

  // ---------- Sảnh chờ ----------
  E.join = function (pid, name) {
    const s = this.s; name = String(name || "Khách").slice(0, 24).trim() || "Khách";
    if (this.isWatcher(pid)) { s.watchers[pid].online = true; s.watchers[pid].name = name; return { ok: true }; }
    if (s.banned && s.banned[pid]) return { ok: false, err: "Bạn đã bị mời ra khỏi phòng này." };
    if (s.players[pid]) { s.players[pid].online = true; s.players[pid].voice = false; s.players[pid].name = name; return { ok: true }; }
    if (s.banned && s.banned[pid]) return { ok: false, err: "Chủ phòng đã mời bạn ra khỏi phòng này." };
    if (s.locked) return { ok: false, err: "Chủ phòng đã khóa phòng, không nhận thêm người." };
    if (this.roomCount() >= this.roomMax()) return { ok: false, err: "Phòng đã đầy (tối đa " + this.roomMax() + " người)." };
    if (s.phase >= 0) { // đến muộn: vào xem ván đang chơi
      (s.watchers = s.watchers || {})[pid] = { pid, name, online: true, secret: false, late: true };
      this.log(name + " đến muộn, vào xem ván đang chơi.");
      return { ok: true, watch: true };
    }
    s.players[pid] = { pid, name, charId: null, online: true, ready: false };
    s.order.push(pid);
    this.log(name + " đã vào phòng.");
    return { ok: true };
  };
  // người xem: không nhận vai, không tính vào số người chơi, thấy hết mọi thứ, không ai trong bàn thấy họ
  E.isWatcher = function (pid) { return !!(this.s.watchers && this.s.watchers[pid]); };
  E.watchJoin = function (pid, name) {
    const s = this.s; s.watchers = s.watchers || {};
    if (s.players[pid]) return { ok: false, err: "Máy này đang là người chơi trong phòng." };
    s.watchers[pid] = { pid, name: String(name || "Người xem").slice(0, 24), online: true, secret: true };
    return { ok: true };
  };
  // chủ phòng chuyển người chơi thành người xem (và ngược lại), chỉ ở phòng chờ
  E.makeWatcher = function (pid) {
    const s = this.s, p = s.players[pid]; if (s.phase >= 0 || !p) return;
    delete s.players[pid]; s.order = s.order.filter((x) => x !== pid);
    (s.watchers = s.watchers || {})[pid] = { pid, name: p.name, online: p.online, secret: false };
    this.log(pid === s.hostPid ? "Chủ phòng " + p.name + " chỉ xem ván này, không nhận vai." : p.name + " được chủ phòng chuyển sang làm người xem.");
  };
  E.makePlayer = function (pid) {
    const s = this.s, w = s.watchers && s.watchers[pid]; if (s.phase >= 0 || !w || w.secret) return { ok: false };
    delete s.watchers[pid];
    s.players[pid] = { pid, name: w.name, charId: null, online: w.online, ready: false }; s.order.push(pid);
    this.log(pid === s.hostPid ? "Chủ phòng " + w.name + " vào chơi." : w.name + " được chủ phòng cho vào chơi.");
    return { ok: true };
  };
  // quản lý = người xem vào bằng mã bí mật: có toàn quyền như chủ phòng
  E.isAdmin = function (pid) { return !!(this.s.watchers && this.s.watchers[pid] && this.s.watchers[pid].secret); };
  E.isBoss = function (pid) { return pid === this.s.hostPid || this.isAdmin(pid); };
  // người xem được nói/chat: chủ phòng đang xem và quản lý
  E.watcherTalks = function (pid) { return this.isWatcher(pid) && (pid === this.s.hostPid || this.isAdmin(pid)); };
  E.watcherIds = function () { return Object.keys(this.s.watchers || {}); };
  // sức chứa phòng: người chơi + người xem do chủ phòng chọn (link xem riêng không tính)
  E.roomMax = function () { return this.c.roomMax || 10; };
  E.roomCount = function () { return this.s.order.length + Object.values(this.s.watchers || {}).filter((w) => !w.secret).length; };
  E.setOnline = function (pid, on) { if (this.isWatcher(pid)) { this.s.watchers[pid].online = on; return; } const p = this.s.players[pid]; if (p) { p.online = on; if (!on) p.voice = false; } };
  // gọi thoại: chỉ ghi ai đang ở trong kênh thoại, âm thanh đi thẳng giữa các máy
  E.setVoice = function (pid, on, muted) { const p = this.s.players[pid] || (this.isWatcher(pid) ? this.s.watchers[pid] : null); if (p) { p.voice = !!on; p.muted = !!muted || !(this.s.players[pid] || this.watcherTalks(pid)); } };

  E.pick = function (pid, charId) {
    const s = this.s; if (s.phase >= 0) return;
    const p = s.players[pid]; if (!p) return;
    if (charId && !this.c.characters.some((c) => c.id === charId)) return;
    if (charId && this.pidOfChar(charId) && this.pidOfChar(charId) !== pid) return;
    p.charId = charId || null;
  };
  E.shuffleSeats = function () {
    const s = this.s; if (s.phase >= 0) return;
    const ids = this.c.characters.map((c) => c.id).sort(() => Math.random() - 0.5);
    s.order.forEach((pid, i) => { s.players[pid].charId = ids[i] || null; });
  };
  E.canStart = function () {
    const seated = this.seated().length;
    if (seated === 0) return { ok: false, why: "Chưa ai chọn nhân vật." };
    const unseated = this.s.order.filter((pid) => !this.s.players[pid].charId).length;
    if (unseated) return { ok: false, why: "Còn " + unseated + " người chưa chọn nhân vật." };
    // bắt buộc đủ người theo vụ án; chơi thiếu người chỉ khi quản lý cho phép (thử kịch bản) hoặc bài thử trên máy cục bộ
    const testMissing = this.s.allowMissing && (this.s.adminMissing || root.KBS_TEST_ALLOW_MISSING || (typeof process !== "undefined" && process.env && process.env.KBS_TEST_ALLOW_MISSING));
    if (seated < this.c.players && !testMissing) return { ok: false, why: "Vụ án cần đủ " + this.c.players + " người (đang có " + seated + ")." };
    return { ok: true };
  };

  // ---------- Tiến trình ----------
  E.start = function (pace) {
    const s = this.s; const chk = this.canStart(); if (!chk.ok) return chk;
    s.pace = pace || s.pace || 1;
    if (this.isEnv()) return this.envStart();
    const piles = {};
    ["r1", "r2"].forEach((r) => { piles[r] = {}; this.c.locations[r].forEach((loc) => (piles[r][loc] = [])); });
    this.c.cards.r1.forEach((c) => piles.r1[c.loc].push(c.id));
    this.c.cards.r2.forEach((c) => piles.r2[c.loc].push(c.id));
    s.piles = piles; s.holders = {}; s.public = {}; s.votes = {}; s.results = null; s.cardLog = []; s.feedback = {};
    this.log("Ván chơi bắt đầu. Quản trò đã tắt đèn.");
    this.enterPhase(0);
    return { ok: true };
  };

  E.enterPhase = function (idx) {
    const s = this.s, ph = this.c.phases[idx];
    s.phase = idx; s.paused = false; s.phaseStartedAt = Date.now();
    s.phaseEndsAt = ph.minutes ? Date.now() + Math.round(ph.minutes * 60000 * s.pace) : null;
    Object.values(s.players).forEach((p) => (p.ready = false));
    s.searchesUsed = {}; s.hintVotes = []; s.spotlight = null;
    this.log("— " + ph.name + " —", { kind: "phase" });
    if (ph.reveal) {
      this.c.cards[ph.reveal].forEach((card) => { if (!s.public[card.id]) s.public[card.id] = { by: "gm", at: Date.now() }; });
      this.log("Quản trò mở " + this.c.cards[ph.reveal].length + " thẻ cho cả bàn: " + this.c.cards[ph.reveal].map((c) => this.cardName(c.id) + " (" + c.title + ")").join(", ") + ".");
    }
    (this.c.cards.private || []).forEach((card) => { // thẻ riêng phát sẵn cho chủ nhân (vd. thư, giấy tờ riêng)
      if ((card.dealAt || this.c.phases[0].key) !== ph.key || s.holders[card.id]) return;
      const to = this.pidOfChar(card.owner); if (!to) return;
      s.holders[card.id] = to; this.emit({ to, kind: "found", card: card.id, given: true });
    });
    if (ph.spotlight && ph.spotlight.startAtRemaining == null) this.startSpotlight();
    if (ph.narrate) this.emit({ to: null, kind: "narrate", key: ph.narrate, phase: idx });
    this.emit({ to: null, kind: "ambience", name: ph.ambience });
    if (this.isEnv()) this.envEnter(idx);
  };

  E.exitPhase = function () {
    const s = this.s, ph = this.phaseDef(); if (!ph) return;
    if (ph.revealStarsAtEnd) {
      const upTo = ph.search && ph.search.round === "r1" ? ["r1"] : ["r1", "r2"]; // cuối vòng 1 chỉ mở thẻ ★ của vòng 1
      const stars = [].concat.apply([], upTo.map((r) => this.c.cards[r])).filter((c) => c.star && !s.holders[c.id] && !s.public[c.id]);
      stars.forEach((c) => {
        s.public[c.id] = { by: "gm", at: Date.now() };
        ["r1", "r2"].forEach((r) => Object.keys(s.piles[r] || {}).forEach((loc) => { s.piles[r][loc] = s.piles[r][loc].filter((x) => x !== c.id); }));
      });
      if (stars.length) this.log("Chưa ai tìm thấy, quản trò công khai: " + stars.map((c) => this.cardName(c.id) + " (" + c.title + ")").join(", ") + ".");
    }
    if (ph.vote) this.computeResults();
  };

  E.next = function () {
    const s = this.s; if (s.phase < 0 || s.phase >= this.c.phases.length - 1) return;
    if (this.isEnv() && this.envBeforeNext() === false) return;
    this.exitPhase();
    this.enterPhase(s.phase + 1);
  };

  E.remaining = function () {
    const s = this.s; if (!s.phaseEndsAt) return null;
    return s.paused ? s.pausedRemaining : Math.max(0, s.phaseEndsAt - Date.now());
  };
  E.pause = function (on) {
    const s = this.s; if (!s.phaseEndsAt) return;
    if (on && !s.paused) {
      s.pausedRemaining = this.remaining(); s.paused = true;
      if (s.spotlight) s.spotlight.pausedLeft = Math.max(0, s.spotlight.endsAt - Date.now());
      this.log("Quản trò tạm dừng đồng hồ.");
    } else if (!on && s.paused) {
      s.phaseEndsAt = Date.now() + s.pausedRemaining;
      if (s.spotlight && s.spotlight.pausedLeft != null) { s.spotlight.endsAt = Date.now() + s.spotlight.pausedLeft; s.spotlight.pausedLeft = null; }
      s.paused = false; this.log("Đồng hồ chạy tiếp.");
    }
  };
  E.addTime = function (min) {
    const s = this.s; if (!s.phaseEndsAt || this.isEnv()) return; // vụ phong bì: đồng hồ cốt truyện cố định, không thêm giờ
    if (s.paused) s.pausedRemaining += min * 60000; else s.phaseEndsAt += min * 60000;
    this.log("Thêm " + min + " phút cho vòng này.");
  };

  // gọi đều đặn (mỗi giây)
  E.tick = function () {
    const s = this.s, ph = this.phaseDef(); if (!ph || s.paused) return false;
    let changed = false;
    const rem = this.remaining();
    if (ph.spotlight) {
      if (!s.spotlight && ph.spotlight.startAtRemaining != null && rem != null && rem <= ph.spotlight.startAtRemaining * 1000 * Math.max(s.pace, 0.2)) {
        this.startSpotlight(); changed = true;
      } else if (s.spotlight && !s.spotlight.done && Date.now() >= s.spotlight.endsAt) { this.nextSpeaker(); changed = true; }
    }
    if (this.isEnv() && this.envTick()) changed = true;
    if (ph.minutes && rem === 0) { this.next(); changed = true; }
    return changed;
  };

  // ---------- Lần lượt phát biểu ----------
  E.startSpotlight = function () {
    const ph = this.phaseDef(); const order = this.seated().slice().sort((a, b) => this.s.players[a].charId.localeCompare(this.s.players[b].charId));
    if (!order.length) return;
    const secs = Math.max(10, Math.round(ph.spotlight.seconds * Math.max(this.s.pace, 0.25)));
    this.s.spotlight = { order, idx: -1, endsAt: 0, label: ph.spotlight.label, seconds: secs, done: false };
    this.nextSpeaker();
  };
  E.nextSpeaker = function () {
    const sp = this.s.spotlight; if (!sp || sp.done) return;
    sp.idx++;
    if (sp.idx >= sp.order.length) {
      sp.done = true; this.log("Mọi người đã nói xong. Thảo luận tự do.");
      this.emit({ to: null, kind: "say", text: "Mọi người đã nói xong. Giờ là thảo luận tự do.", sfx: "turn", audio: "spot-done" });
      return;
    }
    sp.endsAt = Date.now() + sp.seconds * 1000;
    const pid = sp.order[sp.idx], ch = this.c.characters.find((c) => c.id === this.s.players[pid].charId);
    const fin = sp.label === "Kết luận";
    this.emit({ to: null, kind: "say", text: "Mời " + ch.name + ". " + (fin ? "Một phút, để nói kết luận của mình." : "Hãy tự giới thiệu, và khai mình đã ở đâu."), sfx: "turn", audio: (fin ? "call-final-" : "call-intros-") + ch.id, mood: "tense" });
  };
  E.doneSpeaking = function (pid) {
    const sp = this.s.spotlight; if (!sp || sp.done) return;
    if (sp.order[sp.idx] !== pid && pid !== this.s.hostPid) return;
    this.nextSpeaker();
  };

  // ---------- Sẵn sàng ----------
  E.setReady = function (pid, on) {
    const s = this.s, p = s.players[pid], ph = this.phaseDef(); if (!p || !ph || ph.final) return;
    if (on && this.isEnv() && ph.key === "r2" && !(s.env && s.env.min35)) return this.emit({ to: pid, kind: "toast", text: "Chưa thể qua vòng sớm trước mốc 55:00 (sự kiện phút 35)." });
    p.ready = !!on;
    const seated = this.seated();
    if (seated.length && seated.every((x) => s.players[x].ready || !s.players[x].online)) {
      this.log("Mọi người đã sẵn sàng. Quản trò chuyển vòng.");
      this.next();
    }
  };

  // ---------- Lục soát và thẻ ----------
  E.searchInfo = function (pid) {
    const s = this.s, ph = this.phaseDef(); if (!ph || !ph.search) return null;
    const p = s.players[pid]; const round = ph.search.round;
    const locs = this.c.locations[round].map((loc) => ({
      loc, left: (s.piles[round][loc] || []).length,
      blocked: !ph.search.ownRoom && p && this.c.roomOwner[loc] && this.c.roomOwner[loc] === p.charId,
    }));
    return { round, locs, left: Math.max(0, ph.search.perPlayer - (s.searchesUsed[pid] || 0)), per: ph.search.perPlayer };
  };
  E.search = function (pid, loc) {
    const s = this.s, info = this.searchInfo(pid); if (!info || !s.players[pid] || !s.players[pid].charId) return;
    if (info.left <= 0) return this.emit({ to: pid, kind: "toast", text: "Bạn đã hết lượt lục soát vòng này." });
    const L = info.locs.find((x) => x.loc === loc); if (!L) return;
    if (L.blocked) return this.emit({ to: pid, kind: "toast", text: "Vòng này không được lục phòng của chính mình." });
    const pile = s.piles[info.round][loc]; if (!pile.length) return this.emit({ to: pid, kind: "toast", text: "Ở đây không còn gì để tìm." });
    const id = pile.shift();
    s.holders[id] = pid; s.searchesUsed[pid] = (s.searchesUsed[pid] || 0) + 1;
    if (this.phaseDef().search.autoPublic) { // vòng điều tra mở thẻ công khai ngay khi tìm thấy
      s.public[id] = { by: pid, at: Date.now(), found: true };
      const card = this.findCard(id);
      this.log(this.playerLabel(pid) + " lục soát " + loc + " và mở " + this.cardName(id) + ": " + card.title + ".", { kind: "reveal" });
      this.emit({ to: null, kind: "sfx", name: "paper" });
    } else this.log(this.playerLabel(pid) + " lục soát " + loc + " và cầm theo một thẻ.");
    this.emit({ to: pid, kind: "found", card: id });
  };
  // nhật ký thao tác thẻ để chấm nhiệm vụ: ai (nhân vật) công khai / đưa / dẫn chứng thẻ nào, ở giai đoạn nào
  E.cardAct = function (type, pid, id, toPid) {
    const s = this.s; if (!s.cardLog) s.cardLog = [];
    s.cardLog.push({ type, card: id, by: (s.players[pid] || {}).charId || null, to: toPid ? (s.players[toPid] || {}).charId || null : null, phase: s.phase });
  };
  E.citeCard = function (pid, id) {
    const s = this.s; if (!s.public[id] || !s.players[pid] || !s.players[pid].charId) return;
    const ph = this.phaseDef(); if (!ph || ph.vote || ph.final) return;
    const card = this.findCard(id); if (!card) return;
    this.cardAct("cite", pid, id);
    this.log(this.playerLabel(pid) + " đưa ra dẫn chứng trước cả bàn: " + this.cardName(id) + " (" + card.title + ").", { kind: "reveal" });
    this.emit({ to: null, kind: "sfx", name: "paper" });
  };
  E.revealCard = function (pid, id) {
    const s = this.s; if (s.holders[id] !== pid || s.public[id]) return;
    s.public[id] = { by: pid, at: Date.now() }; this.cardAct("reveal", pid, id);
    const card = this.findCard(id);
    this.log(this.playerLabel(pid) + " công khai " + this.cardName(id) + ": " + card.title + ".", { kind: "reveal" });
    this.emit({ to: null, kind: "sfx", name: "paper" });
  };
  E.giveCard = function (pid, id, toPid) {
    const s = this.s; if (s.holders[id] !== pid || !s.players[toPid] || toPid === pid) return;
    s.holders[id] = toPid; this.cardAct("give", pid, id, toPid);
    this.log(this.playerLabel(pid) + " đưa cho " + this.playerLabel(toPid) + " " + this.cardName(id) + ".", { to: toPid, toAlso: pid, kind: "private" });
    this.emit({ to: toPid, kind: "found", card: id, given: true });
  };
  E.findCard = function (id) {
    return this.allCards().find((c) => c.id === id);
  };

  // ---------- Trò chuyện ----------
  E.chat = function (pid, text, to) {
    const s = this.s; text = String(text || "").slice(0, 600).trim(); if (!text || !(s.players[pid] || this.watcherTalks(pid))) return;
    if (to && !s.players[to] && !(to === s.hostPid && this.isWatcher(to))) to = null;
    this.log(text, { from: pid, to: to || null, kind: to ? "dm" : "chat" });
    this.emit({ to: to || null, kind: "sfx", name: "message", except: pid });
  };

  // ---------- Gợi ý ----------
  E.requestHint = function (pid) {
    const s = this.s, ph = this.phaseDef(); if (!ph || !ph.hints || s.hintsGiven >= this.c.hints.length) return;
    if (!s.hintVotes.includes(pid)) s.hintVotes.push(pid); else s.hintVotes = s.hintVotes.filter((x) => x !== pid);
    const need = Math.floor(this.seated().length / 2) + 1;
    if (s.hintVotes.length >= need) {
      const hi = s.hintsGiven++, h = this.c.hints[hi]; s.hintVotes = [];
      this.log("Gợi ý của quản trò: " + h, { kind: "hint" });
      this.emit({ to: null, kind: "say", text: "Quản trò gợi ý. " + h, sfx: "sting", audio: (this.c.__variant ? this.c.__variant + "-" : "") + "hint-" + hi, mood: "whisper" });
    }
  };

  // ---------- Bỏ phiếu và tính điểm ----------
  E.vote = function (pid, b) {
    const s = this.s, ph = this.phaseDef(); if (!ph || !ph.vote || !s.players[pid] || !s.players[pid].charId) return;
    if (this.isEnv()) return this.envVote(pid, b);
    const B = this.c.ballot;
    if (B.free) b = freeBallot(this.c, b); // phiếu tự gõ: đổi chữ người chơi gõ thành mã đáp án
    const K = (v) => B.free && v === "KHAC";
    if (!K(b.culprit) && !this.c.characters.concat(this.c.npcs || []).some((c) => c.id === b.culprit)) return;
    if ((!K(b.time) && !B.time.options.some((o) => o.id === b.time)) || (!K(b.motive) && !B.motive.options.some((o) => o.id === b.motive))) return;
    const vote = { culprit: b.culprit, time: b.time, motive: b.motive };
    if (b.text) vote.text = b.text;
    if (b.honor === "y" || b.honor === "n") vote.honor = b.honor; // nhiệm vụ tự khai (type "honor"), cả bàn làm chứng
    for (const q of B.extra || []) { // câu hỏi thêm (vd. ai lấy chiếc cặp)
      const val = b[q.id], ok = K(val) || q.options === "characters" ? this.c.characters.some((c) => c.id === val) : (q.options || []).some((o) => o.id === val);
      if (!ok) return; vote[q.id] = val;
    }
    s.votes[pid] = vote;
    if (this.seated().every((x) => s.votes[x] || !s.players[x].online)) { this.log("Tất cả đã bỏ phiếu."); this.next(); }
  };

  E.computeResults = function () {
    if (this.isEnv()) return this.envResults();
    const s = this.s, c = this.c, seated = this.seated();
    const tally = {}; c.characters.concat(c.npcs || []).forEach((ch) => (tally[ch.id] = 0));
    seated.forEach((pid) => { const v = s.votes[pid]; if (v) tally[v.culprit] = (tally[v.culprit] || 0) + 1; });
    const max = Math.max.apply(null, Object.values(tally));
    const top = max > 0 ? Object.keys(tally).filter((k) => tally[k] === max) : [];
    const topVoted = (who) => top.length === 1 && top[0] === who;
    const voters = seated.filter((pid) => s.votes[pid]);
    const answers = { time: {}, motive: {} };
    voters.forEach((pid) => { const v = s.votes[pid]; answers.time[v.time] = (answers.time[v.time] || 0) + 1; answers.motive[v.motive] = (answers.motive[v.motive] || 0) + 1; });
    const majority = (q, val) => (answers[q][val] || 0) > voters.length / 2;
    const culpritId = c.ballot.culprit.answer, log = s.cardLog || [], voteIdx = c.phases.findIndex((p) => p.vote);
    const rows = seated.map((pid) => {
      const p = s.players[pid], ch = c.characters.find((x) => x.id === p.charId), v = s.votes[pid] || null;
      const items = [];
      const sc = c.scoring.innocent, others = !ch.culprit && !ch.accomplice; // đồng phạm không được điểm khi chỉ đúng hung thủ
      if (others || c.scoring.culpritBallot) { // culpritBallot: hung thủ vẫn được chấm các câu ngoài câu "ai là hung thủ"
        if (others && !(c.scoring.noCulprit || []).includes(ch.id)) items.push({ text: c.ballot.culprit.scoreText || "Chỉ đúng hung thủ", pts: sc.culprit, ok: !!v && v.culprit === culpritId });
        items.push({ text: c.ballot.time.scoreText || "Đúng câu hỏi thời điểm", pts: sc.time, ok: !!v && v.time === c.ballot.time.answer });
        items.push({ text: c.ballot.motive.scoreText || "Đúng động cơ", pts: sc.motive, ok: !!v && v.motive === c.ballot.motive.answer });
        (c.ballot.extra || []).forEach((q) => items.push({ text: q.scoreText || q.label, pts: q.pts != null ? q.pts : 1, ok: !!v && v[q.id] === q.answer }));
      }
      (c.scoring.missions[ch.id] || []).forEach((m) => {
        let ok = false;
        if (m.type === "cardHidden") ok = !s.public[m.card];
        else if (m.type === "holdsCard") ok = s.holders[m.card] === pid;
        else if (m.type === "notTopVoted") ok = !topVoted(m.who);
        else if (m.type === "majority") ok = majority(m.q, m.value);
        else if (m.type === "given") ok = (m.items || [m]).every((g) => log.some((e) => e.type === "give" && e.card === g.card && e.by === (g.from || ch.id) && e.to === (g.to || ch.id) && e.phase < voteIdx));
        else if (m.type === "kept") { const until = c.phases.findIndex((p) => p.key === m.until); ok = !log.some((e) => e.card === m.card && e.by === ch.id && (e.type === "reveal" || (m.noGive && e.type === "give")) && e.phase <= until); }
        else if (m.type === "shown") ok = log.some((e) => (m.cards || [m.card]).includes(e.card) && e.by === ch.id && (e.type === "reveal" || e.type === "cite") && e.phase < voteIdx);
        else if (m.type === "escape") { const t = {}; seated.forEach((x) => { const vv = s.votes[x], cx = s.players[x].charId; if (vv && cx !== m.who) t[vv.culprit] = (t[vv.culprit] || 0) + 1; }); const mine = t[m.who] || 0; ok = Object.keys(t).some((k) => k !== m.who && t[k] > mine); }
        else if (m.type === "honor") ok = !!v && v.honor === "y";
        else if (m.type === "votedFor") { const n = seated.filter((x) => s.players[x].charId !== ch.id && s.votes[x] && s.votes[x].culprit === m.who).length; ok = m.max != null ? n <= m.max : n >= (m.min || 1); }
        items.push({ text: m.text, pts: m.pts, ok });
      });
      const score = items.reduce((a, it) => a + (it.ok ? it.pts : 0), 0);
      return { pid, name: p.name, charId: ch.id, culprit: !!ch.culprit, vote: v, items, score };
    });
    rows.sort((a, b) => b.score - a.score);
    s.results = { tally, top, caught: topVoted(culpritId), rows, holders: Object.assign({}, s.holders) };
    this.log(s.results.caught ? "Hung thủ đã bị vạch mặt." : "Hung thủ đã thoát.", { kind: "phase" });
    this.log(E.THANKS, { kind: "phase" });
  };

  // ---------- Đánh giá sau ván ----------
  E.THANKS = "🙏 Cảm ơn cả bàn đã cùng phá vụ án tối nay! Vụ án sau hay hơn hay không là nhờ góp ý của các bạn. Kéo xuống dưới Bảng điểm để chấm sao và góp ý cho game nhé, chỉ mất 30 giây.";
  E.RATE_TAGS = ["Cốt truyện cuốn", "Manh mối hợp lý", "Nhân vật thú vị", "Quá khó", "Quá dễ", "Thời gian quá dài", "Thời gian quá ngắn", "Web bị lag hoặc lỗi", "Giọng đọc, âm thanh hay", "Muốn chơi vụ mới"];
  E.rate = function (pid, r) {
    const s = this.s, p = s.players[pid]; r = r || {};
    if (!s.results || !p || !p.charId) return null;
    const stars = Math.round(Number(r.stars)); if (!(stars >= 1 && stars <= 5)) return null;
    const f = { stars, tags: (Array.isArray(r.tags) ? r.tags : []).filter((t) => E.RATE_TAGS.includes(t)).slice(0, 10), text: String(r.text || "").trim().slice(0, 1000), name: p.name, charId: p.charId, at: Date.now() };
    (s.feedback = s.feedback || {})[pid] = f;
    return f;
  };

  // ---------- Góc nhìn riêng cho từng người ----------
  E.viewFor = function (pid, asWatcher) {
    if (this.isWatcher(pid)) return this.watchView(pid);
    const s = this.s, ph = this.phaseDef(), me = s.players[pid] || null;
    const players = s.order.map((x) => {
      const p = s.players[x];
      return { pid: x, name: p.name, charId: p.charId, online: p.online, ready: p.ready, voted: !!s.votes[x], host: x === s.hostPid, voice: !!p.voice, muted: !!p.muted };
    });
    const myCards = Object.keys(s.holders).filter((id) => s.holders[id] === pid);
    const pub = Object.keys(s.public).map((id) => ({ id, by: s.public[id].by, holder: s.holders[id] || null }));
    const chat = s.chat.filter((m) => !m.to || m.to === pid || m.from === pid || m.toAlso === pid).slice(-80);
    let spotlight = null;
    if (s.spotlight && !s.spotlight.done) {
      const sp = s.spotlight;
      spotlight = { pid: sp.order[sp.idx], label: sp.label, remaining: s.paused ? (sp.pausedLeft || 0) : Math.max(0, sp.endsAt - Date.now()), idx: sp.idx, total: sp.order.length };
    }
    const final = ph && ph.final;
    const view = {
      code: s.code, caseId: s.caseId, phase: s.phase, remaining: this.remaining(), paused: s.paused, pace: s.pace,
      hostPid: s.hostPid, me: me ? { pid, name: me.name, charId: me.charId } : null,
      players, myCards, publicCards: pub, chat,
      search: this.searchInfo(pid),
      spotlight,
      hint: ph && ph.hints ? { votes: s.hintVotes.length, need: Math.floor(this.seated().length / 2) + 1, given: s.hintsGiven, total: this.c.hints.length, mine: s.hintVotes.includes(pid) } : null,
      hintsGiven: s.hintsGiven,
      myVote: s.votes[pid] || null,
      myRate: !!(s.feedback && s.feedback[pid]),
      results: final ? s.results : null,
      canStart: s.phase < 0 ? this.canStart() : null,
      allowMissing: s.allowMissing, locked: !!s.locked,
      watchers: Object.values(s.watchers || {}).filter((w) => !w.secret || asWatcher === w.pid || (w.voice && w.online) || this.isAdmin(asWatcher)).map((w) => ({ pid: w.pid, name: w.secret ? "Quản lý" : w.name, online: w.online, host: w.pid === s.hostPid, admin: !!w.secret, voice: !!w.voice, muted: !!w.muted || !(w.pid === s.hostPid || !!w.secret) })),
    };
    if (this.isEnv()) view.env = this.envView(pid, asWatcher);
    return view;
  };

  E.watchView = function (pid) {
    const s = this.s, v = this.viewFor(null, pid), w = s.watchers[pid];
    v.me = { pid, name: w.name, charId: null, watch: true, secret: !!w.secret };
    v.watch = true; v.admin = !!w.secret;
    v.myCards = Object.keys(s.holders);
    v.holders = Object.assign({}, s.holders);
    v.allVotes = Object.assign({}, s.votes);
    v.chat = s.chat.slice(-150);
    v.search = null; v.hint = null; v.myVote = null;
    return v;
  };

  // ================= CƠ CHẾ PHONG BÌ (vụ có mode: "envelopes", vd. "Di chúc dưới đáy ly") =================
  // Mỗi nhân vật giữ 2 Vết nhơ; công khai Vết nhơ để trả phí mở Phong Bì Đỏ. Đồng hồ cốt truyện 90:00 → 00:00 chạy theo pha.
  // Trạng thái nằm trong s.env; mọi thao tác chạy tuần tự trên máy chủ nên không thể trả dư phí cho một phong bì.
  E.isEnv = function () { return !!this.c && this.c.mode === "envelopes"; };
  E.envStart = function () {
    const s = this.s, c = this.c;
    const stains = {}; c.characters.forEach((ch) => (stains[ch.id] = ch.stains.map(() => ({ st: "L", env: null, at: null, ph: null }))));
    const envs = {}; c.envelopes.forEach((e) => (envs[e.id] = { paid: [], open: false, how: null, at: null, expired: false }));
    s.piles = {}; s.holders = {}; s.public = {}; s.votes = {}; s.results = null; s.cardLog = []; s.feedback = {};
    s.env = { stains, envs, min35: false, env3: false, evil: [], khangChat: false, alerts: {}, hints: {}, breach: null, warn: {}, lastNarr: 0,
      drafts: {}, locked: {}, tie: null, tieUsed: false, tieDrafts: {}, initial: null, final: null, datAfter: false };
    this.log("Ván chơi bắt đầu. Năm chiếc ly đã chạm đáy.");
    this.enterPhase(0);
    return { ok: true };
  };
  E.envNarr = function (key) { if (this.s.env) this.s.env.lastNarr = Date.now(); this.emit({ to: null, kind: "narrate", key }); };
  E.envEnter = function (idx) {
    const s = this.s, c = this.c, ph = c.phases[idx], X = s.env; if (!X) return;
    X.warn = {}; X.lastNarr = Date.now();
    if (ph.key === "briefing" || ph.key === "r1") c.cards.scene.forEach((card) => { if (!s.public[card.id]) s.public[card.id] = { by: "gm", at: Date.now() }; });
    if (ph.final) {
      const o = (s.results && s.results.outcome) || "EVIL_FULL_WIN";
      this.emit({ to: null, kind: "narrate", keys: ["reveal-open", "reveal-timeline", X.env3 ? "reveal-2A" : "reveal-2B", "reveal-innocent", "ending-" + o] });
      this.emit({ to: null, kind: "ambience", name: o === "GOOD_FULL_WIN" ? "endGood" : o === "GOOD_PARTIAL_WIN" ? "endPartial" : "endBad" });
    }
  };
  // đồng hồ cốt truyện: at = số giây còn lại, rate = giây cốt truyện trôi trong 1 ms thật (để máy người chơi tự chạy mượt)
  E.envStory = function () {
    const s = this.s, ph = this.phaseDef(); if (!ph || !ph.story) return { at: ph && ph.final ? 0 : 5400, rate: 0, min: 0 };
    const a = ph.story[0], b = ph.story[1];
    if (ph.vote && s.env && s.env.tie) return { at: 0, rate: 0, min: 0 };
    const total = Math.round(ph.minutes * 60000 * s.pace), rem = this.remaining();
    const span = ph.storySec ? ph.storySec * 1000 * s.pace : total;
    const el = Math.max(0, total - (rem == null ? total : rem));
    const at = Math.max(b, a - (a - b) * Math.min(1, el / span));
    return { at, rate: s.paused || at <= b ? 0 : (a - b) / span, min: b };
  };
  E.envPublicCount = function () { const X = this.s.env; return X ? [].concat.apply([], Object.values(X.stains)).filter((x) => x.st === "P").length : 0; };
  E.envAvail = function (id) {
    const ph = this.phaseDef(), X = this.s.env; if (!ph || !X) return false;
    const e = X.envs[id]; if (!e || e.open || e.expired) return false;
    if (ph.key === "r1") return id === "E1" || id === "E2";
    if (ph.key === "r2") return id === "E1" || id === "E2" || (id === "E3" && X.min35) || (id === "E4" && X.envs.E3.open);
    return ph.key === "r3";
  };
  E.envAct = function (pid, msg) {
    if (!this.isEnv() || !this.s.env || !msg) return;
    if (msg.a === "pay") this.envPay(pid, Number(msg.i), String(msg.env || ""));
    else if (msg.a === "evil") this.envEvil(pid, msg.text);
    else if (msg.a === "breach") this.envBreach(pid, msg.ans || {});
  };
  E.envPay = function (pid, i, id) {
    const s = this.s, X = s.env, p = s.players[pid]; if (!X || !p || !p.charId) return;
    const st = (X.stains[p.charId] || [])[i], def = this.c.envelopes.find((e) => e.id === id); if (!st || !def) return;
    if (st.st !== "L") return this.emit({ to: pid, kind: "toast", text: "Vết nhơ này đã công khai rồi." });
    if (!this.envAvail(id)) return this.emit({ to: pid, kind: "toast", text: "Phong bì #" + def.no + " hiện không nhận Vết nhơ (chưa mở quyền góp hoặc đã bóc)." });
    const e = X.envs[id]; if (e.paid.length >= def.cost) return this.emit({ to: pid, kind: "toast", text: "Phong bì đã đủ phí." });
    st.st = "P"; st.env = id; st.at = Date.now(); st.ph = this.phaseDef().key;
    e.paid.push({ c: p.charId, i });
    if (p.charId === this.c.truth.glass && i === 0 && X.min35) X.datAfter = true; // Đạt lật Vết nhơ tráo ly sau phút 35, trước bỏ phiếu
    const ch = this.c.characters.find((x) => x.id === p.charId);
    this.log(ch.short + " công khai Vết nhơ " + (i + 1) + ": “" + ch.stains[i] + "” → Phong bì #" + def.no + " (" + e.paid.length + "/" + def.cost + ").", { kind: "reveal" });
    this.emit({ to: null, kind: "sfx", name: "stainDrop" });
    this.emit({ to: null, kind: "envfx", ev: "stain", char: p.charId, i, env: id });
    if (e.paid.length >= def.cost) this.envOpen(id, "stains");
  };
  E.envOpen = function (id, how) {
    const s = this.s, X = s.env, def = this.c.envelopes.find((e) => e.id === id), e = X.envs[id];
    if (!def || e.open) return;
    e.open = true; e.how = how; e.at = Date.now();
    def.cards.forEach((cid) => { s.public[cid] = { by: "gm", at: Date.now() }; });
    this.log("Phong Bì Đỏ #" + def.no + " — " + def.title + " đã mở" + (how === "breach" ? " bằng giải mã khẩn cấp" : "") + ".", { kind: "phase" });
    this.envNarr("env-" + id + (how === "breach" && this.c.narration["env-" + id + "-breach"] ? "-breach" : ""));
    this.emit({ to: null, kind: "envfx", ev: "open", env: id });
    if (id === "E3") { // gói tin mật chỉ tới hung thủ và đồng phạm, mở Kênh mật; 3 người còn lại không thấy dấu hiệu gì
      X.env3 = true;
      const T = this.c.truth;
      [T.main, T.accomplice].forEach((cid) => this.envAlert(cid, "payload" + cid, "evilLock"));
    }
    if (id === "E4") this.emit({ to: null, kind: "ambience", name: "climax" });
  };
  E.envAlert = function (charId, key, sfx) {
    const X = this.s.env; X.alerts[charId] = X.alerts[charId] || [];
    if (!X.alerts[charId].includes(key)) X.alerts[charId].push(key);
    const pid = this.pidOfChar(charId); if (pid) this.emit({ to: pid, kind: "envalert", alert: key, sfx: sfx || null });
  };
  E.envMin35 = function () {
    const s = this.s, X = s.env, c = this.c; if (!X || X.min35) return;
    X.min35 = true; X.min35At = Date.now();
    c.characters.forEach((ch) => (c.poisoned.includes(ch.id) ? this.envAlert(ch.id, "symptom", "tinnitus") : this.envAlert(ch.id, "observe", null)));
    (c.cards.twist || []).forEach((card) => { s.public[card.id] = { by: "gm", at: Date.now() }; });
    this.log("Phút 35 (55:00): độc tố phát tác. Kết quả quét sinh học đã hiện trên bảng chung. Phong bì #3 mở nhận Vết nhơ.", { kind: "phase" });
    this.envNarr("min35");
    this.emit({ to: null, kind: "ambience", name: "heart" });
  };
  E.envEvil = function (pid, text) {
    const s = this.s, X = s.env, p = s.players[pid], T = this.c.truth, ph = this.phaseDef();
    if (!p || !X.env3 || !ph || ph.final || (p.charId !== T.main && p.charId !== T.accomplice)) return;
    text = String(text || "").slice(0, 400).trim(); if (!text) return;
    X.evil.push({ c: p.charId, text, at: Date.now() }); if (X.evil.length > 200) X.evil.shift();
    if (p.charId === T.main) X.khangChat = true;
    const other = this.pidOfChar(p.charId === T.main ? T.accomplice : T.main);
    if (other) this.emit({ to: other, kind: "envfx", ev: "evil" });
  };
  E.envBreach = function (pid, ans) {
    const s = this.s, X = s.env, B = this.c.breach;
    if (!X.breach || X.breach.done || !s.players[pid] || !s.players[pid].charId) return;
    if (X.breach.tried[pid]) return this.emit({ to: pid, kind: "toast", text: "Bạn đã dùng lượt giải mã của mình." });
    X.breach.tried[pid] = true;
    if (B.questions.every((q) => ans[q.id] === q.answer)) {
      X.breach.done = true; X.breach.ok = true;
      this.log(this.playerLabel(pid) + " giải mã khẩn cấp thành công!", { kind: "reveal" });
      this.envOpen("E5", "breach");
    } else {
      this.emit({ to: pid, kind: "toast", text: "Sai tổ hợp. Phong bì #5 vẫn khóa." });
      this.log(this.playerLabel(pid) + " giải mã khẩn cấp nhưng sai tổ hợp.");
    }
  };
  E.envTick = function () {
    const s = this.s, X = s.env, ph = this.phaseDef(), c = this.c; if (!X || !ph) return false;
    let ch = false;
    const st = this.envStory().at, rem = this.remaining(), total = ph.minutes ? ph.minutes * 60000 * s.pace : 0;
    if (ph.key === "r2" && !X.min35 && st <= 3300) { this.envMin35(); ch = true; }
    const opened = Object.values(X.envs).filter((e) => e.open).length;
    if (ph.key === "r1" && !X.hints.A && st <= 4080 && opened < 1) {
      X.hints.A = true; this.envNarr("hintA"); this.log("Gợi ý của quản trò: rà soát lại thẻ hiện trạng thi thể.", { kind: "hint" }); ch = true;
    }
    if (ph.key === "r3" && !X.hints.B && st <= 1950 && X.stains[c.truth.glass] && X.stains[c.truth.glass][0].st === "L") {
      X.hints.B = true; this.envNarr("hintB"); this.envAlert(c.truth.glass, "nudge" + c.truth.glass, "message");
      this.log("Gợi ý của quản trò: đặt kết quả quét sinh học cạnh sơ đồ ghế và cơ chế cảm biến ly.", { kind: "hint" }); ch = true;
    }
    const B = c.breach;
    if (ph.key === "r3" && B && !X.breach && st <= B.atStory && !X.envs.E5.open && this.envPublicCount() >= B.minPublic) {
      X.breach = { endsAt: Date.now() + B.seconds * 1000, tried: {}, done: false, ok: false };
      this.envNarr("breach"); this.log("Giao thức Giải mã Khẩn cấp phong bì #5: mỗi người một lượt, " + B.seconds + " giây.", { kind: "phase" }); ch = true;
    }
    if (X.breach && !X.breach.done && Date.now() >= X.breach.endsAt) { X.breach.done = true; this.log("Hết giờ giải mã khẩn cấp. Phong bì #5 vẫn cần 2 Vết nhơ."); ch = true; }
    // thúc ép khi phong bì còn kẹt (không chen ngang lời dẫn vừa phát)
    if (["r1", "r2", "r3"].includes(ph.key) && rem != null && Date.now() - X.lastNarr > 25000 && c.envelopes.some((e) => this.envAvail(e.id))) {
      if (!X.warn.l1 && ph.key !== "r2" && rem <= total / 2 && rem > 90000 * s.pace) { X.warn.l1 = true; this.envNarr("pressure1"); ch = true; }
      else if (!X.warn.l2 && rem <= 90000 * s.pace && rem > 15000) { X.warn.l2 = true; X.warn.l1 = true; this.envNarr("pressure2"); ch = true; }
    }
    return ch;
  };
  E.envBeforeNext = function () {
    const s = this.s, X = s.env, ph = this.phaseDef(); if (!X || !ph) return true;
    if (ph.key === "r2" && !X.min35) this.envMin35(); // không để mất sự kiện phút 35 khi qua vòng sớm
    if (ph.key === "r3") {
      Object.keys(X.envs).forEach((id) => { const e = X.envs[id]; if (!e.open) { e.expired = true; if (e.paid.length) this.log("Phong bì #" + id.slice(1) + " khóa vĩnh viễn ở " + e.paid.length + " Vết nhơ; Vết nhơ đã công khai không hoàn lại."); } });
      if (X.breach) X.breach.done = true;
    }
    if (ph.vote) return this.envCount();
    return true;
  };
  const tallyOf = (list, key) => { const t = {}; list.forEach((b) => { if (b && b[key]) t[b[key]] = (t[b[key]] || 0) + 1; }); return t; };
  const topsOf = (t, excl) => { const ks = Object.keys(t).filter((k) => k !== excl); if (!ks.length) return []; const m = Math.max.apply(null, ks.map((k) => t[k])); return ks.filter((k) => t[k] === m); };
  // kiểm phiếu: phiếu đã chốt hoặc nháp hợp lệ (đủ câu 1, 2) được tính; còn lại là phiếu trắng. Hòa thì bầu lại 45 giây (một lần).
  E.envCount = function () {
    const s = this.s, X = s.env;
    if (!X.tie) {
      const B = {}; this.seated().forEach((pid) => { const d = X.drafts[pid]; B[pid] = d && d.main && d.acc ? d : null; if (B[pid]) s.votes[pid] = B[pid]; });
      X.initial = B;
      const list = Object.values(B), topM = topsOf(tallyOf(list, "main"));
      const main = topM.length === 1 ? topM[0] : null;
      let acc = null, tieA = null;
      if (topM.length <= 1) { const topA = topsOf(tallyOf(list, "acc"), main); if (topA.length === 1) acc = topA[0]; else if (topA.length > 1) tieA = topA; }
      if ((topM.length > 1 || tieA) && !X.tieUsed) {
        X.tieUsed = true; X.tieDrafts = {}; X.locked = {};
        X.tie = { main: topM.length > 1 ? topM : null, acc: tieA, mainFixed: topM.length > 1 ? null : main, done: false };
        s.paused = false; s.phaseEndsAt = Date.now() + 45000;
        this.log("Hòa phiếu! Bầu lại trong 45 giây giữa các tên đồng hạng.", { kind: "phase" });
        this.envNarr("tie");
        return false;
      }
      X.final = { main, acc }; return true;
    }
    const T = X.tie, TB = this.seated().map((pid) => X.tieDrafts[pid] || null);
    let main, acc;
    if (T.main) {
      const tp = topsOf(tallyOf(TB.filter((b) => b && T.main.includes(b.main)), "main")); main = tp.length === 1 ? tp[0] : null;
      const ta = topsOf(tallyOf(Object.values(X.initial || {}), "acc"), main); acc = ta.length === 1 ? ta[0] : null;
    } else {
      main = T.mainFixed;
      const tp = topsOf(tallyOf(TB.filter((b) => b && T.acc.includes(b.acc)), "acc"), main); acc = tp.length === 1 ? tp[0] : null;
    }
    T.done = true; T.result = { main, acc };
    X.final = { main, acc }; return true;
  };
  E.envVote = function (pid, b) {
    const s = this.s, X = s.env, p = s.players[pid], ids = this.c.characters.map((c) => c.id), G = this.c.ballot.glass; b = b || {};
    if (!X || X.locked[pid]) return;
    if (X.tie && !X.tie.done) {
      const T = X.tie, d = {};
      if (T.main && T.main.includes(b.main)) d.main = b.main;
      if (T.acc && T.acc.includes(b.acc)) d.acc = b.acc;
      X.tieDrafts[pid] = d;
      if (b.confirm && ((T.main && !d.main) || (T.acc && !d.acc))) return this.emit({ to: pid, kind: "toast", text: "Hãy chọn một trong các tên đồng hạng." });
    } else {
      const main = ids.includes(b.main) ? b.main : null;
      const acc = b.acc === "NONE" || ids.includes(b.acc) ? b.acc : null;
      if (main && acc && main === acc) return this.emit({ to: pid, kind: "toast", text: "Hung thủ và đồng phạm phải là hai người khác nhau." });
      const d = { main, acc };
      if (G && p.charId === G.who && G.options.includes(b.glass)) d.glass = b.glass;
      X.drafts[pid] = d;
      if (b.confirm && !(main && acc)) return this.emit({ to: pid, kind: "toast", text: "Hãy chọn đủ Câu 1 và Câu 2 trước khi xác nhận." });
    }
    if (!b.confirm) return;
    X.locked[pid] = true; this.log(this.playerLabel(pid) + " đã xác nhận phiếu.");
    if (this.seated().every((x) => X.locked[x] || !s.players[x].online)) { this.log("Tất cả đã chốt phiếu."); this.next(); }
  };
  // chấm điểm theo hồ sơ 5 vai (thang 10) — dùng phiếu vòng chính của từng người; kết cục dùng kết quả cuối (sau bầu lại)
  E.envResults = function () {
    const s = this.s, c = this.c, X = s.env, T = c.truth, F = X.final || { main: null, acc: null };
    const outcome = F.main === T.main ? (F.acc === T.accomplice ? "GOOD_FULL_WIN" : "GOOD_PARTIAL_WIN") : "EVIL_FULL_WIN";
    const B = X.initial || {}, seated = this.seated(), roles = c.characters.map((x) => x.id);
    const votes = seated.map((pid) => ({ pid, role: s.players[pid].charId, b: B[pid] || null }));
    const cm = (r) => votes.filter((v) => v.b && v.b.main === r).length, ca = (r) => votes.filter((v) => v.b && v.b.acc === r).length;
    const maxM = Math.max.apply(null, [0].concat(roles.map(cm))), maxA = Math.max.apply(null, [0].concat(roles.map(ca)));
    const good = roles.filter((r) => r !== T.main && r !== T.accomplice);
    const gv = votes.filter((v) => good.includes(v.role) && v.b);
    const gm = (r) => gv.filter((v) => v.b.main === r).length, ga = (r) => gv.filter((v) => v.b.acc === r).length;
    const L = (r, i) => !!(X.stains[r] && X.stains[r][i] && X.stains[r][i].st === "L");
    const P = (r, i) => !L(r, i);
    const pubN = (r) => (X.stains[r] || []).filter((x) => x.st === "P").length;
    const opened = Object.values(X.envs).filter((e) => e.open).length;
    const vOf = (r) => (votes.find((v) => v.role === r) || {}).b || null;
    const right = (r) => { const v = vOf(r); return [{ text: "Bầu đúng Hung thủ (Câu 1)", pts: 3, ok: !!v && v.main === T.main }, { text: "Bầu đúng Đồng phạm (Câu 2)", pts: 2, ok: !!v && v.acc === T.accomplice }]; };
    const A = T.accomplice, M = T.main, G = T.glass;
    const items = {};
    items[M] = [
      { text: "Thoát tội: Câu 1 không chọn ra bạn", pts: 4, ok: F.main !== M },
      { text: "Giữ kín Vết nhơ 1", pts: 1, ok: L(M, 0) },
      { text: "Giữ kín Vết nhơ 2", pts: 1, ok: L(M, 1) },
      { text: "Gửi tin trong Kênh mật", pts: 1, ok: X.env3 && X.khangChat },
      // Phong bì #3 không mở thì không có Kênh mật: phần bảo vệ đồng phạm được trọn +2
      { text: "Đồng phạm không bị chọn ở Câu 2", pts: X.env3 ? 1 : 2, ok: F.acc !== A },
      { text: "Ít nhất 2 người vô tội bầu người vô tội ở Câu 1", pts: 2, ok: votes.filter((v) => good.includes(v.role) && v.b && good.includes(v.b.main)).length >= 2 },
    ];
    items[A] = [
      { text: "Bảo vệ liên minh: Câu 1 không chọn ra hung thủ", pts: 4, ok: F.main !== M },
      { text: "Giữ kín Vết nhơ 1", pts: 1, ok: L(A, 0) },
      { text: "Giữ kín Vết nhơ 2", pts: 1, ok: L(A, 1) },
      // chỉ đếm phiếu của người vô tội, để phe Ác không tự bơm phiếu cho Bảo
      { text: "Người vô tội nghi Bảo nhiều hơn nghi bạn", pts: 2, ok: gm("BAO") + ga("BAO") > gm(A) + ga(A) },
      { text: "Bạn không bị chọn là Đồng phạm", pts: 2, ok: F.acc !== A },
    ];
    items.QUYEN = right("QUYEN").concat([
      { text: "Thanh minh: không thuộc nhóm nhiều phiếu nhất Câu 1", pts: 3, ok: maxM === 0 || cm("QUYEN") < maxM },
      { text: "Công khai đúng 1 Vết nhơ, hoặc cả 2 khi bàn mở ≥ 4 phong bì", pts: 2, ok: pubN("QUYEN") === 1 || (pubN("QUYEN") === 2 && opened >= 4) },
    ]);
    items.BAO = right("BAO").concat([
      { text: "Không thuộc nhóm nhiều phiếu nhất Câu 1", pts: 2, ok: maxM === 0 || cm("BAO") < maxM },
      { text: "Không thuộc nhóm nhiều phiếu nhất Câu 2 (hoặc chỉ 1 phiếu khi ≥ 2 người chọn Không có đồng phạm)", pts: 1, ok: maxA === 0 || ca("BAO") < maxA || (ca("BAO") <= 1 && votes.filter((v) => v.b && v.b.acc === "NONE").length >= 2) },
      { text: "Chỉ đúng người tác động vào ly của bạn", pts: 2, ok: !!vOf("BAO") && vOf("BAO").glass === G },
    ]);
    items[G] = right(G).concat([
      { text: "Không thuộc nhóm nhiều phiếu nhất Câu 1", pts: 2, ok: maxM === 0 || cm(G) < maxM },
      { text: "Lật Vết nhơ 1 sau phút 35, trước bỏ phiếu", pts: 2, ok: P(G, 0) && X.datAfter },
      { text: "Đã lật Vết nhơ 1 và ≥ 2 người khác bầu đúng hung thủ", pts: 1, ok: P(G, 0) && votes.filter((v) => v.role !== G && v.b && v.b.main === M).length >= 2 },
    ]);
    const rows = seated.map((pid) => {
      const p = s.players[pid], it = items[p.charId] || [];
      return { pid, name: p.name, charId: p.charId, culprit: p.charId === M, vote: B[pid] || null, items: it, score: Math.min(10, it.reduce((a, x) => a + (x.ok ? x.pts : 0), 0)) };
    }).sort((a, b) => b.score - a.score);
    s.results = { outcome, final: F, initial: B, tie: X.tie || null, rows, env3: X.env3, opened, tally: { main: tallyOf(Object.values(B), "main"), acc: tallyOf(Object.values(B), "acc") }, caught: F.main === M, holders: {} };
    this.log({ GOOD_FULL_WIN: "Phe Thiện toàn thắng: két thuốc giải đã mở.", GOOD_PARTIAL_WIN: "Bán thắng: hung thủ bị khống chế, đồng phạm biến mất.", EVIL_FULL_WIN: "Phe Ác toàn thắng: di chúc chôn vùi dưới đáy ly." }[outcome], { kind: "phase" });
    this.log(E.THANKS, { kind: "phase" });
  };
  E.envView = function (pid, asWatcher) {
    const s = this.s, X = s.env, c = this.c, ph = this.phaseDef(), story = this.envStory();
    if (!X) return { story };
    const me = pid && s.players[pid] ? s.players[pid].charId : null;
    const full = !pid && !!asWatcher, final = !!(ph && ph.final), T = c.truth;
    const evilSide = me === T.main || me === T.accomplice;
    const stains = [];
    c.characters.forEach((ch) => (X.stains[ch.id] || []).forEach((st, i) => { if (st.st === "P" || full || final) stains.push({ c: ch.id, i, st: st.st, env: st.env, at: st.at }); }));
    stains.sort((a, b) => (a.at || 9e15) - (b.at || 9e15));
    const tieOn = X.tie && !X.tie.done;
    return {
      story, min35: X.min35, env3: X.env3, publicCount: this.envPublicCount(),
      envs: c.envelopes.map((e) => { const x = X.envs[e.id]; return { id: e.id, paid: x.paid, open: x.open, how: x.how, expired: !!x.expired, avail: this.envAvail(e.id) }; }),
      stains,
      mine: me ? X.stains[me].map((st, i) => ({ i, st: st.st, env: st.env })) : null,
      alerts: me ? X.alerts[me] || [] : full ? X.alerts : [],
      evil: (evilSide && X.env3) || full || final ? X.evil : null,
      breach: X.breach && !X.breach.done ? { rem: Math.max(0, X.breach.endsAt - Date.now()), tried: !!(pid && X.breach.tried[pid]) } : null,
      breachOk: !!(X.breach && X.breach.ok),
      vote: ph && ph.vote ? {
        draft: pid ? (tieOn ? X.tieDrafts[pid] : X.drafts[pid]) || null : null,
        locked: !!(pid && X.locked[pid]), lockedIds: Object.keys(X.locked).filter((x) => X.locked[x]),
        tie: tieOn ? { main: X.tie.main, acc: X.tie.acc, mainFixed: X.tie.mainFixed } : null,
        all: full ? (tieOn ? X.tieDrafts : X.drafts) : null,
      } : null,
    };
  };

  // ---------- Phiếu tự gõ (ballot.free) ----------
  // Chữ gõ được bỏ dấu, viết thường, tách từ; mỗi lựa chọn có kw = danh sách nhóm, mọi nhóm phải khớp, mỗi nhóm khớp nếu có một cụm từ trong đó.
  // Khớp đúng một lựa chọn thì lấy lựa chọn đó; không khớp hoặc khớp nhiều lựa chọn thì tính là "khác" (KHAC).
  const normVi = (t) => " " + String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim() + " ";
  function freeMatch(text, cands) {
    const n = normVi(text);
    const hit = cands.filter((c) => (c.kw || []).length && c.kw.every((g) => [].concat(g).some((w) => n.includes(normVi(w)))));
    return hit.length === 1 ? hit[0].id : "KHAC";
  }
  function freeBallot(c, b) {
    const B = c.ballot, out = {}, txt = {}, people = c.characters.concat(c.npcs || []);
    const qs = [Object.assign({ id: "culprit", options: "characters" }, B.culprit), Object.assign({ id: "time" }, B.time), Object.assign({ id: "motive" }, B.motive)].concat(B.extra || []);
    qs.forEach((q) => { const t = String(b[q.id] || "").slice(0, 120); txt[q.id] = t; out[q.id] = freeMatch(t, q.options === "characters" ? people : q.options); });
    if (b.honor) out.honor = b.honor;
    out.text = txt; return out;
  }
  // Biến thể theo phòng (vd. mỗi phòng VIP một hung thủ): caseData.variants[mã phòng] ghi đè vài phần của vụ.
  // Sửa thẳng vào caseData (giữ bản gốc ở __base để đổi phòng thì trả lại), trả về chính caseData.
  function applyVariant(c, code) {
    if (!c || !c.variants) return c;
    const key = (c.variantOf || {})[code] || code, want = c.variants[key] ? key : "";
    if ((c.__variant || "") === want) return c;
    if (!c.__base) { c.__base = {}; Object.values(c.variants).forEach((v) => Object.keys(v).forEach((k) => { if (!(k in c.__base)) c.__base[k] = c[k]; })); }
    Object.keys(c.__base).forEach((k) => { c[k] = c.__base[k]; });
    if (want) Object.keys(c.variants[want]).forEach((k) => { c[k] = c.variants[want][k]; });
    c.__variant = want;
    return c;
  }

  root.KbsEngine = { createState, Engine, applyVariant, freeMatch };
  if (typeof module !== "undefined") module.exports = root.KbsEngine;
})(typeof window !== "undefined" ? window : globalThis);
