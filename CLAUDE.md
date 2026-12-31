# Dozmo : app personnelle de suivi du sommeil

Le dépôt, l'adresse du site et la base de données s'appellent toujours `sommeil` : voir « Dozmo ».

PWA (site installable sur l'écran d'accueil) pour un seul utilisateur, surtout sur iPhone, saisie manuelle.
La simplicité passe avant le nombre de fonctions. Objectif : saisir une nuit en moins de 60 secondes.

**Étape 7 terminée : comparaison des facteurs et finitions. Les 7 étapes de la V1 sont faites. Après la V1 : mascotte, couleurs, typographie, textes simples, raisons détaillées, activités du soir et du matin, simplification des quatre écrans. Rien d'autre à construire sans demande de l'utilisateur. App en ligne : https://minami-ng.github.io/sommeil/**

**L'app s'appelle « Dozmo », avec Zuzu le loir. En ligne depuis le 31 décembre 2026. Les 5 étapes de Dozmo sont terminées, et l'utilisateur a vérifié sur son iPhone : Zuzu, la nouvelle icône et ses nuits sont là. Rien d'autre à construire sans sa demande.**

## Façon de travailler
- Répondre en français simple. Expliquer chaque terme technique à sa première apparition.
- Avancer étape par étape. À la fin de chacune : lancer les tests, dire comment vérifier soi-même, faire un commit, puis attendre l'accord.
- Aucune fonction hors périmètre : noter l'idée dans IDEES.md.
- Tenir à jour ce fichier : étape en cours, commandes, décisions.

## Vie privée (le dépôt sera PUBLIC)
- Aucune donnée personnelle dans le dépôt : ni nuits, ni horaires réels, ni exports, ni nom, ni e-mail, ni informations de santé. Cela vaut aussi pour ce fichier, les tests et les messages de commit.
- Les horaires réels ne se saisissent que dans l'app, sur le téléphone.
- Les commits utilisent une identité neutre, réglée pour ce dépôt seulement (`git config --local`). Ne pas la remplacer par l'identité globale.
- Pas de compte, de serveur, de traceur, d'API ni de ressource chargée depuis un autre site (polices comprises).

## Technique
- React, TypeScript, Vite, Dexie (IndexedDB), Vitest. Nouvelle dépendance : seulement si elle est indispensable, et l'expliquer.
- Hébergement : GitHub Pages. L'adresse ne doit plus changer après l'installation, car les données du navigateur sont liées à l'adresse.
- Affichage `standalone`. Appeler `navigator.storage.persist()` à chaque lancement.
- Dès l'étape 4, l'app contient de vraies données : tout changement de structure passe par une migration Dexie versionnée et testée, sans perte.
- Les données fictives vivent dans une base séparée et ne sont jamais mélangées aux vraies.
- Calculs, règles du plan et conseils : fonctions pures, sans React ni Dexie, testées.

## Commandes
- `npm run dev` : ouvrir l'app sur le PC
- `npm test` : lancer les tests
- `npm run test:detail` : pareil, avec le nom de chaque test
- `npm run types` : vérifier les types
- `npm run build` : fabriquer la version à mettre en ligne
- `npm run icones` : refaire les 3 icônes PNG après un changement de `src/images/IconeZuzu.tsx` (utilise Edge, sous Windows)

## Organisation du code
`src/domaine/` : la logique, en fonctions pures testées, sans lien avec l'affichage ni la base.
- `types.ts` : modèle de données (nuit, facteurs, objectif, cible)
- `temps.ts` : dates, heures, fuseaux, changement d'heure
- `calculs.ts` : durées, efficacité, retard, régularité
- `activites.ts` : ce qu'on fait avant le lit, au lit et au réveil, avec ou sans écran, et le comptage des réponses
- `verification.ts` : saisies incohérentes (erreur) ou surprenantes (à vérifier)
- `plan.ts` : règles du plan progressif
- `soir.ts` : ce que montre Aujourd'hui (soirée en cours, coucher conseillé, conseil du soir)
- `conseils.ts` : TOUS les conseils, chacun avec ses sources
- `consulter.ts` : quand suggérer un médecin
- `tendances.ts` : une ligne par jour pour les graphiques, moyennes, semaine / week-end
- `comparaison.ts` : nuits avec et sans chaque facteur, et part du hasard dans l'écart
- `exemple.ts` : nuits inventées pour essayer Tendances
- `habitudes.ts` : heures habituelles pour préremplir la saisie, sommeil prévu pour une heure de coucher, et écart d'une nuit avec d'habitude
- `brouillon.ts` : état du formulaire du matin avant l'enregistrement
- `facteurs.ts` : les 2 facteurs personnalisables
- `zuzu.ts` : commentaire de Zuzu selon les heures dormies, son humeur, palier de son nid
- `fabrique.ts` : nuits fictives, pour les tests et la page de test seulement

