/* Accueil : « Parcourir par extension ». Données chargées seulement à l’ouverture du bloc. Aucun prix. */
(function () {
  "use strict";
  var CAMP = "5339225196";
  var API = "https://api.tcgdex.net/v2";
  /* Correspondance exacte nom TCGdex ↔ page déjà présente sur le site (pas d’invention). */
  var PAGES = {"ecard2":"aquapolis.html","me04":"chaos-ascendant.html","sv07":"couronne-stellaire.html","sv04.5":"destinees-de-paldea.html","sv03.5":"ecarlate-violet-151.html","sv01":"ecarlate-violet.html","me03":"equilibre-parfait.html","sv08":"etincelles-deferlantes.html","sv02":"evolutions-paldea.html","sv08.5":"evolutions-prismatiques.html","ecard1":"expedition.html","sv06.5":"fable-nebuleuse.html","sv04":"faille-paradoxe.html","sv10.5w":"flamme-blanche.html","sv03":"flammes-obsidiennes.html","sv05":"forces-temporelles.html","base3":"fossile.html","sv10.5b":"foudre-noire.html","me02":"heros-fantasmagoriques.html","me02.5":"heros-transcendants.html","base2":"jungle.html","sv06":"mascarade-crepusculaire.html","neo4":"neo-destiny.html","neo2":"neo-discovery.html","neo1":"neo-genesis.html","neo3":"neo-revelation.html","bw2":"pouvoirs-emergents.html","me06":"regne-delta.html","sv10":"rivalites-destinees.html","base1":"set-de-base.html","ecard3":"skyridge.html","base5":"team-rocket.html","30th":"trentieme-anniversaire.html","sv09":"aventures-ensemble.html"};
  var root = document.getElementById("accueil-extensions");
  var box = document.getElementById("accueil-extensions-box");
  var liste = document.getElementById("accueil-extensions-liste");
  var compte = document.getElementById("accueil-extensions-compte");
  var champ = document.getElementById("accueil-extensions-q");
  if (!root || !box || !liste) return;

  var etat = { charge: false, enCours: false, groupes: [], q: "" };
  var dialogSet, dialogCarte;

  function fold(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { ok(); };
      s.onerror = function () { ko(new Error("Impossible de charger " + src)); };
      document.head.appendChild(s);
    });
  }
  function fmtDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
    var p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }
  function fmtPeriode(dates) {
    var years = dates.map(function (d) { return (d || "").slice(0, 4); }).filter(Boolean).sort();
    if (!years.length) return "";
    return years[0] === years[years.length - 1] ? years[0] : years[0] + "–" + years[years.length - 1];
  }
  function ebayUrl(nkw, custom) {
    return "https://www.ebay.fr/sch/i.html?_nkw=" + encodeURIComponent(nkw) +
      "&mkcid=1&mkrid=709-53476-19255-0&siteid=71&campid=" + CAMP +
      "&customid=" + encodeURIComponent(custom || "accueil-ext") +
      "&toolid=10001&mkevt=1";
  }

  function construire() {
    var catalogues = window.TCGDEX_SETS || {};
    var meta = window.TCGDEX_SERIES || {};
    var seriesList = (meta.series || []).slice();
    var setMeta = meta.sets || {};
    var bySerie = {};
    Object.keys(catalogues).forEach(function (id) {
      var row = catalogues[id];
      if (!row) return;
      var info = setMeta[id] || {};
      var serieId = info.serie || "misc";
      if (!bySerie[serieId]) bySerie[serieId] = [];
      bySerie[serieId].push({
        id: id,
        nom: row[0],
        date: row[1],
        nb: row[2],
        logo: info.logo || "",
        symbol: info.symbol || "",
        page: PAGES[id] || "",
        serieId: serieId
      });
    });
    var seriesNom = {};
    seriesList.forEach(function (s) { seriesNom[s.id] = s.name; });
    etat.groupes = Object.keys(bySerie).map(function (sid) {
      var sets = bySerie[sid].slice().sort(function (a, b) {
        return (a.date || "").localeCompare(b.date || "") || a.nom.localeCompare(b.nom, "fr");
      });
      var dates = sets.map(function (s) { return s.date; });
      return {
        id: sid,
        nom: seriesNom[sid] || sid,
        dates: fmtPeriode(dates),
        minDate: dates.slice().sort()[0] || "9999",
        sets: sets
      };
    }).sort(function (a, b) {
      return a.minDate.localeCompare(b.minDate) || a.nom.localeCompare(b.nom, "fr");
    });
  }

  function setVisible(set, q) {
    if (!q) return true;
    if (/^\d{4}$/.test(q)) return (set.date || "").slice(0, 4) === q;
    var f = fold(q);
    return fold(set.nom).indexOf(f) !== -1 ||
      fold(set.id).indexOf(f) !== -1 ||
      (set.date && set.date.indexOf(q) !== -1);
  }
  function groupeVisible(g, q) {
    if (!q) return { ok: true, sets: g.sets };
    var f = fold(q);
    var serieMatch = fold(g.nom).indexOf(f) !== -1 || fold(g.id) === f;
    if (serieMatch && !/^\d{4}$/.test(q)) return { ok: true, sets: g.sets, serie: true };
    var sets = g.sets.filter(function (s) { return setVisible(s, q); });
    return { ok: sets.length > 0, sets: sets };
  }

  function rendre() {
    var q = (etat.q || "").trim();
    var total = 0, visibles = 0, html = "";
    etat.groupes.forEach(function (g) {
      total += g.sets.length;
      var vis = groupeVisible(g, q);
      if (!vis.ok) return;
      visibles += vis.sets.length;
      var open = q ? " open" : "";
      html += '<details class="mq-ext-groupe"' + open + ' data-serie="' + escapeAttr(g.id) + '">';
      html += '<summary><span class="mq-ext-g-nom">' + escapeHtml(g.nom) + '</span>';
      if (g.dates) html += '<span class="mq-ext-g-dates">' + escapeHtml(g.dates) + '</span>';
      html += '<span class="mq-ext-g-nb">' + (q ? vis.sets.length + " / " + g.sets.length : g.sets.length) + '</span>';
      html += '<span class="mq-ext-hint" aria-hidden="true"></span></summary>';
      html += '<ul class="mq-ext-sets">';
      vis.sets.forEach(function (s) {
        html += '<li>' + renduSet(s) + '</li>';
      });
      html += '</ul></details>';
    });
    if (!html) {
      liste.innerHTML = '<p class="mq-ext-wait">Aucune extension ne correspond à cette recherche.</p>';
    } else {
      liste.innerHTML = html;
    }
    if (compte) {
      compte.hidden = false;
      compte.textContent = q
        ? (visibles + " extension" + (visibles > 1 ? "s" : "") + " trouvée" + (visibles > 1 ? "s" : "") + " sur " + total)
        : (total + " extensions, groupées par série TCGdex");
    }
  }

  function renduSet(s) {
    var img = s.logo
      ? '<img class="mq-ext-logo" src="' + escapeAttr(s.logo) + '" alt="" width="52" height="36" loading="lazy">'
      : (s.symbol
        ? '<img class="mq-ext-sym" src="' + escapeAttr(s.symbol) + '" alt="" width="36" height="36" loading="lazy">'
        : "");
    var date = fmtDate(s.date);
    var txt = '<span class="mq-ext-set-txt"><span class="mq-ext-set-nom">' + escapeHtml(s.nom) + '</span>' +
      (date ? '<span class="mq-ext-set-date">' + escapeHtml(date) + '</span>' : "") + "</span>";
    if (s.page) {
      return '<a class="mq-ext-set" href="' + escapeAttr(s.page) + '">' + img + txt +
        '<span class="mq-ext-set-go">Voir la page</span></a>';
    }
    return '<button type="button" class="mq-ext-set" data-set="' + escapeAttr(s.id) + '">' + img + txt +
      '<span class="mq-ext-set-go">Voir les cartes</span></button>';
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function escapeAttr(s) { return escapeHtml(s); }

  function assurerDialogs() {
    if (dialogSet) return;
    dialogSet = document.createElement("dialog");
    dialogSet.className = "mq-ext-dialog";
    dialogSet.id = "accueil-extensions-dialog";
    dialogSet.innerHTML = '<div class="mq-ext-dialog-in"><button type="button" class="mq-ext-fermer" aria-label="Fermer">Fermer</button><h3></h3><p class="mq-ext-dialog-meta"></p><div class="mq-ext-cartes"></div></div>';
    document.body.appendChild(dialogSet);
    dialogCarte = document.createElement("dialog");
    dialogCarte.className = "mq-ext-dialog";
    dialogCarte.id = "accueil-extensions-carte";
    dialogCarte.innerHTML = '<div class="mq-ext-dialog-in mq-ext-fiche"><button type="button" class="mq-ext-fermer" aria-label="Fermer">Fermer</button><img alt=""><h3></h3><p></p><a class="mq-ext-ebay" target="_blank" rel="sponsored noopener">Rechercher les affaires</a></div>';
    document.body.appendChild(dialogCarte);
    dialogSet.addEventListener("click", function (e) {
      if (e.target === dialogSet) dialogSet.close();
      if (e.target.closest(".mq-ext-fermer")) dialogSet.close();
      var btn = e.target.closest(".mq-ext-carte");
      if (btn) ouvrirCarte(btn.getAttribute("data-json"));
    });
    dialogCarte.addEventListener("click", function (e) {
      if (e.target === dialogCarte || e.target.closest(".mq-ext-fermer")) dialogCarte.close();
    });
  }

  function ouvrirSet(id) {
    var catalogues = window.TCGDEX_SETS || {};
    var row = catalogues[id];
    if (!row) return;
    assurerDialogs();
    var h3 = dialogSet.querySelector("h3");
    var meta = dialogSet.querySelector(".mq-ext-dialog-meta");
    var grille = dialogSet.querySelector(".mq-ext-cartes");
    h3.textContent = row[0];
    meta.textContent = "Chargement des cartes…";
    grille.innerHTML = "";
    if (!dialogSet.open) dialogSet.showModal();
    fetchSet(id).then(function (data) {
      var cards = (data && data.cards) || [];
      var date = fmtDate(row[1]);
      meta.textContent = (date ? date + " · " : "") + cards.length + " carte" + (cards.length > 1 ? "s" : "") +
        " (liste TCGdex, sans prix)";
      if (!cards.length) {
        grille.innerHTML = "<p>Aucune carte n’a été renvoyée pour cette extension.</p>";
        return;
      }
      grille.innerHTML = cards.map(function (c) {
        var img = c.image ? c.image + "/low.webp" : "";
        var payload = JSON.stringify({
          id: c.id,
          name: c.name,
          localId: c.localId,
          image: c.image || "",
          set: row[0],
          setId: id
        });
        return '<button type="button" class="mq-ext-carte" data-json="' + escapeAttr(payload) + '">' +
          (img ? '<img src="' + escapeAttr(img) + '" alt="" loading="lazy" width="96" height="134">' : "") +
          "<b>" + escapeHtml(c.name || "") + "</b>" +
          "<small>n° " + escapeHtml(String(c.localId || "")) + "</small></button>";
      }).join("");
    }).catch(function () {
      meta.textContent = "Impossible de charger les cartes de cette extension pour le moment.";
    });
  }

  function fetchSet(id) {
    return fetch(API + "/fr/sets/" + encodeURIComponent(id), { headers: { Accept: "application/json" } })
      .then(function (r) {
        if (r.ok) return r.json();
        return fetch(API + "/en/sets/" + encodeURIComponent(id), { headers: { Accept: "application/json" } })
          .then(function (r2) {
            if (!r2.ok) throw new Error("set");
            return r2.json();
          });
      });
  }

  function ouvrirCarte(raw) {
    var c;
    try { c = JSON.parse(raw); } catch (e) { return; }
    assurerDialogs();
    var img = dialogCarte.querySelector("img");
    var h3 = dialogCarte.querySelector("h3");
    var p = dialogCarte.querySelector("p");
    var a = dialogCarte.querySelector(".mq-ext-ebay");
    h3.textContent = c.name || "";
    p.textContent = (c.set ? c.set + " · " : "") + (c.localId ? "n° " + c.localId : "");
    if (c.image) {
      img.src = c.image + "/high.webp";
      img.alt = c.name || "";
      img.hidden = false;
    } else {
      img.removeAttribute("src");
      img.hidden = true;
    }
    var nkw = "carte Pokémon " + (c.name || "") + " " + (c.set || "") + (c.localId ? " " + c.localId : "");
    a.href = ebayUrl(nkw, "accueil-ext");
    if (!dialogCarte.open) dialogCarte.showModal();
  }

  function charger() {
    if (etat.charge || etat.enCours) return;
    etat.enCours = true;
    liste.innerHTML = '<p class="mq-ext-wait">Chargement des extensions…</p>';
    var jobs = [];
    if (!window.TCGDEX_SETS) jobs.push(loadScript("data-tcgdex-sets.js"));
    if (!window.TCGDEX_SERIES) jobs.push(loadScript("data-tcgdex-series.js"));
    Promise.all(jobs).then(function () {
      if (!window.TCGDEX_SETS || !window.TCGDEX_SERIES) throw new Error("données manquantes");
      construire();
      etat.charge = true;
      etat.enCours = false;
      rendre();
    }).catch(function () {
      etat.enCours = false;
      liste.innerHTML = '<p class="mq-ext-err">Impossible de charger la liste des extensions pour le moment. Réessayez en rouvrant ce bloc.</p>';
    });
  }

  box.addEventListener("toggle", function () {
    if (box.open) charger();
  });
  if (champ) {
    var tmr;
    champ.addEventListener("input", function () {
      etat.q = champ.value || "";
      clearTimeout(tmr);
      tmr = setTimeout(rendre, 120);
    });
  }
  liste.addEventListener("click", function (e) {
    var btn = e.target.closest("button.mq-ext-set[data-set]");
    if (!btn) return;
    ouvrirSet(btn.getAttribute("data-set"));
  });
  if (box.open) charger();
})();
