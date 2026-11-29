# Ajouter des grilles

Une grille est un fichier `grilles/NNN.json`. Le jeu charge automatiquement tous les fichiers de ce dossier, dans l'ordre des numéros : il n'y a aucun code à modifier.

Il y a deux façons de créer une grille.

## 1. Avec l'outil de génération (recommandé)

L'outil remplit un gabarit (la disposition des cases) avec des mots du lexique.

```bash
npm run generer -- --id 019 --titre "Mon titre" --gabarit moyen --difficulte intermediaire
```

Options :

| Option | Valeurs | Rôle |
|---|---|---|
| `--id` | `019` | Numéro de la grille (obligatoire) |
| `--titre` | texte | Titre affiché dans le parcours (obligatoire) |
| `--gabarit` | `petit`, `petit2`, `moyen`, `moyen2`, `grand` | Disposition des cases (voir `donnees/gabarits.json`) |
| `--difficulte` | `facile`, `intermediaire`, `difficile`, `expert` | Niveau ; autorise des mots plus rares |
| `--theme` | `nature`, `cuisine`, `musique`, `geo`, `histoire`, `sport`, `sciences`, `cinema` | Préfère les mots de ce thème |
| `--graine` | nombre | Change le tirage ; même graine = même grille |
| `--remplacer` | `oui` | Autorise l'écrasement d'une grille existante |

L'outil :

- respecte les règles anti-répétition du parcours (voir ci-dessous) ;
- choisit, pour un petit mot qui revient, la définition qui a le moins servi ;
- passe la grille au validateur et **n'écrit rien si elle est refusée** ;
- indique combien de mots du thème il a réussi à placer. S'il y en a peu, ne donnez pas à la grille un titre thématique.

S'il répond « Aucun remplissage trouvé », essayez une autre `--graine`, un autre gabarit, ou enrichissez le lexique.

### Règles anti-répétition

Vérifiées par `npm run verifier` sur le parcours principal : une grille qui les enfreint bloque la construction du jeu.

| Longueur du mot | Règle |
|---|---|
| 4 lettres et plus | une seule fois dans tout le parcours |
| 3 lettres | au plus 2 fois, à au moins 10 niveaux d'écart |
| 2 lettres | au plus 5 fois, jamais dans deux niveaux qui se suivent |

Les règles sont dans `src/validation/repetitions.ts`.

Dans une même grille, le validateur signale aussi deux mots de la même famille (USE et USER) et une définition qui donne la réponse d'un autre mot (DO défini par « Ut moderne » quand UT est aussi dans la grille).

## 2. Enrichir le lexique

Le lexique est le fichier `donnees/lexique.txt`. Plus il est riche, plus l'outil produit de grilles variées. Une ligne par mot :

```
ÎLE|1|geo|Entourée d'eau
PARIS|1|geo|Ville lumière|propre
```

Dans l'ordre : le mot **avec ses accents**, le niveau (1 courant, 2 moyen, 3 rare), le thème (facultatif), la définition (24 caractères au plus), et `propre` pour un nom propre.

Un mot peut avoir plusieurs définitions, séparées par « ; » : `NI|1||Négation répétée ; … vu ni connu`. C'est utile pour les petits mots, qui reviennent forcément.

Un nom propre doit aussi être ajouté à `donnees/noms-propres.json`.

Contrôler le lexique (orthographe, accents, doublons, longueur des définitions) :

```bash
npm run lexique
```

## 3. À la main

Copiez une grille existante et modifiez-la. Chaque mot indique :

- `caseDefinition` : `[ligne, colonne]` de la case qui contient la définition (on compte à partir de 0) ;
- `fleche` : `droite`, `bas`, `droite-puis-bas` (le mot commence à droite et descend) ou `bas-puis-droite` (le mot commence dessous et part à droite) ;
- `definition` : le texte de l'indice ;
- `reponse` : en majuscules sans accents (`ILE`) ;
- `affichage` : la forme correcte (`ÎLE`).

La grille de lettres n'est pas écrite dans le fichier : elle est recalculée à partir des mots.

## 4. Toujours vérifier, puis relire

```bash
npm run verifier
```

Une grille en ERREUR empêche la construction du jeu. Les lignes « à relire » sont des avertissements.

Le validateur garantit la structure et l'orthographe. **Il ne juge pas la qualité des définitions** : relisez chaque nouvelle grille en vous demandant si chaque définition mène à une seule réponse.

## Grilles d'un univers (Serge Belmont)

Les grilles spéciales sont dans `grilles/serge-belmont/` et leur vocabulaire dans `donnees/univers/serge-belmont.txt` (même format que le lexique ; une définition vide reprend celle du lexique général).

```bash
npm run generer -- --id B07 --titre "Le Bal" --gabarit treillis4 --difficulte intermediaire --univers serge-belmont --dossier serge-belmont --imposer JUILLET,ROBE --meilleur 2000
```

| Option | Rôle |
|---|---|
| `--univers serge-belmont` | Donne la priorité aux mots de l'univers |
| `--dossier serge-belmont` | Écrit la grille dans `grilles/serge-belmont/` |
| `--imposer MOT,MOT` | Mots obligatoires (sans accents) |
| `--meilleur N` | Essaie N remplissages et garde celui qui contient le plus de mots de l'univers |

Règles propres à cet univers, vérifiées par les tests :

- ne rien inventer : ni titre, ni date, ni fait ; les titres sont écrits exactement ;
- une définition entre guillemets (« Il a suffi d'un … ») doit compléter un vrai titre ou une vraie citation ;
- un mot apparaît au plus deux fois dans l'ensemble de ces grilles ;
- au moins un tiers des mots de chaque grille vient de l'univers.

**Une chanson par grille** (grilles 7 à 15) : dans `donnees/univers/serge-belmont.txt`, la 3e colonne indique la chanson (`garde`, `photo`, `bal`, `lettre`, `jetaime`, `amour`, `pardon`, `porquerolles`, `mains`). Avec `--theme <chanson>`, l'outil place d'abord les mots de cette chanson, puis ceux des autres chansons.

**Citations** : une définition entre guillemets doit compléter une ligne de `donnees/univers/citations-serge-belmont.txt`. Les paroles complètes restent sur ton ordinateur (`donnees/univers/paroles-serge-belmont.txt`, ignoré par git) ; quand ce fichier est présent, les tests vérifient que chaque ligne citée y figure mot pour mot.

**Pas de répétition** : dans les grilles Serge Belmont, un mot de 3 lettres ou plus n'apparaît qu'une seule fois.

Pour associer une pochette à une nouvelle grille, ajouter une ligne dans `POCHETTES` (fichier `src/grilles.ts`). Les images sont dans `public/serge/`.

Les gabarits `treillis`, `treillis4`, `treillis5` et `treillis9` sont faits pour ces grilles : les mots s'y croisent moins, ce qui laisse la place aux longs mots imposés. Ils contiennent des cases noires (`X`), que la grille déclare dans son champ `casesNoires`.

Les gabarits serrés (`petit`, `moyen`, `grand`) n'acceptent presque jamais de mot imposé : l'outil répond alors « Aucun remplissage trouvé ».

## Créer un gabarit

Dans `donnees/gabarits.json`, un gabarit est une liste de lignes où `D` est une case de définition, `L` une case de lettre et `X` une case noire. Règles :

- chaque suite de 2 lettres ou plus (horizontale ou verticale) est un mot ;
- chaque mot doit toucher une case `D` : à gauche ou au-dessus de sa première lettre ;
- une case `D` porte au plus 2 définitions.

Plus un gabarit contient de grands blocs de lettres, plus il est difficile à remplir.