`src/donnees/` : tout ce qui touche au stockage et aux fichiers.
- `base.ts` : base Dexie `sommeil`, version 5 (tables `nuits` et `reglages`), avec ses migrations
- `sauvegarde.ts` : export JSON, import vérifié, rappel des 14 jours
- `brouillons.ts` : réponses en cours, gardées dans `localStorage` jusqu'à l'enregistrement
- `ancienBut.ts` : conversion figée de l'ancien réglage (lever et durée) en heure de coucher
- `csv.ts` : export CSV
- `exemple.ts` : base séparée `sommeil-exemple`, créée à l'ouverture de l'exemple et effacée à sa fermeture
- `fichier.ts` : partage sur téléphone, téléchargement sur ordinateur

`src/textes/` : tous les textes.
- `fr.ts` : le français, rangé par écran. Un texte à changer se change ici, nulle part ailleurs
- `index.ts` : choisit la langue. Partout, on écrit `t.` suivi du nom du texte

`src/images/IconeZuzu.tsx` : l'icône. `outils/icones.mjs` en tire les PNG de `public/`.

`src/ecrans/Zuzu.tsx` (5 humeurs), `Nid.tsx` (4 paliers) et `zuzu.css` (gestes) : les dessins de la mascotte. `essai-zuzu.html` et `src/essai/` : la page de test, pour essayer chaque humeur et chaque nid avec les vraies règles (`npm run dev`, puis `/essai-zuzu.html`). Jamais mise en ligne.

`src/ecrans/` : l'affichage React. `champs.tsx` contient les briques communes, `graphiques.tsx` le cadre des graphiques (SVG, sans bibliothèque), `format.ts` la mise en forme des durées, heures et dates.

## Périmètre V1

### 1. Saisie du matin
- Mise au lit, heure où j'ai essayé de dormir, minutes pour m'endormir, nombre et durée totale des réveils, réveil final, sortie du lit, qualité de 1 à 5, note facultative.
- Hier soir : activités dans l'heure avant le lit, activités au lit avant d'éteindre, état au moment de dormir (sommeil, pas sommeil, stress, inconfort), lumière éteinte plus tard que voulu ou non.
- Ce matin : activités au lit après le réveil, obligation ou non, qualité.
- Facteurs facultatifs : dernier café (heure), alcool, sport (heure), sieste (durée), nuit pas comme d'habitude, 2 facteurs personnalisables.
- Heures préremplies avec les valeurs habituelles. Nuit passée corrigeable, nuit sautée possible, jamais de message culpabilisant.

### 2. Aujourd'hui
- Durée de la dernière nuit, coucher conseillé, heure de fin des écrans, un conseil au plus.
- Aide pour créer une alarme récurrente sur iPhone, dans Réglages (pas de notification).
- « Je n'arrive pas à dormir » : écran très sombre, texte court, ni heure ni chronomètre, aucune saisie. Conseil : après un moment (environ 20 min, sans regarder l'heure), se lever, activité calme en lumière faible, revenir au lit quand la somnolence arrive.

### 3. Tendances (7, 30, 90 jours)
- Visibles : durée avec moyenne mobile sur 7 jours, plages coucher-lever, habitudes comparées. Le reste (retards, activités, semaine / week-end, efficacité, tableau) dans « Plus de détails ».
- Retard de mise au lit et endormissement affichés séparément.
- Facteurs : comparaison seulement à partir de 10 nuits avec ET 10 nuits sans. Afficher le nombre de nuits et rappeler qu'un lien ne prouve pas une cause.

### 4. Objectif et réglages
- Un seul but, « Je veux dormir à », et la fin des écrans (de 45 min à 2 h avant).
- Export et import JSON (sauvegarde complète), export CSV, rappel de sauvegarde tous les 14 jours.

### Hors périmètre
Montre connectée, Apple Santé, notifications, enregistrement audio, IA, compte utilisateur, App Store.

