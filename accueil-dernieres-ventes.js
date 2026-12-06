/* Accueil : « Dernières ventes ». Ventes eBay réelles de l'archive du site (même API que archive-ventes.js : /api/ventes).
   Chargé seulement quand le bloc approche de l'écran. Jamais de prix : liste blanche de champs, requêtes sans cookie
   (donc toujours la réponse « non abonné »), cadenas « Prix réservé aux abonnés ». Aucune vente ni photo inventée. */
(function () {
  "use strict";
  var VERSION = "20261206q";
  var SLUGS = ["dracaufeu", "pikachu", "evoli", "mewtwo", "mew", "florizarre", "tortank", "carapuce", "bulbizarre", "salameche",
    "alakazam", "ectoplasma", "sulfura", "electhor", "artikodin", "aquali", "voltali", "pyroli", "ronflex", "leviator"];
  var PAR_POKEMON = 6;
  var NB = 12;
  var CACHE_CLE = "mq-dv:v1";
  var CACHE_MS = 15 * 60 * 1000;
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var LANGUES = { fr: "Français", ja: "Japonais", en: "Anglais", de: "Allemand", it: "Italien", es: "Espagnol", pt: "Portugais", ko: "Coréen", zh: "Chinois" };
  /* Seuls ces champs sont lus : un champ de prix éventuel n'est jamais copié. */
  var CHAMPS = ["carte", "numero", "set", "pokemon", "langue", "date", "etat", "photo"];

  var root = document.getElementById("accueil-dernieres-ventes");
  if (!root) return;
  var grille = document.getElementById("accueil-dv-liste");
  var compte = document.getElementById("accueil-dv-compte");
  var champ = document.getElementById("accueil-dv-q");
  var form = document.getElementById("accueil-dv-form");
  var voirTout = document.getElementById("accueil-dv-tout");
  if (!grille) return;

  var etat = { charge: false, enCours: false, pool: [], maj: "", q: "", api: null, apiSeq: 0 };

  function norm(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function dateOk(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ""); }
  function jour(d) {
    if (!dateOk(d)) return "";
    var p = d.split("-");
    return parseInt(p[2], 10) + " " + (MOIS[parseInt(p[1], 10) - 1] || p[1]) + " " + p[0];
  }
  function apiBase() {
    try {
      if (window.MIMIQUI_ABO && typeof window.MIMIQUI_ABO.apiBase === "function") return window.MIMIQUI_ABO.apiBase();
    } catch (e) {}
    var h = location.hostname;
    if (h === "localhost" || h === "127.0.0.1") return "http://127.0.0.1:8787/api";
    return "/api";
  }
  function etatLabel(e) {
    var s = String(e || "").trim();
    if (!s || s === "—" || s === "-" || s === "–") return "";
    var g = s.match(/^gradee\s+([A-Za-z]+)\s+([0-9]+(?:[.,][0-9]+)?)$/i);
    if (g) return g[1].toUpperCase() + " " + g[2].replace(".", ",");
    var mots = { nm: "Near Mint", ex: "Excellent", bon: "Bon", neuve: "Neuve", occasion: "Occasion", gradee: "Gradée" };
    return mots[s.toLowerCase()] || s;
  }
  function vignette(url) {
    var u = String(url || "");
    if (!/^https:\/\//i.test(u)) return u;
    return u.replace(/^(https:\/\/assets\.tcgdex\.net\/.+)\/high\.webp(\?.*)?$/i, "$1/low.webp$2");
  }
  function propre(v) {
    var o = {};
    CHAMPS.forEach(function (k) {
      var val = v && v[k];
      if (typeof val === "string" || typeof val === "number") o[k] = String(val);
    });
    return o;
  }
  function valide(v) { return !!(v && v.carte && dateOk(v.date)); }

  /* Fusionne les lignes identiques d'un même jour (le registre public n'a pas d'identifiant d'annonce). */
  function regroupe(liste) {
    var map = {}, out = [];
    liste.forEach(function (v) {
      var k = [v.pokemon, v.carte, v.numero, v.set, v.langue, v.etat, v.date].join("|");
      if (map[k]) { map[k].n += 1; return; }
      v.n = 1;
      map[k] = v;
      out.push(v);
    });
    return out;
  }
  function trie(liste) {
    return liste.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if ((a.rang || 0) !== (b.rang || 0)) return (a.rang || 0) - (b.rang || 0);
      return String(a.pokemon || "").localeCompare(String(b.pokemon || ""), "fr");
    });
  }

  function chargerCss() {
    if (document.querySelector('link[href^="accueil-dernieres-ventes.css"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "accueil-dernieres-ventes.css?v=" + VERSION;
    document.head.appendChild(l);
  }

  function fetchPayload(url) {
    return fetch(url, { credentials: "omit", headers: { Accept: "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error("api-" + r.status);
      return r.json();
    });
  }
  function depuisPayload(p) {
    /* Même contrôle que l'archive : seule une réponse abonné (abonne === true) porte des prix, et elle ne se produit jamais
       ici (requête sans cookie). Dans tous les cas on ne lit aucun champ de prix. */
    var liste = (p && p.ventes) || [];
    return liste.map(propre).filter(valide);
  }

  function cacheLire() {
    try {
      var raw = sessionStorage.getItem(CACHE_CLE);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || Date.now() - d.t > CACHE_MS || !Array.isArray(d.pool)) return null;
      return d;
    } catch (e) { return null; }
  }
  function cacheEcrire(pool, maj) {
    try { sessionStorage.setItem(CACHE_CLE, JSON.stringify({ t: Date.now(), pool: pool, maj: maj })); } catch (e) {}
  }

  function charger() {
    if (etat.charge || etat.enCours) return;
    etat.enCours = true;
    chargerCss();
    var c = cacheLire();
    if (c) {
      etat.pool = c.pool; etat.maj = c.maj || ""; etat.charge = true; etat.enCours = false;
      rendre();
      return;
    }
    var base = apiBase();
    var tous = [];
    var maj = "";
    var echecs = 0;
    var jobs = SLUGS.map(function (slug) {
      return fetchPayload(base + "/ventes?slug=" + encodeURIComponent(slug) + "&limit=" + PAR_POKEMON)
        .then(function (p) {
          depuisPayload(p).slice(0, PAR_POKEMON).forEach(function (v, i) { v.rang = i; tous.push(v); });
          if (p && p.maj && p.maj > maj) maj = p.maj;
        })
        .catch(function () { echecs += 1; });
    });
    Promise.all(jobs).then(function () {
      etat.enCours = false;
      if (!tous.length) {
        etat.erreur = true;
        rendre();
        return;
      }
      etat.pool = trie(regroupe(trie(tous)));
      etat.maj = maj;
      etat.charge = true;
      cacheEcrire(etat.pool, maj);
      rendre();
    });
  }

  function correspond(v, q) {
    var f = norm(q);
    if (!f) return true;
    return norm(v.carte).indexOf(f) !== -1 || norm(v.pokemon).indexOf(f) !== -1 ||
      norm(v.set).indexOf(f) !== -1 || norm(v.numero).indexOf(f) !== -1;
  }

  function carte(v) {
    var titre = v.carte + (v.numero ? " " + v.numero : "");
    var url = "archive-ventes.html?q=" + encodeURIComponent(v.pokemon || v.carte);
    var photo = v.photo
      ? '<img src="' + esc(vignette(v.photo)) + '" alt="' + esc(titre) + '" width="126" height="176" loading="lazy" decoding="async">'
      : '<span class="mq-dv-nophoto">Photo non disponible</span>';
    var bits = [];
    if (v.langue && LANGUES[v.langue]) bits.push(LANGUES[v.langue]);
    var et = etatLabel(v.etat);
    if (et) bits.push(et);
    var n = v.n > 1 ? '<span class="mq-dv-n">' + v.n + " ventes</span>" : "";
    return '<li class="mq-dv-carte"><a href="' + esc(url) + '" aria-label="' + esc("Voir les ventes de " + (v.pokemon || titre)) + '">' +
      '<span class="mq-dv-photo">' + photo + "</span>" +
      '<span class="mq-dv-corps"><span class="mq-dv-nom">' + esc(titre) + "</span>" +
      '<span class="mq-dv-set">' + esc(v.set || "") + (v.pokemon ? " · " + esc(v.pokemon) : "") + "</span>" +
      '<span class="mq-dv-date"><time datetime="' + esc(v.date) + '">' + esc(jour(v.date)) + "</time>" + n + "</span>" +
      (bits.length ? '<span class="mq-dv-extra">' + esc(bits.join(" · ")) + "</span>" : "") +
      '<span class="mq-dv-prix mq-dv-prix-abo">🔒 Prix réservé aux abonnés</span>' +
      '<span class="mq-dv-prix mq-dv-prix-voir">Prix dans l’archive</span>' +
      "</span></a></li>";
  }

  function totalVentes(liste) {
    return liste.reduce(function (s, v) { return s + (v.n || 1); }, 0);
  }
  function majVoirTout(q) {
    if (!voirTout) return;
    voirTout.href = q ? "archive-ventes.html?q=" + encodeURIComponent(q) : "archive-ventes.html";
  }


  function htmlChrono(liste) {
    var html = "", last = null;
    (liste || []).forEach(function (v) {
      if (v.date && v.date !== last) {
        last = v.date;
        html += '<li class="mq-dv-jour"><h2><time datetime="' + esc(v.date) + '">' + esc(jour(v.date)) + "</time></h2></li>";
      }
      html += carte(v);
    });
    return html;
  }

  function rendre() {
    var q = (etat.q || "").trim();
    majVoirTout(q);
    if (etat.erreur && !etat.pool.length) {
      grille.innerHTML = "";
      if (compte) {
        compte.hidden = false;
        compte.textContent = "Les dernières ventes ne sont pas joignables pour le moment. Toute l’archive reste disponible.";
      }
      return;
    }
    if (!etat.charge) {
      if (compte) { compte.hidden = false; compte.textContent = "Chargement des dernières ventes…"; }
      return;
    }
    var liste, libelle;
    if (q && etat.api && etat.api.q === q && etat.api.ventes.length) {
      liste = etat.api.ventes;
      var nv = totalVentes(liste);
      libelle = nv + " vente" + (nv > 1 ? "s" : "") + " récente" + (nv > 1 ? "s" : "") + " pour « " + q + " »" +
        (etat.api.nom ? " (" + etat.api.nom + ")" : "");
    } else if (q) {
      liste = etat.pool.filter(function (v) { return correspond(v, q); });
      var nl = totalVentes(liste);
      libelle = nl + " vente" + (nl > 1 ? "s" : "") + " parmi les plus récentes pour « " + q + " »" +
        (liste.length ? "" : ". Essayez « Voir toutes les ventes » pour chercher dans toute l’archive.");
      if (etat.apiEnCours) libelle += " Recherche dans l’archive…";
    } else {
      liste = etat.pool;
      libelle = "Ventes eBay réelles relevées par le site" + (etat.maj ? ", archive mise à jour le " + jour(etat.maj) : "") + ". Prix réservés aux abonnés.";
    }
    grille.innerHTML = htmlChrono(liste.slice(0, NB));
    if (compte) { compte.hidden = false; compte.textContent = libelle; }
  }

  function chercherApi(q) {
    q = (q || "").trim();
    var seq = ++etat.apiSeq;
    if (q.length < 3) { etat.api = null; etat.apiEnCours = false; rendre(); return; }
    etat.apiEnCours = true;
    fetchPayload(apiBase() + "/ventes?q=" + encodeURIComponent(q) + "&limit=" + NB)
      .then(function (p) {
        if (seq !== etat.apiSeq) return;
        etat.apiEnCours = false;
        var v = trie(regroupe(depuisPayload(p)));
        etat.api = { q: q, ventes: v, nom: (p && p.nom) || "" };
        rendre();
      })
      .catch(function () {
        if (seq !== etat.apiSeq) return;
        etat.apiEnCours = false;
        etat.api = null;
        rendre();
      });
  }

  if (champ) {
    var t1, t2;
    champ.addEventListener("input", function () {
      etat.q = champ.value || "";
      clearTimeout(t1); clearTimeout(t2);
      t1 = setTimeout(rendre, 80);
      t2 = setTimeout(function () { if (etat.charge) chercherApi(etat.q); }, 450);
    });
  }
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = (champ && champ.value || "").trim();
      location.href = q ? "archive-ventes.html?q=" + encodeURIComponent(q) : "archive-ventes.html";
    });
  }

  function demarrer() {
    if (etat.charge || etat.enCours) return;
    chargerCss();
    rendre();
    charger();
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      if (document.readyState === "complete") demarrer();
      else window.addEventListener("load", function () { setTimeout(demarrer, 50); });
    }, { rootMargin: "400px 0px" });
    io.observe(root);
  } else {
    window.addEventListener("load", function () { setTimeout(demarrer, 600); });
  }
})();
