/* Source partagée : une vente eBay brute maximale par carte (archive permanente).
   Utilisée par les pages de séries et par premiere-carte-tcg.js.
   Hors ventes gradées, hors prix masqués / sentinelle du verrou. Aucun prix inventé. */
(function (w) {
  "use strict";
  var CAMPID = "5339225196";
  var SENTINELLE = 8888888.88;
  var ARCHIVES = [
    { slug: "set-de-base", global: "SET_DE_BASE_VENTES", verrou: "set-de-base", page: "set-de-base.html" },
    { slug: "jungle", global: "JUNGLE_VENTES", page: "jungle.html" },
    { slug: "fossile", global: "FOSSILE_VENTES", page: "fossile.html" },
    { slug: "team-rocket", global: "TEAM_ROCKET_VENTES", page: "team-rocket.html" },
    { slug: "neo-genesis", global: "NEO_GENESIS_VENTES", page: "neo-genesis.html" },
    { slug: "neo-discovery", global: "NEO_DISCOVERY_VENTES", page: "neo-discovery.html" },
    { slug: "neo-revelation", global: "NEO_REVELATION_VENTES", page: "neo-revelation.html" },
    { slug: "neo-destiny", global: "NEO_DESTINY_VENTES", page: "neo-destiny.html" },
    { slug: "expedition", global: "EXPEDITION_VENTES", page: "expedition.html" },
    { slug: "aquapolis", global: "AQUAPOLIS_VENTES", page: "aquapolis.html" }
  ];

  function dateISO(d) {
    var s = String(d || "").trim();
    var m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return m[3] + "-" + m[2] + "-" + m[1];
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    return s;
  }
  function dateFR(iso) {
    if (!iso) return "";
    var s = String(iso).trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      var p = s.slice(0, 10).split("-");
      return p[2] + "/" + p[1] + "/" + p[0];
    }
    return "";
  }
  function estGradee(v) {
    if (!v) return true;
    if (v.gradee === true || v.g) return true;
    var t = [v.titre, v.etat, v.condition, v.grade, v.g].filter(Boolean).join(" ");
    return /\b(psa|cgc|bgs|beckett|pca|ccc|sgc|ace grading|ace\s*\d|graded|grad[ée]e?s?)\b/i.test(t);
  }
  function prixUtilisable(v) {
    if (!v || v.prix_masque) return false;
    var p = Number(v.prix != null ? v.prix : v.p);
    if (!isFinite(p) || p <= 0) return false;
    if (Math.abs(p - SENTINELLE) < 1) return false;
    return true;
  }
  function ebayLien(url) {
    if (!url || String(url).indexOf("http") !== 0) return "";
    if (/campid=\d+/.test(url)) return url.replace(/campid=\d+/, "campid=" + CAMPID);
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "campid=" + CAMPID + "&mkcid=1&mkevt=1&toolid=10001";
  }
  function euro(n) {
    if (!isFinite(n)) return "—";
    return Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  }
  function esc(s) {
    return String(s ?? "").replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function normaliserVente(v) {
    if (!v) return null;
    var prix = v.prix != null ? v.prix : v.p;
    var date = dateISO(v.date || v.iso || v.d || "");
    var lien = v.lien || v.u || "";
    var titre = v.titre || "";
    return {
      prix: prix,
      date: date,
      titre: titre,
      lien: lien,
      gradee: v.gradee === true || !!v.g,
      etat: v.etat,
      condition: v.condition,
      grade: v.grade || v.g,
      prix_masque: !!v.prix_masque,
      devise: v.devise || v.dev || "EUR"
    };
  }
  function listeVentes(brut) {
    if (!brut) return [];
    if (Array.isArray(brut)) return brut.map(normaliserVente).filter(Boolean);
    var out = [];
    if (Array.isArray(brut.ventes)) out = out.concat(brut.ventes);
    if (Array.isArray(brut.brut)) out = out.concat(brut.brut);
    if (Array.isArray(brut.grade)) {
      brut.grade.forEach(function (x) { var y = Object.assign({}, x, { gradee: true }); out.push(y); });
    }
    return out.map(normaliserVente).filter(Boolean);
  }
  function maxVenteBrute(ventes) {
    var best = null;
    listeVentes(ventes).forEach(function (v) {
      if (estGradee(v) || !prixUtilisable(v)) return;
      if (!best || Number(v.prix) > Number(best.prix) ||
          (Number(v.prix) === Number(best.prix) && String(v.date || "") > String(best.date || ""))) {
        best = v;
      }
    });
    return best;
  }
  function archiveDeSlug(slug) {
    var a = ARCHIVES.filter(function (x) { return x.slug === slug; })[0];
    if (!a) return null;
    var pack = w[a.global];
    return pack && pack.cartes ? pack : pack;
  }
  function pageSlug() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    var a = ARCHIVES.filter(function (x) { return x.page === page; })[0];
    return a ? a.slug : "";
  }
  function carteArchive(slug, n, numero, nom) {
    var pack = archiveDeSlug(slug) || {};
    var cartes = pack.cartes || [];
    var i, c;
    if (n != null && n !== "") {
      for (i = 0; i < cartes.length; i++) {
        if (String(cartes[i].n) === String(n) || String(parseInt(cartes[i].n, 10)) === String(parseInt(n, 10))) return cartes[i];
      }
    }
    if (numero) {
      for (i = 0; i < cartes.length; i++) {
        if (cartes[i].numero && String(cartes[i].numero) === String(numero)) return cartes[i];
      }
    }
    if (nom) {
      for (i = 0; i < cartes.length; i++) {
        if (String(cartes[i].nom || "") === String(nom)) return cartes[i];
      }
    }
    return null;
  }
  function venteMaxPourCarte(slug, n, numero, nom) {
    var c = carteArchive(slug, n, numero, nom);
    if (!c) return { vente: null, nb: 0, verrou: false, reserve: false };
    var ventes = listeVentes(c);
    var max = maxVenteBrute(ventes);
    var reserve = !max && ventes.length && !estAbonne() && slug === "set-de-base";
    return { vente: max, nb: ventes.length, carte: c, reserve: reserve };
  }
  function estAbonne() {
    if (w.MQV && w.MQV.etat && w.MQV.etat.abonne) return true;
    try { return document.documentElement.classList.contains("mq-abonne"); } catch (e) { return false; }
  }
  function htmlBlocVenteMax(info) {
    if (info && info.reserve) {
      return '<p class="ep-vente-max">Vente eBay la plus élevée : <span class="na">Prix réservé aux abonnés</span></p>';
    }
    var v = info && info.vente;
    if (!v) return '<p class="ep-vente-max">Vente eBay la plus élevée : <span class="na">aucune vente</span></p>';
    var d = dateFR(v.date);
    var h = '<p class="ep-vente-max">Vente eBay la plus élevée : <strong>' + euro(Number(v.prix)) + "</strong>";
    if (d) h += " · " + esc(d);
    var href = ebayLien(v.lien);
    if (href) h += ' · <a href="' + esc(href) + '" target="_blank" rel="sponsored noopener">Voir sur eBay</a>';
    h += "</p>";
    return h;
  }
  function css() {
    if (document.getElementById("ep-vente-max-css")) return;
    var s = document.createElement("style");
    s.id = "ep-vente-max-css";
    s.textContent = ".ep-vente-max{margin:.35rem 0 .2rem;font-size:.86rem;line-height:1.4;color:#1a1a1a}.ep-vente-max strong{color:#9b1c1c}.ep-vente-max a{color:#0b3d91}.ep-vente-max .na{color:#5a5a5a;font-weight:600}";
    document.head.appendChild(s);
  }
  function numeroArticle(art) {
    if (!art) return { n: "", numero: "", nom: "" };
    var id = art.getAttribute("id") || "";
    var n = "";
    var m = id.match(/^carte-(.+)$/);
    if (m) n = m[1];
    var small = art.querySelector(".ep-meta small");
    var numero = "";
    if (small) {
      var t = small.textContent || "";
      var p = t.match(/N[°o]\s*([0-9A-Za-z]+\/[0-9A-Za-z]+)/i) || t.match(/N[°o]\s*([0-9A-Za-z]+)/i);
      if (p) {
        numero = p[1];
        if (!n) n = numero.split("/")[0];
      }
    }
    var b = art.querySelector("b");
    var nom = b ? (b.textContent || "").trim() : "";
    return { n: n, numero: numero, nom: nom };
  }
  function annoterGrille() {
    var grid = document.getElementById("ep-grid");
    if (!grid) return;
    css();
    var slug = pageSlug();
    if (!slug) return;
    grid.querySelectorAll(".ep-c").forEach(function (art) {
      var ids = numeroArticle(art);
      var info = venteMaxPourCarte(slug, ids.n, ids.numero, ids.nom);
      var html = htmlBlocVenteMax(info);
      var bloc = art.querySelector(".ep-vente-max");
      if (bloc) {
        if (bloc.outerHTML !== html && bloc.parentNode) {
          bloc.outerHTML = html;
        }
        return;
      }
      var wrap = document.createElement("div");
      wrap.innerHTML = html;
      var node = wrap.firstChild;
      var after = art.querySelector(".ep-cote") || art.querySelector(".ep-meta") || art.querySelector(".ep-nom");
      if (after && after.nextSibling) after.parentNode.insertBefore(node, after.nextSibling);
      else if (after) after.parentNode.appendChild(node);
      else {
        var ebay = art.querySelector(".ep-ebay");
        if (ebay) art.insertBefore(node, ebay);
        else art.appendChild(node);
      }
    });
  }
  function observerGrille() {
    var grid = document.getElementById("ep-grid");
    if (!grid || grid.dataset.vmObs) return;
    grid.dataset.vmObs = "1";
    new MutationObserver(function () { annoterGrille(); }).observe(grid, { childList: true });
    annoterGrille();
  }
  function demarrerPagesSeries() {
    var slug = pageSlug();
    if (!slug) return;
    function go() { observerGrille(); }
    var meta = ARCHIVES.filter(function (x) { return x.slug === slug; })[0];
    if (meta && meta.verrou && w.MQV && typeof w.MQV.attendre === "function") {
      w.MQV.attendre([meta.verrou], function () {
        try {
          if (w[meta.global] && w.MQV.injecter) w.MQV.injecter(meta.verrou, w[meta.global]);
          if (w[meta.global] && w.MQV.remplir) w.MQV.remplir(meta.verrou, w[meta.global]);
        } catch (e) {}
        go();
      });
      setTimeout(go, 4000);
    } else {
      go();
    }
  }

  w.mimiquiVenteMax = {
    CAMPID: CAMPID,
    ARCHIVES: ARCHIVES,
    dateFR: dateFR,
    dateISO: dateISO,
    estGradee: estGradee,
    prixUtilisable: prixUtilisable,
    ebayLien: ebayLien,
    euro: euro,
    normaliserVente: normaliserVente,
    listeVentes: listeVentes,
    maxVenteBrute: maxVenteBrute,
    venteMaxPourCarte: venteMaxPourCarte,
    htmlBlocVenteMax: htmlBlocVenteMax,
    carteArchive: carteArchive,
    annoterGrille: annoterGrille
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrerPagesSeries);
  else demarrerPagesSeries();
})(window);
