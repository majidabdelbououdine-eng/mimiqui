/* Chronologie des ventes réalisées : intitulés par jour (plus récent d'abord).
   S'applique aux listes .liste-ventes des pages par Pokémon. N'invente aucune vente.
   N'affiche aucun prix. Laisse les listes déjà chronologiques (archive, accueil) si elles ont déjà leurs titres. */
(function () {
  "use strict";
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  function dateOk(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ""); }
  function jour(d) {
    if (!dateOk(d)) return "";
    var p = d.split("-");
    return parseInt(p[2], 10) + " " + (MOIS[parseInt(p[1], 10) - 1] || p[1]) + " " + p[0];
  }
  function style() {
    if (document.getElementById("mq-chrono-css")) return;
    var s = document.createElement("style");
    s.id = "mq-chrono-css";
    s.textContent =
      ".liste-ventes > li.groupe-date{" +
        "display:block;grid-column:1/-1;grid-template-columns:unset;gap:0;" +
        "align-items:stretch;background:transparent;border:0;border-bottom:2px solid #0b3d91;" +
        "border-radius:0;padding:0 0 6px;margin:16px 0 2px;box-shadow:none;" +
        "font:700 1.08rem/1.3 var(--f-body,system-ui,sans-serif);color:#0b3d91;" +
        "letter-spacing:0;text-transform:none;" +
      "}" +
      ".liste-ventes > li.groupe-date:first-child{margin-top:0}" +
      ".liste-ventes > li.groupe-date time{font:inherit;color:inherit}";
    (document.head || document.documentElement).appendChild(s);
  }
  function dateDe(li) {
    if (!li || li.classList.contains("groupe-date") || li.classList.contains("groupe-v")) return "";
    var t = li.querySelector("time[datetime], time.date-vente");
    var d = t && t.getAttribute("datetime");
    return dateOk(d) ? d : "";
  }
  function enhance(ul) {
    if (!ul || !ul.children.length) return;
    if (ul.querySelector(":scope > .groupe-date, :scope > .av-jour, :scope > .mq-dv-jour")) return;
    if (ul.querySelector(":scope > .groupe-v")) return;
    var kids = Array.prototype.slice.call(ul.children);
    var dates = kids.map(dateDe);
    if (!dates.some(Boolean)) return;
    style();
    var frag = document.createDocumentFragment();
    var last = null;
    kids.forEach(function (li, i) {
      var d = dates[i];
      if (d && d !== last) {
        last = d;
        var h = document.createElement("li");
        h.className = "groupe-date";
        var time = document.createElement("time");
        time.dateTime = d;
        time.textContent = jour(d);
        h.appendChild(time);
        frag.appendChild(h);
      }
      frag.appendChild(li);
    });
    ul.insertBefore(frag, ul.firstChild);
    /* insertBefore of a fragment that already contains the existing nodes
       would duplicate if we also left them in place — the nodes are moved, not copied. */
  }
  function scan() {
    var lists = document.querySelectorAll(".liste-ventes");
    for (var i = 0; i < lists.length; i++) enhance(lists[i]);
  }
  function demarrer() {
    scan();
    if (typeof MutationObserver !== "function") return;
    var obs = new MutationObserver(function () { scan(); });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