## Calculs
- Temps au lit = sortie du lit - mise au lit
- Temps de sommeil = réveil final - heure d'essai - endormissement - réveils nocturnes
- Efficacité = temps de sommeil / temps au lit x 100
- Régularité = écart-type des heures de coucher et de lever sur 7 jours, en minutes, avec une explication simple
- Chaque nuit est rattachée à la date du réveil.
- Cas à tester : coucher avant minuit, après minuit, à 4 h, changements d'heure été et hiver, nuit manquante, saisie incohérente, nuit blanche, deux causes de retard en même temps.

## Règles du plan (dans l'ordre)
1. Endormissement moyen > 30 min sur 7 jours : ne pas avancer le coucher. Conseiller d'aller au lit seulement quand la somnolence arrive.
2. Sinon, si au moins 4 nuits sur 7 sont à 30 min ou moins de la cible : avancer de 15 min à partir du coucher moyen réel.
3. Sinon, garder la même cible.

Le coucher conseillé s'arrête à l'heure choisie dans Réglages.

Ne JAMAIS proposer de réduire le temps de sommeil.

## Conseils et honnêteté
- Tous les conseils dans un seul fichier, chacun avec une source médicale ou scientifique vérifiée en l'ouvrant. Ne jamais inventer une source.
- Priorité : 1) lever régulier, 2) durée suffisante, 3) habitudes du soir.
- Ni score global opaque, ni estimation du sommeil profond ou paradoxal, ni diagnostic.
- Suggérer un médecin : difficultés au moins 3 nuits par semaine pendant 3 mois, pauses respiratoires ou ronflements importants, somnolence au volant.

## Design
Français, thème sombre, peu lumineux, gros boutons utilisables d'une main, contrastes lisibles. Ni badges, ni séries à maintenir.

### Textes des écrans
**Règle : un ado de 15 ans comprend du premier coup, sans aide.** Un mot de spécialiste se remplace, il ne s'explique pas.
- **Qui parle** : l'app pose ses questions et donne ses conseils en « tu » ; les réponses et les boutons parlent en « je / mon ».
- **Accords** : ne pas écrire de participe qui oblige à choisir un genre (« réveillé(e) »). Tourner la phrase autrement.
- **Les quatre heures**, toujours sous ces noms, y compris dans les messages d'erreur : **Au lit**, **Lumière éteinte** (`essaiDormir`, l'heure où l'on a voulu dormir), **Réveil**, **Debout**.
- **Ne plus écrire à l'écran** (ces mots restent dans le code et dans ce fichier) : routine → *avant de dormir* ; facteurs → *ma journée d'hier* ; cible → *coucher conseillé*, *lever conseillé* ; objectif → *mon but* ; saisie → *ma nuit* ; tendances → *mes stats* ; efficacité → *temps au lit passé à dormir* ; endormissement → *temps pour t'endormir* ; causes → *raisons* ; occupé → *je faisais autre chose* ; effacer → *supprimer*.
- Un titre dit ce qu'on trouve dessous. Une aide sous une question seulement si l'on peut se tromper.
- Tutoiement, jamais de reproche. Une erreur dit ce qui ne va pas, puis quoi faire.
- Tous les textes sont dans `src/textes/fr.ts`, sauf les conseils (`conseils.ts`), qui restent à côté de leurs sources.

## Décisions

### Prises
- Hébergement sur GitHub Pages, code public.
- Le temps passé au lit avant d'essayer de dormir est affiché à part et compté du côté « occupé ».

### Validées avec le plan (étape 1)
- A. **Coucher réel = heure où j'ai essayé de dormir**, pour le plan et la régularité. La mise au lit sert au retard et au temps au lit.
- B. **La cible ne recule jamais d'elle-même** : nouvelle cible = la plus tôt entre la cible actuelle et (coucher moyen réel - 15 min). Une réévaluation par semaine au plus. Seul l'utilisateur peut la retarder, en choisissant une heure plus tardive.
- C. (Lever proposé : retiré le 30 décembre 2026, voir « Simplification ».)
- D. **Limite du coucher** : l'heure choisie, « Je veux dormir à ».
- E. **Moins de 4 nuits saisies sur 7 jours** : aucune conclusion, cible inchangée.
- F. **Causes** (question remplacée le 29 décembre 2026, voir « Activités du soir et du matin ») : « occupé » = comportement ; « pas sommeil » et « au lit sans dormir » = endormissement. Une nuit peut compter dans les deux, donc le total peut dépasser 100 %.
- G. **Heures** : stockées en heure locale avec le fuseau du téléphone ; durées calculées en temps réel écoulé, pour rester justes aux changements d'heure.
- H. **Nuit blanche** : bouton « Je n'ai pas dormi ». Compte 0 h dans la durée, exclue de la moyenne d'endormissement.
- I. **Quand consulter** : deux cases facultatives dans Réglages (ronflements ou pauses respiratoires, somnolence au volant). Nuit difficile = endormissement ou réveils de plus de 30 min.
- J. (Cases du soir : retirées, voir « Simplification ».)

