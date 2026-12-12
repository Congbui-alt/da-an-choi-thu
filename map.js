// Sơ đồ: vụ Hoa Sứ vẽ tay riêng (CASE.map = "hoa-su"), vụ khác vẽ lưới tự động. Vẽ bằng SVG, chữ tiếng Việt rõ ràng). Phòng có `loc` trùng tên địa điểm lục soát thì bấm được.
(function () {
  const F1 = [
    { name: "Phòng cô Diệp", loc: "Phòng Diệp", x: 40, y: 40, w: 150, h: 140 },
    { name: "Phòng khách", loc: "Phòng khách", x: 190, y: 40, w: 200, h: 140, extra: "fire tree stairMain" },
    { name: "Hành lang đông", loc: "Hành lang đông", x: 390, y: 40, w: 70, h: 220, vertical: true, extra: "cabinet stairBack" },
    { name: "Thư phòng", loc: "Thư phòng", x: 460, y: 40, w: 200, h: 175, extra: "clock safe desk window" },
    { name: "Phòng ăn", x: 40, y: 180, w: 170, h: 120, extra: "table" },
    { name: "Bếp", loc: "Bếp", x: 210, y: 180, w: 180, h: 120, extra: "backdoor" },
    { name: "Phòng chú Tư", loc: "Phòng Tư", x: 210, y: 300, w: 100, h: 70, small: true },
    { name: "Nhà kho", loc: "Nhà kho", x: 310, y: 300, w: 80, h: 70, small: true },
  ];
  const F2 = [
    { name: "Phòng Quân", loc: "Phòng Quân", x: 130, y: 40, w: 130, h: 95 },
    { name: "Phòng ông bà (bà Lan)", short: "Phòng bà Lan", loc: "Phòng Lan", x: 260, y: 40, w: 130, h: 95, extra: "doorS" },
    { name: "Hành lang tầng 2", loc: "Hành lang tầng 2", x: 130, y: 135, w: 330, h: 45, corridor: true },
    { name: "Phòng khách (BS Hiền)", short: "Phòng BS Hiền", loc: "Phòng Hiền", x: 260, y: 180, w: 130, h: 100, extra: "doorN" },
    { name: "Cầu thang", x: 130, y: 180, w: 130, h: 100, extra: "stairs" },
    { name: "Đầu cầu thang phụ", x: 390, y: 180, w: 70, h: 100, small: true, extra: "stairs" },
  ];
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function stairs(x, y, w, h) {
    let s = ""; const n = 6;
    for (let i = 1; i < n; i++) s += '<line x1="' + (x + 6) + '" y1="' + (y + (h * i) / n) + '" x2="' + (x + w - 6) + '" y2="' + (y + (h * i) / n) + '" class="thin"/>';
    return s;
  }
  function extras(r) {
    const e = r.extra || "", out = [];
    const { x, y, w, h } = r;
    if (e.includes("fire")) out.push('<rect x="' + (x + w / 2 - 22) + '" y="' + (y + 2) + '" width="44" height="10" class="obj"/><text x="' + (x + w / 2) + '" y="' + (y + 24) + '" class="note">lò sưởi</text>');
    if (e.includes("tree")) out.push('<path d="M' + (x + 22) + " " + (y + 108) + " l10 -24 l10 24 z M" + (x + 25) + " " + (y + 96) + ' l7 -16 l7 16 z" class="tree"/>');
    if (e.includes("stairMain")) out.push('<rect x="' + (x + w - 52) + '" y="' + (y + h - 50) + '" width="46" height="44" class="obj-l"/>' + stairs(x + w - 52, y + h - 50, 46, 44) + '<text x="' + (x + w - 29) + '" y="' + (y + h - 54) + '" class="note">cầu thang chính</text>');
    if (e.includes("cabinet")) out.push('<rect x="' + (x + w - 14) + '" y="' + (y + 72) + '" width="10" height="50" class="obj"/><text x="' + (x + w / 2 - 4) + '" y="' + (y + 100) + '" class="note">tủ kính</text>');
    if (e.includes("stairBack")) out.push('<rect x="' + (x + 6) + '" y="' + (y + h - 56) + '" width="' + (w - 12) + '" height="50" class="obj-l"/>' + stairs(x + 6, y + h - 56, w - 12, 50) + '<text x="' + (x + w / 2) + '" y="' + (y + h - 60) + '" class="note">thang phụ</text>');
    if (e.includes("clock")) out.push('<rect x="' + (x + 10) + '" y="' + (y + 8) + '" width="14" height="34" class="obj"/><text x="' + (x + 30) + '" y="' + (y + 28) + '" class="note" text-anchor="start">đồng hồ</text>');
    if (e.includes("safe")) out.push('<rect x="' + (x + w - 34) + '" y="' + (y + 8) + '" width="26" height="24" class="obj"/><text x="' + (x + w - 40) + '" y="' + (y + 24) + '" class="note" text-anchor="end">két sắt</text>');
    if (e.includes("desk")) out.push('<rect x="' + (x + w / 2 - 36) + '" y="' + (y + h / 2 + 22) + '" width="72" height="26" class="obj-l"/><text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 39) + '" class="note">bàn</text>');
    if (e.includes("window")) out.push('<line x1="' + (x + w - 80) + '" y1="' + (y + h) + '" x2="' + (x + w - 30) + '" y2="' + (y + h) + '" class="win"/><text x="' + (x + w - 55) + '" y="' + (y + h + 14) + '" class="note">cửa sổ</text>');
    if (e.includes("table")) out.push('<rect x="' + (x + 30) + '" y="' + (y + 52) + '" width="' + (w - 60) + '" height="24" rx="10" class="obj-l"/>');
    if (e.includes("backdoor")) out.push('<line x1="' + (x + w - 60) + '" y1="' + (y + h) + '" x2="' + (x + w - 30) + '" y2="' + (y + h) + '" class="door"/><text x="' + (x + w - 45) + '" y="' + (y + h - 6) + '" class="note">cửa sau</text>');
    if (e.includes("doorS")) out.push('<line x1="' + (x + w - 34) + '" y1="' + (y + h) + '" x2="' + (x + w - 12) + '" y2="' + (y + h) + '" class="door"/>');
    if (e.includes("doorN")) out.push('<line x1="' + (x + w - 34) + '" y1="' + y + '" x2="' + (x + w - 12) + '" y2="' + y + '" class="door"/>');
    if (e.includes("stairs")) out.push(stairs(x + 8, y + h * 0.52, w - 16, h * 0.44));
    return out.join("");
  }

  // opts.state: { [loc]: "open" | "empty" | "blocked" } — vẽ phòng lục soát được thành nút bấm
  function room(r, opts) {
    const st = r.loc && opts.state ? opts.state[r.loc] : null;
    const cls = "room" + (r.corridor ? " corr" : "") + (st ? " " + st : opts.plain && opts.state && !r.corridor ? " plain" : "");
    const label = r.short && r.w < 140 ? r.short : r.name;
    const ty = r.vertical ? r.y + 22 : r.extra && /stairs/.test(r.extra) ? r.y + r.h * 0.35 : r.small ? r.y + r.h / 2 + 4 : r.corridor ? r.y + r.h / 2 + 5 : r.y + r.h / 2 - (r.extra && /desk|stairMain/.test(r.extra) ? 14 : 0);
    let g = '<g class="' + cls + '"' + (st === "open" ? ' data-act="search" data-loc="' + esc(r.loc) + '" tabindex="0" role="button" aria-label="Lục soát ' + esc(r.loc) + '"' : "") + ">";
    g += '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" class="box"/>';
    g += extras(r);
    if (r.vertical) g += '<text x="' + (r.x + r.w / 2) + '" y="' + ty + '" class="lbl sm">Hành lang</text><text x="' + (r.x + r.w / 2) + '" y="' + (ty + 16) + '" class="lbl sm">' + esc(r.name.replace(/^Hành lang /, "")) + "</text>";
    else g += '<text x="' + (r.x + r.w / 2) + '" y="' + ty + '" class="lbl' + (r.small ? " sm" : "") + '">' + esc(label) + "</text>";
    if (st && opts.left && opts.left[r.loc] != null && st !== "blocked") g += '<text x="' + (r.x + r.w / 2) + '" y="' + (ty + (r.vertical ? 34 : 17)) + '" class="cnt">' + (opts.left[r.loc] ? "còn " + opts.left[r.loc] + " thứ" : "đã lục sạch") + "</text>";
    if (st === "blocked") g += '<text x="' + (r.x + r.w / 2) + '" y="' + (ty + 15) + '" class="cnt">phòng của bạn</text>';
    return g + "</g>";
  }

  function floor1(opts) {
    const st = opts.state || {}, gst = st["Vườn"] || "";
    let s = '<svg viewBox="0 0 760 420" class="map" role="img" aria-label="Sơ đồ tầng 1">';
    // vườn
    s += '<g class="room garden' + (gst ? " " + gst : "") + '"' + (gst === "open" ? ' data-act="search" data-loc="Vườn" tabindex="0" role="button"' : "") + '>' +
      '<path d="M400 225 H740 V410 H400 Z" class="box"/>' +
      '<text x="560" y="300" class="lbl">Vườn</text>' + (gst && opts.left ? '<text x="560" y="315" class="cnt">' + (opts.left["Vườn"] ? "còn " + opts.left["Vườn"] + " thứ" : "đã lục sạch") + "</text>" : "") +
      '<circle cx="430" cy="380" r="9" class="tree"/><circle cx="455" cy="395" r="7" class="tree"/><circle cx="720" cy="245" r="9" class="tree"/>' +
      '<rect x="640" y="335" width="90" height="62" class="obj-l"/><text x="685" y="362" class="note">nhà xe</text><text x="685" y="376" class="note">máy phát điện</text>' +
      '<line x1="520" y1="410" x2="560" y2="410" class="gate"/><text x="540" y="404" class="note">cổng sau</text></g>';
    F1.forEach((r) => (s += room(r, opts)));
    s += '<text x="40" y="26" class="flr">TẦNG 1</text><text x="740" y="26" class="compass" text-anchor="end">↑ Bắc</text>';
    return s + "</svg>";
  }
  function floor2(opts) {
    let s = '<svg viewBox="0 0 590 300" class="map" role="img" aria-label="Sơ đồ tầng 2">';
    // vị trí cửa phòng và đầu cầu thang phụ là manh mối (thẻ Hành lang tầng 2): chỉ vẽ khi thẻ đó đã lộ
    F2.forEach((r) => {
      if (!opts.detail2 && r.name === "Đầu cầu thang phụ") return;
      s += room(opts.detail2 ? r : Object.assign({}, r, { extra: (r.extra || "").replace(/door[NS]/g, "") }), opts);
    });
    if (!opts.detail2) s += '<rect x="390" y="135" width="70" height="145" class="unk"/><text x="425" y="210" class="note">?</text>';
    s += '<text x="130" y="26" class="flr">TẦNG 2</text>';
    return s + "</svg>";
  }
  // ---- sơ đồ chung cho vụ án khác: lưới ô phòng theo từng tầng/khu ----
  // CASE.map = { floors: [ { name: "Tầng 1", rooms: [ { name: "Phòng khách", loc: "Phòng khách" }, "Bếp", ... ] } ] }
  // không khai báo thì tự lấy mọi địa điểm lục soát làm một khu.
  function genericFloors(C) {
    if (C.map && C.map.floors) return C.map.floors;
    const seen = []; ["r1", "r2"].forEach((r) => ((C.locations || {})[r] || []).forEach((l) => { if (!seen.includes(l)) seen.push(l); }));
    return [{ name: "Hiện trường", rooms: seen }];
  }
  function genericFloor(f, opts) {
    const rooms = f.rooms.map((r) => (typeof r === "string" ? { name: r, loc: r } : Object.assign({ loc: r.name }, r)));
    const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(rooms.length)))), W = 170, H = 110, P = 20;
    const rows = Math.ceil(rooms.length / cols), vw = P * 2 + cols * W, vh = 40 + rows * H + P;
    let s = '<svg viewBox="0 0 ' + vw + " " + vh + '" class="map" role="img" aria-label="' + esc(f.name) + '">';
    rooms.forEach((r, i) => {
      s += room(Object.assign({}, r, { x: P + (i % cols) * W, y: 40 + Math.floor(i / cols) * H, w: W, h: H, small: false, extra: "" }), opts);
    });
    s += '<text x="' + P + '" y="26" class="flr">' + esc(String(f.name).toUpperCase()) + "</text>";
    return s + "</svg>";
  }

  // ---- Phần 2 «Người thứ sáu» (CASE.map.plan = "hoa-su-p2"): vẽ tay theo mục Không gian của kịch bản.
  // Chỉ dựa vào chi tiết có trong kịch bản: phòng nhạc cạnh chân cầu thang chính, cầu thang phụ ở cánh đông,
  // thư phòng nối nhà kính bằng lối có mái, nhà kính khuất khỏi phòng khách. Thứ tự phòng tầng 2 là bố trí trung tính.
  const P1 = [
    { name: "Phòng ăn", x: 30, y: 40, w: 150, h: 140 },
    { name: "Bếp", x: 30, y: 180, w: 150, h: 120 },
    { name: "Phòng khách", loc: "Phòng khách", x: 180, y: 40, w: 210, h: 170, extra: "fire stairP2" },
    { name: "Phòng nhạc", loc: "Phòng nhạc", x: 390, y: 40, w: 130, h: 170, extra: "piano" },
    { name: "Phòng Tư", loc: "Phòng Tư", x: 180, y: 210, w: 140, h: 90 },
    { name: "Phòng Diệp", loc: "Phòng Diệp", x: 320, y: 210, w: 200, h: 90 },
    { name: "Hành lang cánh đông", loc: "Hành lang cánh đông", x: 520, y: 40, w: 70, h: 260, vertical: true, extra: "stairBack" },
    { name: "Thư phòng", loc: "Thư phòng", x: 590, y: 40, w: 140, h: 130, extra: "desk" },
    { name: "Phòng lưu trữ", loc: "Phòng lưu trữ", x: 590, y: 170, w: 140, h: 130, extra: "shelves" },
  ];
  const P2 = [
    { name: "Phòng Quân", loc: "Phòng Quân", x: 180, y: 40, w: 140, h: 90 },
    { name: "Phòng Lan", loc: "Phòng Lan", x: 320, y: 40, w: 130, h: 90 },
    { name: "Phòng Hiền", loc: "Phòng Hiền", x: 450, y: 40, w: 130, h: 90 },
    { name: "Hành lang tầng 2", x: 180, y: 130, w: 400, h: 40, corridor: true },
    { name: "", x: 330, y: 170, w: 60, h: 110, extra: "stairs lblMain" },
    { name: "Phòng luật sư", loc: "Phòng luật sư", x: 390, y: 170, w: 130, h: 110, extra: "scene" },
    { name: "", x: 520, y: 170, w: 60, h: 110, extra: "stairs lblBack" },
  ];
  function p2Extras(r) {
    const e = r.extra || "", { x, y, w, h } = r; let o = "";
    if (e.includes("piano")) o += '<path d="M' + (x + 14) + " " + (y + 14) + " h44 v22 q-8 18 -26 18 h-18 z" + '" class="obj-l"/>';
    if (e.includes("shelves")) for (let i = 0; i < 3; i++) o += '<rect x="' + (x + w - 13) + '" y="' + (y + 14 + i * 36) + '" width="7" height="30" class="obj"/>';
    if (e.includes("scene")) o += '<path d="M' + (x + 10) + " " + (y + 10) + " l12 12 m0 -12 l-12 12" + '" class="xmark"/><text x="' + (x + 28) + '" y="' + (y + 21) + '" class="note red" style="text-anchor:start">hiện trường</text>';
    if (e.includes("stairP2")) o += '<rect x="' + (x + w - 52) + '" y="' + (y + h - 50) + '" width="46" height="44" class="obj-l"/>' + stairs(x + w - 52, y + h - 50, 46, 44) + '<text x="' + (x + w - 58) + '" y="' + (y + h - 30) + '" class="note" style="text-anchor:end">cầu thang</text><text x="' + (x + w - 58) + '" y="' + (y + h - 17) + '" class="note" style="text-anchor:end">chính</text>';
    if (e.includes("lblMain")) o += '<text x="' + (x + w / 2) + '" y="' + (y + 22) + '" class="note">thang</text><text x="' + (x + w / 2) + '" y="' + (y + 35) + '" class="note">chính</text>';
    if (e.includes("lblBack")) o += '<text x="' + (x + w / 2) + '" y="' + (y + 22) + '" class="note">thang</text><text x="' + (x + w / 2) + '" y="' + (y + 35) + '" class="note">phụ</text>';
    return o;
  }
  const p2Room = (r, opts) => room(Object.assign({}, r, { extra: (r.extra || "").replace(/piano|shelves|scene|lblMain|lblBack|stairP2/g, "") }), Object.assign({ plain: true }, opts)).replace(/<\/g>$/, p2Extras(r) + "</g>");
  function p2Floor1(opts) {
    const st = opts.state || {}, g = st["Nhà kính"] || "", left = opts.left || {};
    let s = '<svg viewBox="0 0 890 330" class="map p2" role="img" aria-label="Sơ đồ tầng 1 và nhà kính">';
    s += '<rect x="24" y="34" width="712" height="272" class="shell"/>';
    // lối có mái thư phòng → nhà kính
    s += '<path d="M736 92 H776 M736 118 H776" class="walk"/><text x="756" y="138" class="note">lối</text><text x="756" y="151" class="note">có mái</text>';
    s += '<g class="room glass' + (g ? " " + g : "") + '"' + (g === "open" ? ' data-act="search" data-loc="Nhà kính" tabindex="0" role="button" aria-label="Lục soát Nhà kính"' : "") + ">" +
      '<rect x="776" y="40" width="96" height="140" class="box"/>' +
      '<path d="M776 75 H872 M776 110 H872 M776 145 H872 M808 40 V180 M840 40 V180" class="pane"/>' +
      '<text x="824" y="198" class="lbl sm">Nhà kính</text>' +
      (g && left["Nhà kính"] != null ? '<text x="824" y="214" class="cnt">' + (left["Nhà kính"] ? "còn " + left["Nhà kính"] + " thứ" : "đã lục sạch") + "</text>" : '<text x="824" y="214" class="note">khuất khỏi</text><text x="824" y="227" class="note">phòng khách</text>') + "</g>";
    P1.forEach((r) => (s += p2Room(r, opts)));
    s += '<text x="30" y="24" class="flr">TẦNG 1</text><text x="872" y="24" class="compass" text-anchor="end">↑ Bắc</text>';
    return s + "</svg>";
  }
  function p2Floor2(opts) {
    let s = '<svg viewBox="160 0 440 300" class="map p2" role="img" aria-label="Sơ đồ tầng 2">';
    s += '<path d="M174 34 H586 V286 H324 V176 H174 Z" class="shell"/>';
    P2.forEach((r) => (s += p2Room(r, opts)));
    s += '<text x="180" y="24" class="flr">TẦNG 2</text>';
    return s + "</svg>";
  }
  function p2Html(opts) {
    return '<div class="map-swipe">← Vuốt ngang tầng 1 để xem cánh đông và nhà kính →</div><div class="maps p2"><div class="map-wrap">' + p2Floor1(opts) + '</div><div class="map-wrap">' + p2Floor2(opts) + "</div></div>" +
      '<div class="map-legend"><span><i class="sw room-sw"></i>Phòng</span>' + (opts.state ? '<span><i class="sw open-sw"></i>Bấm để lục soát</span><span><i class="sw empty-sw"></i>Đã lục sạch</span><span><i class="sw plain-sw"></i>Không lục soát</span>' : "") + "</div>";
  }
  // ---- «Đêm không ai nhớ» (CASE.id = "dem-khong-ai-nho"): biệt thự Đồi Vắng vẽ tay, một tầng.
  // Chỉ dùng chi tiết có trong kịch bản: sảnh (ti vi cũ, radio, loa, đồng hồ), hiên ngoài nền đất ướt, bếp, khu giặt,
  // hành lang là lối duy nhất tới căn phòng cuối hành lang (cửa hay kẹt). Phòng bên hành lang để trống, không đặt tên.
  function dkHtml() {
    const T = (x, y, t, c, extra) => '<text x="' + x + '" y="' + y + '" class="' + c + '"' + (extra || "") + ">" + t + "</text>";
    const R = (x, y, w, h, f) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"/>';
    let s = '<svg viewBox="0 0 900 560" class="map dk" role="img" aria-label="Sơ đồ biệt thự Đồi Vắng">';
    s += "<defs>" +
      '<pattern id="dkTile" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#efe4cc"/><path d="M0 0H22V22" fill="none" stroke="#d8c9a8" stroke-width="1"/></pattern>' +
      '<pattern id="dkWood" width="60" height="12" patternUnits="userSpaceOnUse"><rect width="60" height="12" fill="#e6d3b0"/><path d="M0 12H60M30 0V12" stroke="#cdb48a" stroke-width="1"/></pattern>' +
      '<pattern id="dkGrass" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#cfd3b0"/><path d="M3 10l2-5 2 5M9 6l1.5-4 1.5 4" stroke="#8c9a6a" stroke-width="1" fill="none"/></pattern>' +
      '<radialGradient id="dkMud" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#6b5236" stop-opacity=".75"/><stop offset="1" stop-color="#6b5236" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="dkLamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="dkDark" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#3a1a1a" stop-opacity=".05"/><stop offset="1" stop-color="#3a1a1a" stop-opacity=".38"/></radialGradient>' +
      "</defs>";
    // đồi, cây quanh nhà
    s += R(0, 0, 900, 560, "url(#dkGrass)");
    s += '<path d="M0 525 Q150 480 300 510 T600 500 T900 478 V560 H0 Z" fill="#b9bf95" opacity=".7"/><path d="M0 545 Q200 512 420 540 T900 520 V560 H0 Z" fill="#a4ab80" opacity=".7"/>';
    [[45, 110], [55, 300], [40, 450], [880, 120], [880, 300], [880, 450]].forEach((p) => (s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="13" fill="#7c8f5c" opacity=".8"/><circle cx="' + (p[0] + 9) + '" cy="' + (p[1] - 6) + '" r="9" fill="#6c8050" opacity=".8"/>'));
    s += T(450, 550, "đồi vắng · đường dốc xuống chân đồi", "note");
    // sàn
    s += R(110, 60, 150, 150, "url(#dkTile)") + R(110, 210, 150, 150, "url(#dkTile)");   // bếp, khu giặt
    s += R(260, 60, 390, 300, "url(#dkWood)");                                         // sảnh
    s += R(650, 60, 70, 450, "#ddd0b4");                                               // hành lang
    s += R(720, 60, 140, 160, "#e4d8bf") + R(720, 220, 140, 160, "#e4d8bf");          // phòng không tên
    s += R(720, 380, 140, 130, "url(#dkWood)") + R(720, 380, 140, 130, "url(#dkDark)"); // phòng cuối
    // hiên ngoài + nền đất ướt + mưa
    s += '<rect x="300" y="360" width="300" height="60" fill="#d9ccb0" stroke="#6b5c48" stroke-width="1.5"/>';
    [318, 366, 414, 462, 510, 558].forEach((x) => (s += '<circle cx="' + x + '" cy="414" r="5" fill="#8b6b4a" stroke="#2a221a"/>'));
    s += '<ellipse cx="420" cy="452" rx="110" ry="22" fill="url(#dkMud)"/><ellipse cx="530" cy="445" rx="45" ry="12" fill="url(#dkMud)"/>';
    s += '<path d="M392 450 q5 -4 10 0 M425 457 q5 -4 10 0 M458 448 q5 -4 10 0" stroke="#4a3a28" stroke-width="1.4" fill="none"/>';
    for (let i = 0; i < 16; i++) { const x = 290 + i * 21, y = 474 + (i % 3) * 9; s += '<line x1="' + x + '" y1="' + y + '" x2="' + (x - 4) + '" y2="' + (y + 10) + '" stroke="#6f8aa8" stroke-width="1.2" opacity=".7"/>'; }
    // đèn hành lang
    [115, 215, 315, 415].forEach((y) => (s += '<circle cx="685" cy="' + y + '" r="30" fill="url(#dkLamp)"/><circle cx="685" cy="' + y + '" r="3.5" fill="#c9962e"/>'));
    // tường (chừa khe làm cửa)
    const W = 'stroke="#2a221a" stroke-width="7" stroke-linecap="square" fill="none"';
    s += '<path d="M110 60 H860 V510 H650 V360 H600 M110 60 V360 H300 M110 210 H160 M205 210 H260" ' + W + "/>";
    s += '<path d="M260 60 V105 M260 150 V360" ' + W + "/>";                 // bếp ↔ sảnh: cửa 105-150
    s += '<path d="M300 360 H400 M460 360 H600" ' + W + "/>";               // sảnh ↔ hiên: cửa 400-460
    s += '<path d="M650 60 V85 M650 140 V360" ' + W + "/>";                 // sảnh ↔ hành lang: cửa 85-140
    s += '<path d="M720 60 V150 M720 190 V310 M720 350 V430 M720 490 V510 M720 220 H860 M720 380 H860" ' + W + "/>";
    // cánh cửa
    s += '<path d="M650 85 a55 55 0 0 1 55 55" stroke="#6b5c48" stroke-width="1.2" fill="none" stroke-dasharray="3 3"/><path d="M650 85 L700 112" stroke="#2a221a" stroke-width="3"/>';
    s += '<path d="M720 430 V490" stroke="#6b5236" stroke-width="7"/><path d="M720 430 L758 470" stroke="#2a221a" stroke-width="3"/><path d="M720 430 a60 60 0 0 1 42 60" stroke="#b3242f" stroke-width="1.3" fill="none" stroke-dasharray="4 3"/>';
    s += '<g transform="rotate(-6 704 450)"><rect x="692" y="440" width="22" height="16" fill="#f6d65a" stroke="#2a221a" stroke-width="1"/><text x="703" y="452" class="note" style="font-size:10px;font-style:normal;font-weight:700;stroke:none">!</text></g>';
    // nội thất sảnh
    s += '<rect x="285" y="78" width="92" height="22" rx="4" fill="#5a4636" stroke="#2a221a"/><rect x="292" y="82" width="78" height="14" fill="#7d8a8f"/>' + T(331, 117, "ti vi cũ", "note");
    s += '<rect x="400" y="78" width="40" height="22" rx="5" fill="#8b6b4a" stroke="#2a221a"/><circle cx="412" cy="89" r="6" fill="#d8c9a8" stroke="#2a221a"/><rect x="422" y="84" width="12" height="3" fill="#2a221a"/>' + T(420, 117, "radio", "note");
    s += '<rect x="610" y="150" width="22" height="30" fill="#3b3028" stroke="#2a221a"/><circle cx="621" cy="169" r="7" fill="#6b5c48"/><rect x="610" y="300" width="22" height="30" fill="#3b3028" stroke="#2a221a"/><circle cx="621" cy="319" r="7" fill="#6b5c48"/>' + T(602, 170, "loa", "note", ' style="text-anchor:end"');
    s += '<circle cx="520" cy="80" r="13" fill="#efe4cc" stroke="#2a221a" stroke-width="2"/><path d="M520 80 V71 M520 80 L526 83" stroke="#2a221a" stroke-width="1.6"/>' + T(520, 110, "đồng hồ sảnh", "note");
    s += '<path d="M290 150 h120 v16 h-120 z M290 150 v50 h16 v-34 M410 150 v50 h-16 v-34" fill="#9a7f63" stroke="#2a221a" stroke-width="1.5"/>' + T(350, 218, "sofa", "note");
    s += '<rect x="440" y="205" width="130" height="72" rx="32" fill="#c8a978" stroke="#2a221a" stroke-width="1.5"/>';
    [[457, 220], [505, 212], [552, 223], [470, 264], [530, 266]].forEach((p) => (s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#efe4cc" stroke="#7a1d22"/>'));
    s += '<circle cx="505" cy="241" r="14" fill="url(#dkLamp)"/><circle cx="505" cy="241" r="5" fill="#f5c55a"/>' + T(505, 296, "bàn tiệc", "note");
    // bếp, khu giặt
    s += '<rect x="118" y="68" width="22" height="134" fill="#b9a587" stroke="#2a221a"/><circle cx="129" cy="90" r="6" fill="none" stroke="#2a221a"/><circle cx="129" cy="112" r="6" fill="none" stroke="#2a221a"/><rect x="121" y="140" width="16" height="36" rx="3" fill="#d9e3e8" stroke="#2a221a"/>';
    s += '<rect x="170" y="100" width="60" height="50" fill="#c8a978" stroke="#2a221a"/>';
    s += '<rect x="122" y="300" width="44" height="44" rx="4" fill="#eef0ee" stroke="#2a221a"/><circle cx="144" cy="322" r="13" fill="#b8cbd6" stroke="#2a221a"/><rect x="176" y="300" width="44" height="44" rx="4" fill="#eef0ee" stroke="#2a221a"/><circle cx="198" cy="322" r="13" fill="#b8cbd6" stroke="#2a221a"/>';
    s += '<path d="M130 240 h115 M135 240 v35 M240 240 v35" stroke="#6b5c48" stroke-width="1.5"/>' + T(188, 292, "giá phơi", "note");
    // phòng cuối: giường, dấu hiện trường
    s += '<rect x="770" y="400" width="80" height="54" fill="#efe4cc" stroke="#2a221a" stroke-width="1.5"/><rect x="826" y="404" width="20" height="46" fill="#fffaf0" stroke="#b9a587"/>';
    s += '<path d="M780 470 l14 14 m0 -14 l-14 14" class="xmark"/>';
    // nhãn
    s += T(455, 340, "SẢNH", "lbl dkL");
    s += T(185, 192, "BẾP", "lbl dkL sm2");
    s += T(185, 228, "KHU GIẶT", "lbl dkL sm2");
    s += T(450, 395, "HIÊN", "lbl dkL sm2");
    s += T(420, 490, "nền đất ướt", "note");
    s += T(690, 290, "HÀNH LANG", "lbl dkL", ' transform="rotate(-90 690 290)"');
    s += T(790, 530, "PHÒNG CUỐI HÀNH LANG", "lbl dkL sm2 red");
       s += T(676, 470, "cửa hay kẹt", "note red", ' style="text-anchor:end"');
    s += T(640, 132, "lối duy nhất →", "note red", ' style="text-anchor:end"');
    s += '<path d="M685 160 V410" stroke="#b3242f" stroke-width="1.6" stroke-dasharray="6 5"/><path d="M679 405 L685 418 L691 405" fill="#b3242f"/>';
    s += T(110, 36, "BIỆT THỰ ĐỒI VẮNG", "flr");
    s += '<g transform="translate(860 30)"><circle r="16" fill="#efe4cc" stroke="#2a221a"/><path d="M0 -12 L5 4 L0 0 L-5 4 Z" fill="#7a1d22"/>' + T(0, 13, "B", "note", ' style="font-style:normal;font-weight:700"') + "</g>";
    s += "</svg>";
    return '<div class="maps dk"><div class="map-wrap">' + s + "</div></div>";
  }
  function html(opts) {
    opts = opts || {};
    const C = window.KBS_ACTIVE_CASE;
    if (C && C.map && C.map.plan === "hoa-su-p2") return p2Html(opts);
    if (C && C.id === "dem-khong-ai-nho") return dkHtml();
    if (C && C.map !== "hoa-su") {
      return '<div class="maps">' + genericFloors(C).map((f) => '<div class="map-wrap">' + genericFloor(f, opts) + "</div>").join("") + "</div>" +
        '<div class="map-legend"><span><i class="sw room-sw"></i>Phòng</span>' + (opts.state ? '<span><i class="sw open-sw"></i>Bấm để lục soát</span><span><i class="sw empty-sw"></i>Đã lục sạch</span>' : "") + "</div>";
    }
    return '<div class="maps"><div class="map-wrap">' + floor1(opts) + '</div><div class="map-wrap">' + floor2(opts) + "</div></div>" +
      '<div class="map-legend"><span><i class="sw room-sw"></i>Phòng</span>' + (opts.state ? '<span><i class="sw open-sw"></i>Bấm để lục soát</span><span><i class="sw empty-sw"></i>Đã lục sạch</span>' : "") + '<span class="dim">Chi tiết tầng 2 sẽ rõ hơn khi tìm được manh mối</span></div>';
  }
  window.KbsMap = { html };
})();
