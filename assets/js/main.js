/* ============================================================
   Collage of Colors — site logic
   Loads data/site.json + data/paintings.json (edited via /admin/)
   and renders grids, filters, lightbox.
   ============================================================ */
(function () {
  "use strict";

  // no-cache: content published from /admin/ appears without waiting on the browser cache
  const loadJSON = (file) =>
    fetch(new URL("data/" + file, document.baseURI).href, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(file + " " + r.status);
      return r.json();
    });

  /* ---------- Theme ---------- */
  const THEME_KEY = "coc-theme";
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    const btn = document.querySelector(".theme-btn");
    if (btn) btn.textContent = t === "dark" ? "☀" : "☾";
  }
  applyTheme(document.body.dataset.page === "home" ? "light" : (localStorage.getItem(THEME_KEY) || "light"));

  /* ---------- Shared chrome (nav + footer) ---------- */
  function buildChrome(artist) {
    const page = document.body.dataset.page || "";
    const links = page === "home"
      ? [
          ["#work", "Work", "work"],
          ["#about", "About", "about"],
          ["#contact", "Contact", "contact"],
          ["commission.html", "Commission", "commission"],
        ]
      : [
          ["index.html", "Home", "home"],
          ["portfolio.html", "Portfolio", "portfolio"],
          ["about.html", "About", "about"],
          ["contact.html", "Contact", "contact"],
          ["commission.html", "Commission", "commission"],
        ];
    const navLinks = links
      .map(([h, label, key]) => `<a href="${h}" class="${page === key ? "active" : ""}">${label}</a>`)
      .join("");

    const nav = document.querySelector(".nav .wrap");
    if (nav) {
      nav.innerHTML = `
        <a class="brand" href="index.html">Collage <span>of</span> Colors</a>
        <nav class="nav-links" id="navLinks">
          ${navLinks}
          ${page === "home" ? "" : '<button class="theme-btn" aria-label="Toggle theme">☾</button>'}
        </nav>
        <button class="menu-btn" aria-label="Menu">☰</button>`;
      applyTheme(page === "home" ? "light" : (localStorage.getItem(THEME_KEY) || "light"));
      const themeButton = nav.querySelector(".theme-btn");
      if (themeButton) {
        themeButton.addEventListener("click", () => {
          const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
          localStorage.setItem(THEME_KEY, next);
          applyTheme(next);
        });
      }
      nav.querySelector(".menu-btn").addEventListener("click", () => {
        nav.querySelector("#navLinks").classList.toggle("show");
      });
      nav.querySelectorAll(".nav-links a").forEach((link) => {
        link.addEventListener("click", () => nav.querySelector("#navLinks").classList.remove("show"));
      });
    }

    const foot = document.querySelector(".footer .wrap");
    if (foot) {
      const s = artist.social || {};
      const socials = Object.entries(s)
        .filter(([, v]) => v)
        .map(([k, v]) => `<a href="${v}" target="_blank" rel="noopener">${k[0].toUpperCase() + k.slice(1)}</a>`)
        .join("");
      foot.innerHTML = `
        <a class="brand" href="index.html">Collage <span>of</span> Colors</a>
        <div class="socials">${socials}</div>
        <div class="copy">© ${new Date().getFullYear()} ${artist.name}. All works original.</div>`;
    }

    if (artist.whatsapp && !document.querySelector(".whatsapp-float")) {
      const number = String(artist.whatsapp).replace(/\D/g, "");
      const message = encodeURIComponent("Hi! I’m interested in a painting from Collage of Colors.");
      const chat = document.createElement("a");
      chat.className = "whatsapp-float";
      chat.href = `https://wa.me/${number}?text=${message}`;
      chat.target = "_blank";
      chat.rel = "noopener";
      chat.setAttribute("aria-label", "Chat with Collage of Colors on WhatsApp");
      chat.innerHTML = `
        <span class="whatsapp-label">Interested in a painting? <b>Chat with us</b></span>
        <span class="whatsapp-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32"><path d="M27.3 4.7A15.8 15.8 0 0 0 2.5 23.8L.3 31.7l8.1-2.1A15.7 15.7 0 0 0 16 31.5h.1A15.8 15.8 0 0 0 27.3 4.7ZM16 28.8a13 13 0 0 1-6.6-1.8l-.5-.3-4.8 1.3 1.3-4.7-.3-.5A13.1 13.1 0 1 1 16 28.8Zm7.2-9.8c-.4-.2-2.3-1.1-2.7-1.3-.4-.1-.6-.2-.9.2-.3.4-1 1.3-1.3 1.5-.2.3-.5.3-.9.1-2.3-1.1-3.8-2-5.3-4.6-.4-.7.4-.7 1.1-2.2.1-.3.1-.5 0-.7l-1.2-3c-.3-.8-.7-.7-.9-.7h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.4s1.5 4 1.7 4.3c.2.3 2.9 4.5 7.1 6.3 2.6 1.1 3.6 1.2 4.9 1 1.5-.2 2.3-1.8 2.6-2.5.3-.7.3-1.4.2-1.5-.1-.3-.4-.4-.8-.6Z"/></svg>
        </span>`;
      document.body.appendChild(chat);
    }
  }

  /* ---------- Card rendering + reveal ---------- */
  function cardHTML(p, idx) {
    const sold = !p.available ? `<span class="sold">Sold</span>` : "";
    return `
      <figure class="card" data-idx="${idx}" tabindex="0" role="button" aria-label="Open ${escapeAttr(p.title)}">
        <div class="frame">
          <img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.title)} — ${escapeAttr(p.medium)}" loading="lazy" />
          ${sold}
        </div>
        <figcaption>
          <div>
            <div class="t">${escapeHTML(p.title)}</div>
            <div class="m">${[p.medium, p.dimensions].filter(Boolean).map(escapeHTML).join(" · ")}</div>
          </div>
          ${p.year ? `<div class="yr">${p.year}</div>` : ""}
        </figcaption>
      </figure>`;
  }

  function revealCards(container) {
    const cards = container.querySelectorAll(".card");
    if (!("IntersectionObserver" in window)) {
      cards.forEach((c) => c.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e, i) => {
          if (e.isIntersecting) {
            setTimeout(() => e.target.classList.add("in"), (i % 6) * 60);
            obs.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    cards.forEach((c) => io.observe(c));
  }

  /* ---------- Lightbox ---------- */
  function createLightbox(list, inquireHref) {
    let lb = document.querySelector(".lb");
    if (!lb) {
      lb = document.createElement("div");
      lb.className = "lb";
      lb.innerHTML = `
        <button class="lb-close" aria-label="Close">×</button>
        <button class="lb-nav prev" aria-label="Previous">‹</button>
        <button class="lb-nav next" aria-label="Next">›</button>
        <div class="lb-stage"><img alt="" /></div>
        <div class="lb-info"></div>`;
      document.body.appendChild(lb);
    }
    const img = lb.querySelector(".lb-stage img");
    const info = lb.querySelector(".lb-info");
    let cur = 0;

    function render(i) {
      cur = (i + list.length) % list.length;
      const p = list[cur];
      img.src = p.image;
      img.alt = `${p.title} — ${p.medium}`;
      const status = p.available
        ? `<div class="status ok">Available</div><a class="btn arrow inquire" href="${inquireHref}">Inquire</a>`
        : `<div class="status sold">Sold · Prints may be available</div>`;
      info.innerHTML = `
        <span class="tag">${escapeHTML(p.series || "Work")}</span>
        <h3>${escapeHTML(p.title)}</h3>
        <div class="meta">${[p.medium, p.dimensions, p.year].filter(Boolean).map(escapeHTML).join(" · ")}</div>
        ${p.story ? `<p class="story">${escapeHTML(p.story)}</p>` : ""}
        ${status}`;
    }
    function open(i) { render(i); lb.classList.add("open"); document.body.style.overflow = "hidden"; }
    function close() { lb.classList.remove("open"); document.body.style.overflow = ""; }

    lb.querySelector(".lb-close").onclick = close;
    lb.querySelector(".prev").onclick = () => render(cur - 1);
    lb.querySelector(".next").onclick = () => render(cur + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") render(cur - 1);
      if (e.key === "ArrowRight") render(cur + 1);
    });
    // swipe
    let sx = 0;
    lb.querySelector(".lb-stage").addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    lb.querySelector(".lb-stage").addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) render(dx < 0 ? cur + 1 : cur - 1);
    });
    return open;
  }

  function wireCards(container, list, openLightbox) {
    container.querySelectorAll(".card").forEach((card) => {
      const open = () => openLightbox(parseInt(card.dataset.idx, 10));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });
  }

  /* ---------- Page builders ---------- */
  function buildHome(data) {
    const grid = document.querySelector("#featuredGrid");
    if (!grid) return;
    const list = data.paintings;
    const inquire = "contact.html";
    const openLb = createLightbox(list, inquire);
    const bestGrid = document.querySelector("#bestWorkGrid");
    const filterBar = document.querySelector("#homeFilters");
    const series = ["All", ...Array.from(new Set(list.map((p) => p.series).filter(Boolean)))];

    if (bestGrid) {
      const featured = list.filter((p) => p.featured).slice(0, 6);
      bestGrid.innerHTML = featured.map((p) => {
        const index = list.indexOf(p);
        return `<button class="best-thumb" data-idx="${index}" aria-label="View ${escapeAttr(p.title)}">
          <img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.title)}" loading="lazy" />
        </button>`;
      }).join("");
      bestGrid.querySelectorAll(".best-thumb").forEach((thumb) => {
        thumb.addEventListener("click", () => openLb(parseInt(thumb.dataset.idx, 10)));
      });
    }

    function render(filter) {
      const visible = filter === "All" || !filter ? list : list.filter((p) => p.series === filter);
      grid.innerHTML = visible.map((p) => cardHTML(p, list.indexOf(p))).join("");
      wireCards(grid, list, openLb);
      revealCards(grid);
    }

    if (filterBar) {
      filterBar.innerHTML = series
        .map((s, i) => `<button class="chip ${i === 0 ? "active" : ""}" data-series="${escapeAttr(s)}">${escapeHTML(s)}</button>`)
        .join("");
      filterBar.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip");
        if (!chip) return;
        filterBar.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        render(chip.dataset.series);
      });
    }
    render("All");

    // hero fill
    const heroImg = document.querySelector("#heroImg");
    if (heroImg) {
      const h = data.paintings.find((p) => p.series === "Pichwai Art") || list[0];
      if (h) { heroImg.src = h.image; heroImg.alt = h.title; }
    }
    setText("#artistTagline", data.artist.tagline);
    setText("#aboutStatement", data.artist.statement);
    setText("#aboutBio", data.artist.homeBio || data.artist.bio);
    const email = document.querySelector("#contactEmailLink");
    if (email) {
      email.textContent = data.artist.email;
      email.href = `mailto:${data.artist.email}`;
    }
  }

  function buildGallery(data) {
    const grid = document.querySelector("#galleryGrid");
    if (!grid) return;
    const all = data.paintings;
    const openLb = createLightbox(all, "contact.html");

    // filters
    const series = ["All", ...Array.from(new Set(all.map((p) => p.series).filter(Boolean)))];
    const filterBar = document.querySelector("#filters");
    if (filterBar) {
      filterBar.innerHTML = series
        .map((s, i) => `<button class="chip ${i === 0 ? "active" : ""}" data-series="${escapeAttr(s)}">${escapeHTML(s)}</button>`)
        .join("");
      filterBar.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip");
        if (!chip) return;
        filterBar.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        render(chip.dataset.series);
      });
    }

    function render(filter) {
      const list = filter === "All" || !filter ? all : all.filter((p) => p.series === filter);
      // keep original indices so lightbox navigation spans the full collection
      grid.innerHTML = list.map((p) => cardHTML(p, all.indexOf(p))).join("");
      wireCards(grid, all, openLb);
      revealCards(grid);
    }
    render("All");
    setText("#galleryCount", all.length + " works");
  }

  function buildAbout(data) {
    const el = document.querySelector("#aboutRoot");
    if (!el) return;
    const a = data.artist;
    setText("#aboutName", a.name);
    setText("#aboutStatement", a.statement);
    setHTML("#aboutBio", escapeHTML(a.bio).replace(/\n/g, "<br>"));
  }

  function buildContact(data) {
    const form = document.querySelector("#contactForm");
    const a = data.artist;
    setText("#contactEmail", a.email);
    setText("#contactLocation", a.location);
    if (form) {
      if (form.dataset.serverForm === "true") return;
      if (a.formspreeId) {
        form.action = "https://formspree.io/f/" + a.formspreeId;
        form.method = "POST";
      } else {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const subject = encodeURIComponent("Inquiry via website");
          const body = encodeURIComponent(
            `Name: ${form.name.value}\nEmail: ${form.email.value}\n\n${form.message.value}`
          );
          window.location.href = `mailto:${a.email}?subject=${subject}&body=${body}`;
        });
        const note = document.querySelector("#formNote");
        if (note) note.textContent = "Submitting opens your email app. Add a Formspree ID in data/site.json for direct form delivery.";
      }
    }
  }

  function showFormStatus() {
    const target = document.querySelector(".form-status");
    if (!target) return;
    const status = new URLSearchParams(window.location.search).get("status");
    if (status === "sent") {
      target.textContent = "Thank you — your message has been sent.";
      target.classList.add("success");
    } else if (status === "error") {
      target.textContent = "The message could not be sent. Please email us directly.";
      target.classList.add("error");
    }

    function setupPagesFormFallback(artist) {
      if (!window.location.hostname.endsWith("github.io")) return;
      document.querySelectorAll('form[action="send-mail.php"]').forEach((form) => {
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          const values = new FormData(form);
          const type = values.get("form_type") === "commission" ? "Commission request" : "Website enquiry";
          const lines = [];
          for (const [key, value] of values.entries()) {
            if (!value || key === "website" || key === "form_type") continue;
            const label = key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
            lines.push(`${label}: ${value}`);
          }
          window.location.href = `mailto:${artist.email}?subject=${encodeURIComponent(type)}&body=${encodeURIComponent(lines.join("\n\n"))}`;
        });
      });
    }
  }

  /* ---------- Helpers ---------- */
  function setText(sel, v) { const e = document.querySelector(sel); if (e && v != null) e.textContent = v; }
  function setHTML(sel, v) { const e = document.querySelector(sel); if (e && v != null) e.innerHTML = v; }
  function escapeHTML(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function escapeAttr(s) { return escapeHTML(s); }

  /* ---------- Boot ---------- */
  Promise.all([loadJSON("site.json"), loadJSON("paintings.json")])
    .then(([artist, paintings]) => {
      const data = {
        artist,
        paintings: Array.isArray(paintings) ? paintings.filter((p) => p && p.image && !p.draft) : [],
      };
      buildChrome(data.artist);
      buildHome(data);
      buildGallery(data);
      buildAbout(data);
      buildContact(data);
      showFormStatus();
      setupPagesFormFallback(data.artist);
    })
    .catch((err) => {
      console.error("Could not load site data:", err);
      window.__galleryLoadError = err && (err.stack || err.message || String(err));
      const main = document.querySelector("main");
      const hasRenderedGallery = document.querySelector(".card");
      if (main && !hasRenderedGallery) main.insertAdjacentHTML("afterbegin",
        `<div class="wrap" style="padding:40px 0;color:var(--muted)">Could not load gallery data. If viewing locally, run a local server (see README).</div>`);
    });
})();
