/* Surcharge manuelle optionnelle des prix, en euros, par id de carte TCGdex.
   Le fichier à modifier est data/mes-prix.json (celui-ci est le miroir JS).
   Exemple : { "base1-4": 350 }
   Si un id est présent ici, ce prix remplace la vente eBay maximale de l’archive.
   Aucun prix n’est inventé : sans vente et sans surcharge, la carte reste à « aucune vente ». */
window.MES_PRIX = window.MES_PRIX || {};
