/* Page « Les 1025 Pokémon » : badge « Star du film » + collection « Je l'ai ».
   - Badge : données de data-films-stars.js (window.FILMS_STARS, clé = n° Pokédex).
   - Collection : cases « Je l'ai » enregistrées dans localStorage (mimiqui-collection-v1),
     sans compte ni serveur. Compteur fixe « J'ai X / 1025 » + « Remettre à zéro ». */
(function (w, d) {
  "use strict";
  var CLE = "mimiqui-collection-v1";
  var TOTAL = 1025;
  var g = d.querySelector(".g");

  /* ---------- Stockage ---------- */
  var possede = Object.create(null);
  var nb = 0;
  function lire() {
    var tab = [];
    try { tab = JSON.parse(w.localStorage.getItem(CLE) || "[]"); } catch (e) { tab = []; }
    if (!Array.isArray(tab)) tab = [];
    possede = Object.create(null); nb = 0;
    tab.forEach(function (n) {
      n = +n;
      if (n >= 1 && n <= TOTAL && !possede[n]) { possede[n] = true; nb++; }
    });
  }
  function ecrire() {
    var tab = Object.keys(possede).map(Number).sort(function (a, b) { return a - b; });
    try { w.localStorage.setItem(CLE, JSON.stringify(tab)); } catch (e) { /* stockage indisponible */ }
  }

  /* ---------- Styles ---------- */
  var st = d.createElement("style");
  st.textContent =
    ".mq-jai{display:flex;align-items:center;gap:6px;width:calc(100% - 36px);margin:0 0 6px;text-align:left;font-size:.78rem;font-weight:700;color:#0b3d91;cursor:pointer;line-height:1.2;min-height:28px}" +
    ".mq-jai i{font-style:normal}" +
    ".mq-jai input{width:18px;height:18px;margin:0;flex:none;accent-color:#0b3d91;cursor:pointer}" +
    ".c.mq-a{border-color:#0b3d91;background:#eef3fb;box-shadow:inset 0 0 0 1px #0b3d91}" +
    ".mq-film{display:block;margin-top:6px;padding:7px 8px;border-radius:8px;background:#0b3d91;color:#fff;font-size:.78rem;line-height:1.35;text-align:left}" +
    ".c .mq-film strong,.c .mq-film em,.c .mq-film i{color:#fff}" +
    ".mq-film strong{display:block;font-size:.8rem;font-weight:800;letter-spacing:.01em;margin-bottom:2px}" +
    ".mq-film em{display:block;font-style:normal;font-weight:600;margin-top:2px}" +
    ".mq-film i{display:block;font-style:normal;font-weight:400;opacity:.92}" +
    "#mq-coll{position:sticky;top:var(--mq-top,0px);z-index:30;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:0 0 12px;padding:10px 14px;border-radius:12px;background:#0b3d91;color:#fff;box-shadow:0 4px 14px rgba(11,61,145,.28)}" +
    "#mq-coll .mq-n{font-size:1.15rem;font-weight:800;white-space:nowrap}" +
    "#mq-coll .mq-n b{font-size:1.45rem}" +
    "#mq-coll .mq-bar{flex:1 1 120px;min-width:90px;height:8px;border-radius:99px;background:rgba(255,255,255,.28);overflow:hidden}" +
    "#mq-coll .mq-bar i{display:block;height:100%;width:0;background:#fff;border-radius:99px;transition:width .2s}" +
    "#mq-coll button{border:1px solid #fff;background:transparent;color:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer;white-space:nowrap}" +
    "#mq-coll button:hover,#mq-coll button:focus-visible{background:#fff;color:#0b3d91}" +
    "@media (max-width:520px){#mq-coll{padding:8px 10px;gap:6px 10px}#mq-coll .mq-n{font-size:1rem}#mq-coll .mq-n b{font-size:1.25rem}#mq-coll button{padding:5px 10px;font-size:.74rem}}";
  d.head.appendChild(st);

  /* ---------- Compteur ---------- */
  var barre = d.createElement("div");
  barre.id = "mq-coll";
  barre.setAttribute("role", "region");
  barre.setAttribute("aria-label", "Ma collection");
  barre.innerHTML =
    '<div class="mq-n" aria-live="polite">J\u2019ai <b id="mq-coll-n">0</b> / ' + TOTAL + '</div>' +
    '<div class="mq-bar" aria-hidden="true"><i id="mq-coll-b"></i></div>' +
    '<button type="button" id="mq-coll-raz">Remettre à zéro</button>';
  var outils = d.getElementById("outils");
  if (outils && outils.parentNode) outils.parentNode.insertBefore(barre, outils);
  else if (g && g.parentNode) g.parentNode.insertBefore(barre, g);
  else barre = null;
  var elN = d.getElementById("mq-coll-n"), elB = d.getElementById("mq-coll-b");
  function majCompteur() {
    if (elN) elN.textContent = String(nb);
    if (elB) elB.style.width = (nb * 100 / TOTAL).toFixed(2) + "%";
  }
  function placerSticky() {
    var h = d.querySelector("header.wrap, header.site, header");
    var top = 0;
    if (h && w.getComputedStyle(h).position === "sticky") top = Math.round(h.getBoundingClientRect().height);
    barre.style.setProperty("--mq-top", top + "px");
  }
  if (barre) {
    placerSticky();
    w.addEventListener("resize", placerSticky);
    w.addEventListener("load", placerSticky);
  }

  /* ---------- Cartes ---------- */
  var cartes = {};
  function cocher(c, n, val) {
    var cb = c.querySelector(".mq-jai input");
    if (cb) cb.checked = !!val;
    c.classList.toggle("mq-a", !!val);
  }
  function numDe(c) {
    return +c.dataset.n || +((c.getAttribute("href") || "").split("n=")[1]);
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (x) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[x]; });
  }
  lire();
  var FILMS = w.FILMS_STARS || {};
  function contenuBadge(f) {
    return "<strong>\uD83C\uDFAC Star du film</strong>" + f.map(function (x) {
      return "<em>" + esc(x[0]) + " (" + x[1] + ")</em>" + (x[2] ? "<i>Carte promo : " + esc(x[2]) + "</i>" : "");
    }).join("");
  }
  var nbBadges = 0;
  var els = g ? g.querySelectorAll("a.c") : [];
  Array.prototype.forEach.call(els, function (c) {
    var n = numDe(c);
    if (!n) return;
    cartes[n] = c;
    /* case « Je l'ai » (div, pas span : le code existant lit le 1er span = le nom) */
    var j = d.createElement("div");
    j.className = "mq-jai mq-ex";
    j.innerHTML = '<input type="checkbox" aria-label="Je l\u2019ai : Pokémon n° ' + n + '"><i>Je l\u2019ai</i>';
    c.insertBefore(j, c.firstChild);
    /* badge « Star du film » */
    var f = FILMS[n];
    if (f && f.length) {
      var b = d.createElement("small");
      b.className = "mq-film mq-ex";
      b.innerHTML = contenuBadge(f);
      c.appendChild(b);
      nbBadges++;
    }
    if (possede[n]) cocher(c, n, true);
  });

  /* Les lignes TCG sont ajoutées plus tard : on garde le badge tout en bas. */
  if (g && w.MutationObserver) {
    new MutationObserver(function (recs) {
      var vus = [];
      recs.forEach(function (r) {
        var t = r.target;
        if (t && t.classList && t.classList.contains("c") && vus.indexOf(t) < 0) vus.push(t);
      });
      vus.forEach(function (c) {
        var b = c.querySelector(".mq-film");
        if (b && c.lastElementChild !== b) c.appendChild(b);
      });
    }).observe(g, { childList: true, subtree: true });
  }

  /* ---------- Clic sur « Je l'ai » (la carte entière est un lien) ---------- */
  if (g) g.addEventListener("click", function (e) {
    var j = e.target.closest ? e.target.closest(".mq-jai") : null;
    if (!j || !g.contains(j)) return;
    var c = j.closest("a.c");
    var cb = j.querySelector("input");
    var n = numDe(c);
    /* sur la case, le navigateur a déjà basculé « checked » ; ailleurs (texte), on bascule nous-mêmes */
    var val = e.target === cb ? cb.checked : !cb.checked;
    e.preventDefault();
    e.stopPropagation();
    if (val) { if (!possede[n]) { possede[n] = true; nb++; } }
    else if (possede[n]) { delete possede[n]; nb--; }
    ecrire();
    majCompteur();
    c.classList.toggle("mq-a", val);
    /* preventDefault annule le basculement natif : on remet l'état voulu après coup */
    setTimeout(function () { cb.checked = val; }, 0);
  });

  /* ---------- Remise à zéro ---------- */
  var raz = d.getElementById("mq-coll-raz");
  if (raz) raz.addEventListener("click", function () {
    if (!nb) return;
    if (!w.confirm("Remettre la collection à zéro ? Les " + nb + " Pokémon cochés « Je l\u2019ai » seront décochés.")) return;
    possede = Object.create(null); nb = 0;
    ecrire();
    Object.keys(cartes).forEach(function (n) { cocher(cartes[n], +n, false); });
    majCompteur();
  });

  /* Synchronisation entre onglets */
  w.addEventListener("storage", function (e) {
    if (e.key !== CLE) return;
    lire();
    Object.keys(cartes).forEach(function (n) { cocher(cartes[n], +n, !!possede[n]); });
    majCompteur();
  });

  majCompteur();
  w.mimiquiFilmsCollection = { badges: nbBadges };
  /* API utilisée par la fiche détaillée d’un Pokémon (fiche-pokemon-extras.js). */
  w.mimiquiCollection = {
    possede: function (n) { return !!possede[n]; },
    definir: function (n, val) {
      n = +n;
      if (!(n >= 1 && n <= TOTAL)) return;
      if (val) { if (!possede[n]) { possede[n] = true; nb++; } }
      else if (possede[n]) { delete possede[n]; nb--; }
      ecrire();
      majCompteur();
      if (cartes[n]) cocher(cartes[n], n, !!val);
    },
    badgeHtml: function (n) {
      var f = FILMS[n];
      return f && f.length ? '<div class="mq-film">' + contenuBadge(f) + "</div>" : "";
    }
  };
})(window, document);
