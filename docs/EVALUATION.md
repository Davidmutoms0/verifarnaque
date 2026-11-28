# Évaluation du moteur d'analyse

## Ce que l'on peut mesurer, et ce que l'on ne peut pas
VerifArnaque ne peut **pas garantir un taux d'exactitude réel** (par exemple « 99 % »), et ne l'affiche pas :
- aucun jeu de données public, représentatif et étiqueté des messages reçus en France n'a été utilisé ;
- les fraudeurs changent de formulation en permanence ;
- un message légitime peut ressembler mot pour mot à une fraude, et inversement : sans vérifier auprès de l'organisation, personne ne peut trancher avec certitude.

Ce que nous mesurons : le comportement du moteur sur un **corpus de test** rédigé pour l'occasion (`tests/eval/corpus.ts`). Il contient 207 cas : 135 fraudes inspirées des schémas décrits publiquement et 72 messages ou liens légitimes, dont certains volontairement trompeurs.

## Méthode
1. Un jeu de **réglage** sert à améliorer les règles.
2. Un jeu de **contrôle** est écrit **avant** toute mesure. On le mesure **une seule fois, à l'aveugle**. Ensuite seulement, on l'utilise pour corriger, puis il rejoint le jeu de réglage.

## Résultats mesurés à l'aveugle (27/11/2026)
Ces chiffres valent pour ces jeux de test : ce ne sont pas des probabilités réelles.

| Jeu de contrôle | Cas | Exactitude à l'aveugle | Fraudes repérées | Fausses alertes |
|---|---|---|---|---|
| n°1 (avant renforcement) | 38 | 92,1 % | 21/24 | 0/14 |
| n°1 (après le 1er renforcement) | 38 | 94,7 % | 22/24 | 0/14 |
| n°2 (nouveau, plus varié) | 58 | 86,2 % | 31/38 | 1/20 |
| n°3 (nouveau, légitimes plus piégeux) | 45 | 80,0 % | 22/27 | 4/18 |

Après correction, le moteur traite correctement les 207 cas du corpus (100 %). **Ce 100 % ne signifie pas 100 % d'exactitude réelle** : ces cas ont servi au réglage. La seule estimation honnête est celle des mesures à l'aveugle. Sur des messages réellement nouveaux, il faut s'attendre à des erreurs, de l'ordre de celles du tableau ci-dessus.

## Pourquoi le moteur reste prudent
C'est aussi pour cela que le verdict n'est jamais « sûr » ou « arnaque confirmée ». Il est toujours accompagné d'un niveau de confiance et du conseil de vérifier par un canal officiel.

## Améliorations apportées
- Nouvelles règles : mules financières, demandes de documents (pièce d'identité, RIB, numéro fiscal), rareté artificielle, démarchage CPF, frais à payer avant de recevoir un gain ou un emploi, arnaque sentimentale, placements associés à une célébrité, travaux « à 1 € », QR codes de paiement, achat inattendu avec un numéro à rappeler, faux « virement de sécurité ».
- Correction d'un défaut : les motifs finissant par « € » ou « % » ne se déclenchaient jamais (frontière de mot `\b`).
- Domaines imitants : comparaison mot par mot (« amaz0n-support ») et dans les sous-domaines (« ameIi.fr-espace.com »).
- Moins de fausses alertes : « en cas d'urgence », « félicitations pour ton poste », « code de l'immeuble » et les messages de prévention (« nous ne vous demandons jamais de payer… ») ne déclenchent plus d'alerte. L'urgence seule n'est plus qu'un indice faible.
- Extensions de domaine peu fiables et organisations de référence complétées.

## Pour aller plus loin, et vraiment gagner en fiabilité
- Activer la **vérification de réputation** (Google Safe Browsing, clé gratuite) : elle repère des sites frauduleux déjà connus.
- Activer l'**analyse IA complémentaire**, toujours encadrée : citations exactes obligatoires, et l'IA ne décide pas du verdict.
- Constituer, avec des partenaires, un jeu de messages réels anonymisés, puis mesurer précision et rappel sur ce jeu.

## Commandes
```bash
npx tsx tests/eval/run-eval.ts            # rapport
npx tsx tests/eval/run-eval.ts --verbose  # détail cas par cas
npm test                                  # inclut le garde-fou de non-régression
```
