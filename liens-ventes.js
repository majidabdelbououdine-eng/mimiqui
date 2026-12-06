/* Liens des boutons « Ventes 365 jours » / « Ventes passées » sous chaque carte.
   >>> Pour changer la destination de « Ventes passées », modifier UNIQUEMENT PAGE_VENTES_PASSEES ci-dessous. <<<
   Aucun prix ici : seulement des liens. Les prix restent verrouillés par verrou-ventes.js / vente-max-ebay.js. */
(function (w) {
  "use strict";
  var PAGE_VENTES_PASSEES = "registre-pokemon.html"; // « Registre des cartes passées », classé par type

  function nettoyer(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }

  /* nom : nom de la carte ; numero : n° dans le set ; set : nom du set ;
     dex : n° national du Pokémon (si connu, ex. 6 pour Dracaufeu). */
  function ventesPassees(nom, numero, set, dex) {
    var p = [];
    var n = parseInt(dex, 10);
    if (n >= 1) {
      p.push("n=" + n);
      var t = w.TYPES_PKM && w.TYPES_PKM[n - 1];
      if (t && t[0]) p.push("type=" + encodeURIComponent(t[0]));
    }
    p.push("q=" + encodeURIComponent(nettoyer(nom)));
    if (numero) p.push("numero=" + encodeURIComponent(nettoyer(numero)));
    if (set) p.push("set=" + encodeURIComponent(nettoyer(set)));
    return PAGE_VENTES_PASSEES + "?" + p.join("&");
  }

  w.MIMIQUI_LIENS = { ventesPassees: ventesPassees, pageVentesPassees: PAGE_VENTES_PASSEES };
})(window);
