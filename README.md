# Macron ou… ?

Jeu web : Macron face à un dirigeant tiré au hasard, tu choisis qui tu préfères. Deux compteurs montent : « Macron préféré à X dirigeants » et « Y dirigeants préférés à Macron ».

**▶ Jouer : https://kevinraphael95.github.io/macronouuu/**

## Fonctionnement

- **Au hasard (Wikipédia)** : un pays, puis un de ses dirigeants, ou un pape, tirés via Wikidata. Adversaires illimités.
- **Liste choisie** : dirigeants du fichier `dirigeants.js`.
- Chaque carte affiche la photo, un fait marquant ou une citation (Wikipédia, Wikiquote, Wikidata).
- Chaque adversaire n'apparaît qu'une fois.
- Scores, historique et filtre sauvegardés dans le navigateur (`localStorage`, clé `macronduel`).

## Commandes

| Action | Touches |
|---|---|
| Choisir gauche / droite | `←` `→` · `Q` `D` · `1` `2` |
| Passer | `Espace` · `↓` |
| Annuler | `Z` · `U` · `Retour arrière` |
| Historique | `L` |
| Changer de filtre | `F` |
| Réinitialiser | `R` |

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | Page et style |
| `script.js` | Jeu, appels Wikipédia / Wikidata / Wikiquote |
| `dirigeants.js` | Liste choisie (une ligne par dirigeant, format en haut du fichier) |
| `easter-egg.js`, `easter-egg.css` | Easter egg |

HTML, CSS et JavaScript purs, sans dépendance ni build. Pour lancer en local, ouvre `index.html`.

## Crédits

Photos et textes : [Wikipédia](https://fr.wikipedia.org), Wikimedia Commons, Wikidata et Wikiquote (CC BY-SA).