### Précisées pendant l'étape 2
- **Palier** : une cible est gardée 7 nuits. La règle 1 s'applique tout de suite, sans attendre la fin du palier.
- **Arrondi** : les heures conseillées sont arrondies à 5 minutes, les moyennes ne le sont pas.
- **Écart-type** : division par n - 1, comme pandas. Écart de retard : mesuré sur l'horloge.
- **Pas répondu** (`null`) est toujours distinct de « non », pour ne pas fausser la comparaison des facteurs.
- **Historique des cibles** : chaque changement ajoute une ligne, pour comparer chaque nuit à la cible de ce jour-là.
- **Changement d'heure** : une heure qui passe deux fois (octobre) est prise au plus près du réveil ; une heure qui n'existe pas (mars) est décalée d'une heure.

### Précisées pendant l'étape 3
- **Seules réponses obligatoires** : endormissement et réveils, car le temps de sommeil en dépend. Elles ne sont jamais préremplies, pour ne pas valider une valeur sans y penser. Causes et qualité peuvent rester vides.
- **Heures habituelles** : médiane des 14 dernières nuits, arrondie à 5 minutes.
- **Heures liées** : changer la mise au lit décale l'heure d'essai du même écart, sauf si elle a été réglée à la main. Idem pour le réveil et la sortie du lit. Rien ne bouge en corrigeant une nuit déjà enregistrée.
- **Import** : tout le fichier est vérifié avant de toucher aux données. Il remplace tout, sans fusion, et annonce les nuits qui seraient perdues.
- **Rappel des 14 jours** : affiché sous le récapitulatif, jamais pendant la saisie.
- **CSV** : virgule, nombres entiers, 1 / 0 pour oui / non, case vide = pas répondu.
- **Facteurs personnalisables** : un nom corrigé garde ses réponses ; un champ vidé retire le facteur sans effacer ses réponses.
- **Format de sauvegarde version 1** : si la structure change, l'import doit continuer à lire les anciens fichiers.

### Précisées pendant l'étape 4
- **Mise en ligne** : chaque envoi (`git push`) sur `main` lance les tests, puis publie (`.github/workflows/mise-en-ligne.yml`). Si un test échoue, la version en ligne ne change pas. On travaille sur une branche et on ne fusionne dans `main` qu'avec l'accord de l'utilisateur.
- **Machines de GitHub plus lentes** : garder chaque test nettement sous 5 secondes, sinon la mise en ligne est bloquée.
- **Hors ligne** : `vite-plugin-pwa` garde tous les fichiers de l'app sur le téléphone.
- **Mises à jour** : installées en silence, visibles au lancement suivant. Ne jamais recharger la page tout seul, pour ne pas perdre une saisie.
- **Adresses relatives** (`base: './'`) : l'app marche quel que soit le nom du dépôt.
- **Réglages lus à l'installation** : icône, nom et barre d'état ne changent sur l'iPhone qu'en réinstallant, ce qui efface les données. Sauvegarder avant.
- **Navigateur intégré à Claude** : il refuse les service workers. Tester le hors-ligne dans Edge ou Chrome, avec `npm run build` puis `npx vite preview`.
- **`npm audit`** : alertes modérées sur des outils de fabrication (glob, minimatch), absents de l'app livrée. Ne pas lancer `npm audit fix --force`.

