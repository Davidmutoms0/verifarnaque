# Mise en ligne : GitHub + Vercel

Site en production : **https://verifarnaque.vercel.app** (adresse gratuite fournie par Vercel, HTTPS inclus).

> Le projet Vercel n'est pas encore relié à GitHub. Pour que chaque `git push` redéploie le site, installez l'application Vercel pour GitHub : Vercel → Project → Settings → Git → Connect Git Repository.

## 1. Vercel (hébergement gratuit, offre « Hobby », usage non commercial)
1. Créez un compte sur https://vercel.com avec **« Continue with GitHub »**.
2. **Add New… → Project**, puis importez le dépôt `verifarnaque`. Vercel détecte Next.js tout seul, inutile de toucher aux réglages.
3. *(Facultatif)* Dans **Environment Variables**, ajoutez les variables de `.env.example` que vous voulez activer :
   - `REPUTATION_PROVIDER=google_safe_browsing` + `GOOGLE_SAFE_BROWSING_API_KEY` : clé gratuite à créer sur Google Cloud (API « Safe Browsing ») ;
   - signalements : `REPORTS_BACKEND=supabase` + `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, après avoir exécuté `supabase/migrations/0001_init.sql`. Le stockage par fichier est volontairement désactivé sur Vercel.
4. **Deploy**. Le site est en ligne sur `https://verifarnaque-xxxx.vercel.app`. Ensuite, chaque `git push` le redéploie automatiquement.

## 2. (Option) Nom de domaine gratuit : verifarnaque.is-a.dev

> **Éligibilité incertaine.** Le modèle de pull request d'is-a.dev impose de certifier que le site est « lié au développement logiciel ». Un outil de prévention des arnaques destiné au grand public ne remplit probablement pas cette condition. Ne cochez cette case que si vous l'estimez honnêtement exacte. Le modèle demande aussi un moyen de contact (`email`) dans `owner`.
1. Sur Vercel : **Project → Settings → Domains → Add**, puis saisissez `verifarnaque.is-a.dev`.
   - Désactivez la redirection vers `www.` proposée par défaut.
   - Choisissez « Continue manually » et notez la **valeur TXT** et l'**adresse A** (ou le CNAME) indiquées.
2. Forkez https://github.com/is-a-dev/register et ajoutez deux fichiers dans `domains/`.

`domains/verifarnaque.json`
```json
{
  "owner": { "username": "VOTRE_IDENTIFIANT_GITHUB" },
  "records": { "A": ["ADRESSE_A_INDIQUÉE_PAR_VERCEL"] }
}
```

`domains/_vercel.verifarnaque.json`
```json
{
  "owner": { "username": "VOTRE_IDENTIFIANT_GITHUB" },
  "records": { "TXT": "VALEUR_TXT_INDIQUÉE_PAR_VERCEL" }
}
```

3. Ouvrez une pull request en expliquant le projet : site gratuit, non commercial et open source d'aide à la détection des arnaques, développé avec Next.js et lien vers le dépôt.
   - Les sous-domaines racines sont réservés aux projets non commerciaux liés au développement logiciel : l'acceptation n'est pas garantie.
   - Le délai dépend des bénévoles. Ne relancez pas les mainteneurs : leur règlement dit que la PR passe alors en « basse priorité ».
4. Après la fusion, Vercel valide le domaine et active HTTPS tout seul.

Guides officiels : https://docs.is-a.dev/guides/vercel/ et https://docs.is-a.dev/faq/

## Points d'attention en production
- La limitation de fréquence est gardée en mémoire, par instance. Pour un trafic important, prévoyez un stockage partagé (par exemple Upstash Redis).
- Complétez les pages « Conditions » et « Accessibilité » : éditeur, moyen de contact.
- Revérifiez régulièrement les ressources officielles (`src/lib/resources/data.ts`).
