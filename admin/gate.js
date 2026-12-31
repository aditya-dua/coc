/*
 * Sign-in gate for the admin tools (wall mockups).
 *
 * The page stays hidden until the visitor proves they can edit this repository,
 * using the same GitHub token as the CMS. If you're signed in to /admin/ on this
 * site, that sign-in is reused; otherwise a token can be pasted here.
 *
 * GitHub Pages can't do server-side access control, so this keeps casual
 * visitors out but isn't a hard lock: the files are still in the public repo.
 *
 * Usage: load this file in <head>, then wrap the page script in adminGate(fn).
 */
(function () {
  "use strict";

  const REPO = "mehtanimisha/coc";
  const CMS_KEY = "sveltia-cms.user";   // where Sveltia CMS keeps its sign-in
  const OWN_KEY = "coc-admin-token";    // token pasted here with "remember" ticked

  const root = document.documentElement;
  root.classList.add("gate-locked");
  const style = document.createElement("style");
  style.textContent = `
    html.gate-locked body > :not(#gate) { display: none !important; }
    #gate { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 20px;
      background: #faf8f4; font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1a1a1a; }
    #gate .card { width: min(420px, 100%); padding: 28px; border: 1px solid #e3e0d8; border-radius: 12px; background: #fff; }
    #gate h1 { margin: 0 0 6px; font: 600 26px Georgia, serif; }
    #gate p { margin: 0 0 14px; color: #6b6b6b; font-size: 14px; }
    #gate a { color: #b51f2e; }
    #gate .btn { display: block; width: 100%; padding: 10px; border: 0; border-radius: 8px; font: 600 15px system-ui, sans-serif;
      text-align: center; text-decoration: none; background: #1a1a1a; color: #fff; cursor: pointer; }
    #gate .or { margin: 18px 0 10px; font-size: 12px; text-transform: uppercase; letter-spacing: .08em; text-align: center; }
    #gate input[type=password] { width: 100%; box-sizing: border-box; padding: 9px 10px; border: 1px solid #e3e0d8; border-radius: 8px; font: inherit; }
    #gate label { display: flex; gap: 6px; align-items: center; margin: 10px 0 14px; font-size: 13px; color: #6b6b6b; }
    #gate .err { min-height: 1.4em; margin: 10px 0 0; color: #b51f2e; }
    #gate[data-busy] .card { opacity: .6; pointer-events: none; }
  `;
  document.head.appendChild(style);

  function cmsToken() {
    try { return (JSON.parse(localStorage.getItem(CMS_KEY)) || {}).token || ""; } catch { return ""; }
  }

  // Resolves to the GitHub login if the token can push to REPO, else throws a readable error.
  async function verify(token) {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${REPO}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
        cache: "no-store",
      });
    } catch {
      throw new Error("Couldn't reach GitHub. Check your connection and try again.");
    }
    if (res.status === 401) throw new Error("That token isn't valid or has expired.");
    if (!res.ok) throw new Error("That token can't see this repository.");
    const repo = await res.json();
    if (!repo.permissions || !repo.permissions.push) throw new Error("That GitHub account can't edit this site.");
    const user = await fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    return user.login || "";
  }

  window.adminGate = function (start) {
    let started = false;
    const unlock = (login, own) => {
      if (started) return;
      started = true;
      document.getElementById("gate")?.remove();
      root.classList.remove("gate-locked");
      start();
      const header = document.querySelector("header");
      if (header) {
        const who = document.createElement("p");
        who.style.marginLeft = "auto";
        who.textContent = login ? `Signed in as ${login} · ` : "";
        const out = document.createElement("a");
        out.href = "#";
        out.textContent = own ? "Sign out" : "Signed in via the CMS";
        if (own) out.addEventListener("click", (e) => { e.preventDefault(); localStorage.removeItem(OWN_KEY); sessionStorage.removeItem(OWN_KEY); location.reload(); });
        else out.removeAttribute("href");
        who.appendChild(out);
        header.appendChild(who);
      }
    };

    const showGate = (message) => {
      if (document.getElementById("gate")) return;
      const gate = document.createElement("div");
      gate.id = "gate";
      gate.innerHTML = `
        <form class="card">
          <h1>Admin sign-in</h1>
          <p>This tool is for editors of the Collage of Colors website.</p>
          <a class="btn" href="./">Sign in to the CMS</a>
          <p style="margin-top:8px;font-size:13px">Then come back to this page. Your CMS sign-in is reused here.</p>
          <div class="or">or use a GitHub token</div>
          <input type="password" name="token" placeholder="github_pat_…" autocomplete="off" aria-label="GitHub token" />
          <label><input type="checkbox" name="remember" /> Remember on this device</label>
          <button class="btn" type="submit">Unlock</button>
          <p class="err" role="alert"></p>
        </form>`;
      document.body.appendChild(gate);
      const form = gate.querySelector("form");
      const err = gate.querySelector(".err");
      err.textContent = message || "";
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const token = form.token.value.trim();
        if (!token) { err.textContent = "Paste a GitHub token first."; return; }
        gate.dataset.busy = "";
        err.textContent = "";
        try {
          const login = await verify(token);
          (form.remember.checked ? localStorage : sessionStorage).setItem(OWN_KEY, token);
          unlock(login, true);
        } catch (ex) {
          err.textContent = ex.message;
          delete gate.dataset.busy;
        }
      });
    };

    const begin = async () => {
      const own = localStorage.getItem(OWN_KEY) || sessionStorage.getItem(OWN_KEY);
      const token = cmsToken() || own;
      if (!token) return showGate();
      try {
        unlock(await verify(token), !cmsToken());
      } catch (ex) {
        if (own && !cmsToken()) { localStorage.removeItem(OWN_KEY); sessionStorage.removeItem(OWN_KEY); }
        showGate(ex.message);
      }
    };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", begin);
    else begin();
  };
})();