### Précisées pendant l'étape 5
- **Une journée va de 5 h à 5 h** (`jourDeVie`) : à 0 h 30, on est encore dans la soirée de la veille. Le coucher conseillé ne change donc pas à minuit.
- **Cible du soir recalculée** à partir de la cible de la nuit dernière, jamais à partir d'elle-même : corriger la dernière nuit corrige la cible, et recalculer deux fois ne change rien.
- **Sommeil trop court** : si l'heure choisie laisse moins de 7 h avec le réveil habituel, le dire et proposer une heure plus tôt.
- **Action du soir, dans l'ordre** : endormissement long (règle 1), lever irrégulier (écart-type de plus de 60 min), écran au lit (15 min ou plus en moyenne ; pas répondu = on suppose un écran), écran et lumière éteinte plus tard que voulu (2 nuits ou plus sur 7), sinon l'heure du coucher.
- **« avant 0 h 35 », jamais « vers »** : ne pas pousser à se coucher plus tard.
- **Écran de nuit** : son lien est visible seulement du coucher conseillé au lever habituel, en haut d'Aujourd'hui. L'écran se ferme tout seul une fois la nuit finie. L'heure affichée par l'iPhone en haut de l'écran ne peut pas être masquée par une app web.
- **Difficultés durables** : 3 nuits difficiles ou plus dans au moins 10 des 13 dernières semaines, dont une il y a environ 3 mois.
- **Ajouter un conseil** : ouvrir la page source et y lire la phrase qui le justifie. Ne rien écrire de plus que ce qu'elle dit.
- **`changerReglages`** : passer une fonction quand la nouvelle valeur dépend de l'ancienne.
- **Migration publiée = figée** : pour changer la structure, ajouter une nouvelle `version(…)` avec son test, et augmenter la version du fichier de sauvegarde en continuant de lire les anciennes.

### Précisées pendant l'étape 6
- **Exemple** : ouvert depuis Tendances, en lecture seule, avec un bandeau toujours visible. La saisie, les réglages et les sauvegardes ne lisent que la base `sommeil`. Une base `sommeil-exemple` restée là (app fermée en plein exemple) est effacée à la visite suivante de Tendances.
- **Nuit manquante** : un trou, jamais un zéro ni une ligne qui relie. Une valeur de 0 laisse un petit trait.
- **Moyenne sur 7 jours** : à partir de 4 nuits, et elle compte les nuits d'avant la période affichée.
- **Retard de mise au lit** : comparé à la cible de cette nuit-là. En avance = négatif, compté tel quel dans la moyenne. Sans plan, il n'est pas affiché.
- **Trois retards, trois graphiques, une seule échelle** : ne jamais les additionner ni les empiler.
- **Coucher et lever** : de l'extinction des feux à la sortie du lit, comme le plan et la régularité.
- **Week-end** : nuits qui se terminent un samedi ou un dimanche.
- **Couleurs** : orange = occupé, bleu = endormissement, partout. Gris = le reste. Couple contrôlé pour les daltoniens : le revérifier avant tout changement.
- **Période de départ** : 7 jours, puis 30 dès qu'il y a une nuit de plus de 7 jours.
- **Lecture d'une nuit** : toucher un graphique la montre dans tous. Tous les chiffres sont aussi dans un tableau, dans « Plus de détails ».

