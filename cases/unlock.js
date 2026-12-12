// Vụ án có mật khẩu (bản demo): file cases/<mã>.js chỉ chứa dữ liệu đã mã hóa (AES-GCM, khóa từ mật khẩu qua PBKDF2).
// Nhập đúng mật khẩu một lần thì máy này giữ bản đã giải mã, lần sau vào thẳng. Chạy trước app.js.
(function () {
  const L = window.KBS_LOCKED || {};
  const KEY = (id) => "kbs-mo-" + id;
  window.KBS_CASES = window.KBS_CASES || {};
  Object.keys(L).forEach((id) => {
    try { const t = localStorage.getItem(KEY(id)); if (t) { const c = JSON.parse(t); if (c && c.id === id && c.__ver === L[id].ver) window.KBS_CASES[id] = c; } } catch (e) {}
  });
  const b64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
  async function decrypt(id, pass) {
    const m = L[id], enc = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(m.salt), iterations: m.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const buf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(m.iv) }, key, b64(m.data));
    const c = JSON.parse(new TextDecoder().decode(buf)); c.__ver = m.ver; return c;
  }
  // vụ đang bị khóa mà người dùng muốn mở (qua ?vu= hoặc lần chọn trước)
  const Q = new URLSearchParams(location.search);
  let want = Q.get("vu"); if (!want) try { want = JSON.parse(localStorage.getItem("kbs-case")); } catch (e) {}
  if (!(want && (L[want] || window.KBS_CASES[want])) && !Object.keys(window.KBS_CASES).length) want = Object.keys(L)[0]; // chỉ có vụ khóa: hỏi mật khẩu ngay
  window.KBS_ASK_UNLOCK = function (id, after) {
    const m = L[id]; if (!m) return;
    const o = document.createElement("div"); o.className = "overlay"; o.style.zIndex = 9999;
    o.innerHTML = '<div class="panel" style="padding:22px;max-width:420px;text-align:center"><p style="font-size:16px;margin-top:0">🔒 <b></b> cần mật khẩu.</p>' +
      '<input type="password" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="Mật khẩu" style="width:100%;font-size:18px;padding:10px;text-align:center">' +
      '<p class="muted" data-err style="min-height:20px;margin:8px 0;color:#ff7b7b"></p><div class="actions" style="justify-content:center"><button class="btn" data-no>Thôi</button><button class="btn primary" data-yes>Mở</button></div></div>';
    o.querySelector("b").textContent = m.title;
    const inp = o.querySelector("input"), err = o.querySelector("[data-err]");
    const go = async () => {
      err.textContent = "Đang kiểm tra…";
      try { const pw = inp.value.trim().toLowerCase(), c = await decrypt(id, pw); localStorage.setItem(KEY(id), JSON.stringify(c)); localStorage.setItem("kbs-case", JSON.stringify(id));
        // các vụ khóa khác dùng chung mật khẩu thì mở luôn, khỏi hỏi lại khi đổi vụ
        for (const x of Object.keys(L)) if (x !== id) { try { localStorage.setItem(KEY(x), JSON.stringify(await decrypt(x, pw))); } catch (e2) {} }
        o.remove(); after ? after() : location.reload(); }
      catch (e) { err.textContent = "Sai mật khẩu."; inp.select(); }
    };
    o.querySelector("[data-yes]").onclick = go;
    inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
    o.querySelector("[data-no]").onclick = () => {
      if (!(window.KBS_CASE_LIST || []).some((x) => !L[x])) return; // không có vụ nào mở sẵn: giữ ô mật khẩu
      o.remove(); try { localStorage.setItem("kbs-case", JSON.stringify((window.KBS_CASE_LIST || []).find((x) => !L[x]))); } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete("vu"); u.searchParams.delete("room"); location.replace(u.toString());
    };
    document.body.appendChild(o); setTimeout(() => inp.focus(), 50);
  };
  if (want && L[want] && !window.KBS_CASES[want]) {
    window.KBS_UNLOCK_PENDING = want;
    const show = () => window.KBS_ASK_UNLOCK(want, () => { const u = new URL(location.href); u.searchParams.set("vu", want); location.replace(u.toString()); });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show); else show();
  }
})();
