# Gare & Quai 🚆🎫

**Jeu de cartes coopératif et solo de gestion de gare et de voyageurs**, librement inspiré de *[Bus & Stop](https://saashiandsaashi.com/en/products/bus_and_stop_new_edition)* (Saashi & Saashi).

👉 **Jouer en ligne sur GitHub Pages :** https://kwouffe.github.io/gare-et-quai/  
🖨️ **Kit Print & Play A4 à imprimer (cartes 63×88 mm, plateaux & jetons) :** https://kwouffe.github.io/gare-et-quai/print.html  
📖 **Livret de règles complet imprimable (3 pages A4) :** https://kwouffe.github.io/gare-et-quai/rules.html *(ou version Markdown : [`LIVRET_REGLES.md`](./LIVRET_REGLES.md))*

---

## Concept du jeu de société

Vous incarnez une équipe de **Chefs de Quai** (2 à 4 joueurs en coopératif, ou 1 joueur en solo aux commandes de deux quais jumelés *Quai Nord* & *Quai Sud*). Votre mission : faire circuler les voyageurs sans laisser la gare saturer, valider **3 Jalons progressifs** et résoudre les **Aléas ferroviaires** qui surviennent au fil du service.

### Ce qui est repris et réinventé de *Bus & Stop*
- **La tension Couleur vs Profil** : vous accueillez tous les voyageurs d’une **même couleur de billet** depuis le Hall (5 cartes visibles) vers votre Quai (grille 5×2 = 10 places max), mais vous expédiez les trains par **profil de voyageur** (Affaires, Étudiants, Familles, Randonneurs) ou par **couleurs variées** (Intercités Express).
- **Barème progressif par taille de groupe** : plus votre train est rempli au départ (`2→3`, `3→6`, `4→10`, `5→15`, `6→21`, `7+→28 pts`), plus l’équipe marque gros !
- **Seniors Flâneurs ☕** : lorsqu’ils sont accueillis, ils ne prennent aucune place sur le quai et rejoignent le **Buffet de la Gare** (`+1 pt` immédiat ; tous les 3 Seniors, l’équipe gagne `+1 Jeton Entraide ⚡`).
- **Correspondance Express (Skedaddle coopératif)** : dès qu’un quai expédie un train, chaque *autre quai* peut faire embarquer au vol 1 voyageur compatible (ou 2 grâce au *Chef de Bord*) pour **+2 pts** et libérer une place précieuse.
- **Bonus Quai Vide** : `+4 pts` pour chaque quai entièrement vidé en fin de service.

### Ajouts coopératifs, objectifs progressifs & aléas
- **4 Rôles asymétriques** : *Régulateur*, *Agent d’Accueil*, *Aiguilleur Express* et *Chef de Bord*.
- **Actions d’Entraide (`⚡`)** : Transfert d’un voyageur d’un quai à l’autre, renouvellement ciblé du Hall, apaisement d’un Voyageur Mécontent ou intervention sur une crise.
- **5 Services progressifs** : de *Matinée Calme* (Initiation) à *Gare Centrale : Défi Ultime* (Expert), chacun doté de **3 Jalons progressifs** débloquant des récompenses d’équipe en cours de partie.
- **14 Cartes Aléas** : 8 **Crises actives** à piste Sablier (`4→3→2→1→💥`) et 6 **Dilemmes coopératifs** à choix immédiat. En version physique, les aléas sont déclenchés sans aucun compteur grâce aux **9 Cartes « Alerte Aléa »** mélangées par tranches dans la pioche Voyageurs (ou via la piste *Horloge de Gare* en variante).

---

## Matériel Print & Play (format A4 · cartes 63×88 mm)

| Paquet / Composant | Quantité | Détail |
| :--- | :---: | :--- |
| **Cartes Voyageurs** | 90 | 5 couleurs (Corail, Azur, Sauge, Ambre, Prune) × 4 profils (×4 ex.) + 10 Seniors Flâneurs *(repère `3–4J` pour trier facilement le mode 2 quais)* |
| **Cartes « Alerte Aléa »** | 9 | Même dos que les Voyageurs, mélangées dans la pioche pour déclencher les événements |
| **Cartes Trains / Destinations** | 21 | 4 Métropole, 4 Campus, 4 Littoral, 4 Alpin + 5 Intercités Express |
| **Cartes Aléas** | 14 | 8 Crises actives à piste Sablier + 6 Dilemmes coopératifs |
| **Cartes Services, Rôles & Aides** | 13 | 5 Services progressifs + 4 Rôles asymétriques + 4 Aides de jeu |
| **Plateaux & Jetons** | 5 + 28 | 1 Plateau Gare Centrale + 4 Plateaux Quais (5×2) + 28 jetons à découper |

---

## Lancer en local

Aucune dépendance ni étape de build n’est requise (HTML5 / CSS3 / ES Modules natifs) :

```bash
python3 -m http.server 8080
```

Puis ouvrez `http://localhost:8080`.