### Précisées pendant l'étape 7
- **Comparaison des facteurs** : sur toutes les nuits, pas sur la période choisie (en 30 jours, on n'a presque jamais 10 nuits avec et 10 sans). Seulement les nuits dormies avec une réponse, et les facteurs encore actifs.
- **Deux mesures seulement** : sommeil et endormissement. Chaque mesure ajoutée augmente le risque de fausse alerte.
- **« Pas net »** : l'écart est sous 3 erreurs types, variation estimée sur les deux groupes réunis. Mesuré en distribuant les réponses au hasard, avec 9 facteurs (18 comparaisons) : au moins une fausse alerte sur l'écran dans 4 à 7 % des cas, contre plus d'1 fois sur 2 avec le seuil habituel de 2. Ne pas le baisser, et mesurer à nouveau avant d'ajouter un facteur.
- **Jamais de conseil tiré d'une comparaison** : elle montre un lien, pas une cause.
- **Chiffres** : passer par `duree`, `heure`, `pourcent` (`format.ts`) et `t.formats.nuits`, qui gèrent les espaces insécables et le singulier.
- **Gestes répétés** : ce qui ne dépend pas de la nuit choisie ne se recalcule pas quand le doigt glisse sur un graphique. Vérifié avec plus de 3 ans de nuits.

### Mascotte, couleurs et texte (après la V1)
- **Mascotte** : Zuzu le loir, voir « Dozmo ». Jamais dans le formulaire (vitesse).
- **Couleurs** : déclarées une seule fois, en haut de `styles.css`. La couleur de fond est aussi dans `index.html` et `vite.config.ts` : un test vérifie que les trois sont pareilles. Valeurs : voir « Dozmo ».
- **Texte** : police arrondie de l'iPhone (`ui-rounded`) pour les titres, les chiffres et les boutons, police du système ailleurs. Rien à télécharger. Sur un PC, elle est remplacée par la police habituelle : la juger sur l'iPhone.
- **Nouvelle icône et nouveau nom sous l'icône** : visibles seulement en réinstallant. Supprimer l'app efface ses données. Ordre à suivre : sauvegarder, installer la nouvelle à côté de l'ancienne, restaurer, comparer, et supprimer l'ancienne en dernier. Icône changée et nuits retrouvées sur l'iPhone de l'utilisateur le 31 décembre 2026. Dans Safari, ouvrir le site deux fois avant de l'ajouter : la première fois, il montre encore l'ancienne version, avec l'ancienne icône. Les couleurs et les textes, eux, arrivent sans réinstaller.

### Textes simples (après la V1)
- **Les données ne changent pas** : mêmes champs, mêmes colonnes CSV, même format de sauvegarde. La qualité reste de 1 à 5, affichée de « Très mal » à « Très bien ».
- **Bienvenue** : deux phrases, seules à l'écran tant qu'aucune nuit n'est notée.
- **Menu** : un dessin et un mot, jamais un dessin seul.
- **Conseils** : reformulés sans rien ajouter à ce que dit la source.

### Activités du soir et du matin (après la V1)
Remplace les « raisons détaillées » (« Qu'est-ce qui a retardé ton sommeil ? », « As-tu quitté ton lit plus tard que prévu ? »).
- **Pourquoi** : demander la raison d'un retard ne note l'activité que les mauvais soirs. Sans les bons soirs, rien n'est comparable. On demande donc ce qui s'est passé, chaque jour, sans parler de retard.
- **Avant le lit et au lit : deux questions.** On retarde d'abord le coucher, puis l'extinction ([Exelmans 2017](https://doi.org/10.1111/jsr.12510)), et les deux habitudes sont peu liées ([Magalhães 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7460337/)). Chez des 11-14 ans, l'écran au lit va avec moins de sommeil, pas l'écran d'avant ([Brosnan 2024](https://doi.org/10.1001/jamapediatrics.2024.2914)). Chez des adultes, le résultat dépend du lieu et de la durée ([Ellithorpe 2022](https://pubmed.ncbi.nlm.nih.gov/35137471/)). Les études se contredisent : ne rien promettre, laisser parler les nuits de l'utilisateur.
- **État au moment de dormir** : les jours de stress, on s'endort plus lentement, surtout à cause des pensées ([Shaif 2025](https://doi.org/10.1111/jsr.70220)). Sans cette réponse, on accuserait l'écran à tort.
- **Plus tard que voulu** : c'est la définition de la procrastination du coucher ([Kroese 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4062817/)).
- **Obligation du matin** : le sommeil change beaucoup entre jours de travail et jours libres ([Roenneberg 2003](https://pubmed.ncbi.nlm.nih.gov/12568247/)). Le week-end ne suffit pas (vacances, jours fériés). Dans le CSV seulement.
- **Lu seulement dans les résumés**, plus quelques extraits pour Magalhães. Ces sources justifient les questions, pas des conseils : pour un conseil, suivre la règle de `conseils.ts`.
- **Pas de question sans objet** : la question « au lit » est cachée si la lumière s'est éteinte aussitôt, ou si l'on s'est levé aussitôt. La réponse « rien » se déduit alors des heures (`activitesAuLit`, `activitesApresReveil`) et ne s'enregistre pas.
- **« Debout tout de suite »** : choix ajouté le matin le 31 décembre 2026, à la demande de l'utilisateur, pour les jours où il se lève sans traîner ni repousser son alarme alors que les heures laissent quelques minutes. Même valeur `rien`, même sens : rien d'autre ne change. Avant cette date, ces matins-là sont sans réponse, ou notés autrement.
- **Durée au lit** : jamais demandée, elle se calcule avec les quatre heures.
- **Écran** : `SUR_ECRAN` dans `types.ts`. « Travail, cours » n'y est pas, car on ne sait pas.
- **`noteeLe`** : jour de la première saisie, enregistré tout seul. Une nuit notée des jours après est moins sûre.
- **Nuit pas comme d'habitude** : hors des comparaisons, mais gardée dans toutes les autres stats.
- **Ne plus changer les questions sans raison forte** : un an de données ne vaut que si la question reste la même. Ajouter un choix est possible, en changer le sens non.
- **Anciennes réponses** (`causes`, `raisonsLever`, `ecranDerniereHeure`) : gardées dans les nuits, visibles dans le récapitulatif et dans `ancienne_question_…` du CSV. Jamais converties : elles ne disent pas si c'était avant le lit ou au lit.
- **Base et sauvegarde version 4** : « pas répondu » aux nouvelles questions pour les anciennes nuits. Les fichiers de version 1 à 3 se restaurent toujours.
- **Noms courts** : deux ou trois choix par ligne sur 375 px.

### Simplification (après la V1)
Demande de l'utilisateur : moins de mots, moins de choix, aucune répétition.
- **Règles** : une information une seule fois par écran ; un titre ou une question en 6 mots si possible ; une aide seulement si l'on peut se tromper ; l'essentiel visible, le reste replié.
- **Longueurs à 375 px** (écrans de 812 px, mots) : Aujourd'hui de 1,5 à 1 écran, de 124 à 27 mots ; Réglages de 3,3 à 1, de 294 à 83 ; Ma nuit de 3,5 à 2,5, de 263 à 172 ; Mes stats de 8 à 1,9, de 760 à 169. Mesurer à nouveau avant d'ajouter quelque chose.
- **Un seul but** : l'heure de coucher, choisie par l'utilisateur à la place du lever et de la durée. L'app ne propose donc plus d'avancer le lever.
- **`Cible.lever`** : lever habituel, qui dit seulement quand la nuit se termine. Ne plus l'afficher comme un conseil.
- **Conversion** : lever souhaité - durée visée - 15 min, ou le dernier coucher conseillé s'il était plus tôt. Liste du soir et délai de préparation supprimés.
- **Repère de Mes stats** : 7 h, le minimum conseillé, à la place de la durée visée.
- **Conseil en plus** : affiché seulement s'il dit autre chose que les deux heures. Les autres sont dans « Pourquoi ? ».
- **Réponses en cours** : gardées à chaque appui, une par nuit. Oubliées à l'enregistrement, à l'annulation, à la restauration et à la suppression. Si la forme de `Brouillon` change, augmenter la version dans `brouillons.ts`.
- **« Plus… »** : les activités courantes sont visibles (`COURANTES` dans `FormulaireNuit.tsx`), les autres derrière « Plus… », placé avant « Rien » pour ne pas répondre « Rien » par défaut. Une réponse choisie reste toujours visible. Une activité cachée risque d'être moins souvent notée : ne pas changer cette liste sans raison, sinon un écart dans le temps viendrait de l'écran et pas des habitudes.
- **Questions raccourcies, sens inchangé** : mêmes champs, mêmes réponses. Vérifié en rouvrant puis en enregistrant 88 nuits inventées : aucune différence. 4 réveils ou plus se tapent dans « Autre ».
- **Habitudes comparées** : seuls les écarts nets sont écrits en toutes lettres, avec le nombre de nuits. Les autres tiennent en une ligne, « Pas net, peut-être le hasard ». Tous les chiffres sont dans « Tes habitudes, en chiffres ». Le titre ne dit pas « ce qui change ton sommeil », car un lien ne prouve pas une cause.
- **Listes de réponses** : les 5 plus fréquentes, en le disant.
- **Base et sauvegarde version 5** : les nuits ne changent pas. Les fichiers de version 1 à 4 se restaurent toujours.

### Dozmo (après la V1)
Demande de l'utilisateur : un nom, une mascotte qui réagit, des couleurs, un ton.
- **Ne jamais renommer** : la base `sommeil`, la clé `sommeil-brouillons`, le champ `application: 'sommeil'` des sauvegardes, l'adresse du site. Sinon, les nuits deviennent introuvables. Un test le vérifie.
- **Fichiers exportés** : `dozmo-….json` et `dozmo-….csv`. Les anciens `sommeil-….json` se restaurent toujours, car le nom du fichier n'est pas vérifié.
- **Slogan** : « Sleep well. Wake up proud. », en anglais. Seulement à l'accueil avant la première nuit et en bas de Réglages, jamais à côté d'une nuit notée.
- **Couleurs** : fond #12162b, carte #1d2340, texte #f3ebdd, accent #f6d98b avec texte #12162b (choix de l'utilisateur). Contraste minimum mesuré : 7,5, et 4,7 sur l'écran de nuit.
- **Graphiques** : orange #cf8540 et bleu #7b93ea inchangés. Gris #74738a : le plus éloigné des deux, aussi pour les daltoniens. Un gris plus chaud se confond avec l'orange.
- **Icône** : la tête de Zuzu en très gros plan, qui remplit le carré et déborde sur les côtés, à la demande de l'utilisateur, qui l'a choisie sans pompon. Elle reprend les yeux, le nez, la bouche et les couleurs de `Zuzu.tsx`. Ne pas y aligner trois étoiles, la plus grosse au milieu : cela ressemble à une note.
- **Conseils de santé** : jamais dits par Zuzu, et gardés dans `conseils.ts`. Il y aura donc deux fichiers à traduire.
- **Écran de nuit** : 31 mots au lieu de 43, sans rien dire de plus que le conseil « se-relever ».
- **Réglages** : 1,09 écran à cause du slogan, seul à dépasser. Les autres longueurs n'ont pas changé.
- **Commentaire de Zuzu** (bulle, ajoutée le 31 décembre 2026 à la demande de l'utilisateur) : il dépend des heures dormies. Seuils : 3, 5, 6, 7 et 9 h, avec leurs études dans `zuzu.ts` ([Hirshkowitz 2015](https://doi.org/10.1016/j.sleh.2015.10.004), [Van Dongen 2003](https://doi.org/10.1093/sleep/26.2.117), [Belenky 2003](https://doi.org/10.1046/j.1365-2869.2003.00337.x), lues dans leurs résumés). Les études justifient les seuils, pas les phrases, qui sont des blagues. Elles valent pour les adultes.
- **La qualité ressentie corrige le commentaire** : jamais « belle nuit » après une nuit mal dormie, et « court, mais bon » si l'utilisateur a bien dormi de 3 à 6 h.
- **« De plus / de moins que d'habitude »** : comparé à la médiane des 14 nuits d'avant (`ecartHabituel`), à partir de 4 nuits dormies et de 30 min d'écart.
- **Humeur de Zuzu** : la qualité ressentie. 4 ou 5 : en forme ; 3 ou pas répondu : calme ; 1 ou 2 : décoiffé, avec une tasse. Sous 5 h et après une nuit blanche, toujours décoiffé, pour aller avec ses mots (sauf « court, mais bon »). Jamais triste, fâché ni déçu.
- **À l'accueil, dans l'ordre** : la nuit (`nuitEnCours`) il dort sans rien dire ; de la fin des écrans au coucher conseillé il bâille ; ensuite, sa réaction à la dernière nuit ; sans nuit notée, il dort et propose de la noter, et sa phrase remplace alors « Comment as-tu dormi ? ».
- **« Mon oreiller et moi, on t'attend »** : pas dit quand le plan conseille d'attendre d'avoir sommeil, pour ne pas dire le contraire du conseil.
- **Ma nuit** : la phrase seulement pour la dernière nuit, car « aujourd'hui » n'a pas de sens pour une nuit d'avant.
- **Nid** : nombre total de nuits notées (1 feuille, 7 hamac, 21 cabane, 60 palais). Rien n'est enregistré : il ne recule que si l'utilisateur supprime des nuits. Ne jamais afficher combien il en manque, ni annoncer un nouveau nid : ce serait un badge.
- **Mes stats** : Zuzu tout petit et immobile, les graphiques passent avant. Écran de nuit : presque éteint et immobile.
- **Gestes** : lents, de 3 à 20 secondes puis plus rien. Aucun avec « Réduire les animations ».
- **Longueurs** : l'accueil tient toujours sur un écran de 812 px. Ma nuit passe de 2,5 à 2,57 avec « Debout tout de suite ».

### À trancher
- Coucher plus de 30 min AVANT la cible : aujourd'hui « pas proche » (règle appliquée à la lettre). Proposition : le compter comme tenu.

## Étapes
1. Questions, plan, CLAUDE.md
2. Modèle de données, calculs, règles du plan, tests
3. Saisie du matin et sauvegarde
4. Mise en ligne et installation sur iPhone
5. Aujourd'hui, routine, « Je n'arrive pas à dormir », objectif
6. Tendances, avec données fictives séparées
7. Comparaison des facteurs et finitions

## Terminé quand
- Une nuit se saisit en moins de 60 secondes sur iPhone.
- L'app s'ouvre et fonctionne en mode avion.
- Export, effacement puis import restaurent toutes les données.
- Tous les tests passent.
