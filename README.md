# VerifArnaque

> « Un doute ? Vérifiez avant d'agir. »

VerifArnaque est une application web qui aide à repérer les signes de fraude dans un message, un lien, un numéro ou une capture d'écran. Elle est conçue d'abord pour le mobile.
Elle n'ouvre **jamais** les liens analysés et n'affirme jamais qu'un contenu est sûr. Elle fonctionne **sans aucune clé d'API**.

**Site en ligne : https://verifarnaque.vercel.app**

## Démarrage rapide

Prérequis : Node.js 20 ou plus récent, npm 10.

```bash
npm install
npm run dev          # http://localhost:3000 (écoute sur 0.0.0.0)
```

Les commandes `npm run dev` et `npm run build` copient d'abord les fichiers de l'OCR local (tesseract.js et le modèle français) dans `public/ocr/` (script `copy-ocr`). Aucun fichier n'est chargé depuis un CDN.

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` puis `npm start` | Version de production |
| `npm test` | Tests (Vitest + Testing Library) : moteur, services serveur, routes, interface |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint |

## Configuration (`.env.local`)

Partez de `.env.example`. **Toutes les variables sont facultatives.** Sans elles, l'analyse locale fonctionne. L'interface indique alors clairement que les intégrations ne sont « pas configurées » : rien n'est simulé.

| Variable | Effet |
|---|---|
| `REPUTATION_PROVIDER=google_safe_browsing` + `GOOGLE_SAFE_BROWSING_API_KEY` | Vérification de réputation des liens (Safe Browsing v4). Seule l'URL est transmise, par le serveur, et uniquement avec l'accord de l'utilisateur pour cette analyse. |
| `AI_PROVIDER=openai_compatible` + `AI_API_KEY` (+ `AI_BASE_URL` en https, `AI_MODEL`) | Analyse complémentaire par IA, avec accord explicite. Les réponses sont validées par Zod. Chaque indice doit citer exactement le texte fourni ; les affirmations invérifiables (sources, réputation, statistiques) sont rejetées. L'IA ne fixe jamais le verdict. |
| `REPORTS_BACKEND=file` (+ `REPORTS_FILE_PATH`) | Active les signalements. Ils sont stockés dans un fichier JSONL local, réservé au développement ou à une instance unique. |
| `REPORTS_BACKEND=supabase` + `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | Signalements stockés dans Supabase. Appliquez d'abord `supabase/migrations/0001_init.sql` : la RLS y est activée sans aucune politique publique. |
| `RATE_LIMIT_ANALYZE_PER_MIN`, `RATE_LIMIT_REPORT_PER_MIN` | Limites de fréquence par adresse IP (valeurs par défaut : 20 et 5). |

Les clés restent côté serveur. `/api/config` n'expose que la disponibilité des intégrations (des booléens et le nom du fournisseur).

## Pages

- `/` : accueil, accès rapides, « Comment ça marche ? », conseils de prévention.
- `/verifier` : onglets Message, Lien, Expéditeur et Image (OCR local + lecture de QR code sans l'ouvrir) ; détection et masquage des données sensibles ; résultat ; copie des conseils ; signalement.
- `/deja-clique` : 6 situations avec des étapes adaptées, puis les ressources officielles du pays choisi.
- `/aide` : ressources officielles (France, Belgique, Suisse, Canada). Pour chacune : la source de vérification et sa date.
- `/apprendre` : 8 thèmes avec des exemples fictifs (domaines `.example`) et un quiz.
- `/historique` : historique local facultatif, désactivé par défaut. Il ne contient pas le texte des messages.
- `/confidentialite`, `/accessibilite`, `/conditions`, `/limites`.

## Architecture

```
src/lib/analysis/     moteur à règles (types Zod, règles texte FR, URL via tldts, expéditeur, données sensibles)
src/lib/server/       configuration, analyse serveur, limitation de fréquence, journalisation sans contenu
src/lib/providers/    réputation (Google Safe Browsing), IA (compatible OpenAI), transcription (interface seule)
src/lib/reports/      schéma et stockage des signalements (fichier / Supabase)
src/lib/resources/    ressources officielles par pays (données vérifiées et datées)
src/lib/alerts/       alertes officielles : prévues, aucune source branchée (liste vide)
src/lib/i18n/         textes FR ; `rulesFor(locale)` prépare d'autres langues
src/app/api/          /api/analyze, /api/config, /api/report
```

L'architecture est prête pour les extensions suivantes, qui **ne sont pas affichées comme disponibles** : analyse vocale (`providers/transcription`), autres langues et pays (`i18n`, `rulesFor`, `COUNTRY_RESOURCES`), alertes locales (`alerts`), espace de modération (`MODERATION_STATUSES`, table `reports`).

## Sécurité

- Les liens ne sont jamais ouverts, ni par le navigateur ni par le serveur. Leur analyse est purement syntaxique. Les seuls appels sortants vont vers les fournisseurs configurés (adresses fixes), ce qui exclut toute requête vers une URL fournie par l'utilisateur et donc tout risque de SSRF.
- Les entrées sont validées par Zod côté client et côté serveur, avec des limites de longueur, de taille de corps et de fichier (images PNG, JPEG ou WebP de 8 Mo maximum, signature binaire vérifiée).
- Les images sont traitées uniquement dans le navigateur : elles ne sont ni envoyées ni conservées. Aucun fichier n'est exécuté ni téléchargé.
- CSP stricte (`connect-src 'self'`), en-têtes de sécurité, aucun traceur.
- Les journaux ne contiennent jamais le contenu analysé.
- Signalements : accord explicite, expurgation côté client puis à nouveau côté serveur, champ piège anti-robots, limitation de fréquence, aucune adresse IP stockée, statut `en_attente_moderation`, jamais publiés.

## Fiabilité de l'analyse

Le moteur a été évalué sur un corpus de 207 cas, avec des mesures à l'aveugle. Méthode et résultats : `docs/EVALUATION.md`. Aucun taux d'exactitude réel n'est garanti ni affiché dans l'application. Pour lancer l'évaluation : `npx tsx tests/eval/run-eval.ts`.

## Mise en ligne

Le site est hébergé gratuitement sur Vercel : https://verifarnaque.vercel.app. Pour les détails et les options de nom de domaine, voir `docs/DEPLOIEMENT.md`.

## Limites connues

- L'analyse repose sur des règles. Elle peut produire des faux négatifs (fraude bien rédigée) et des faux positifs (message légitime au ton pressant).
- La liste des organisations et domaines officiels est indicative et non exhaustive.
- L'OCR peut se tromper, c'est pourquoi le texte extrait reste modifiable. Le premier chargement télécharge le modèle français (environ 4 Mo).
- La limitation de fréquence est gardée en mémoire : en déploiement multi-instances, il faut un stockage partagé.
- Aucun espace de modération n'est fourni pour l'instant : il faut consulter les signalements directement dans le stockage.
- Avant une mise en production, l'exploitant doit compléter les pages « Conditions » et « Accessibilité » (éditeur, contact) et revérifier régulièrement les ressources officielles.
