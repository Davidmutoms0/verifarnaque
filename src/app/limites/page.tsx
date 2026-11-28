import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Limites du service" };

export default function LimitesPage() {
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <PageTitle eyebrow="Informations" title="Limites du service" intro="Comprendre ce que VerifArnaque peut faire, et surtout ce qu'il ne peut pas faire." />
      <div className="prose-va">
        <h2>Comment fonctionne l'analyse</h2>
        <p>
          L'analyse de base repose sur des règles : elle repère des formulations typiques (urgence, demande de code, paiement inhabituel…) et examine la structure des adresses web <strong>sans jamais les ouvrir</strong> (raccourcisseurs, domaines ressemblant à une organisation connue, caractères trompeurs, adresses IP, fichiers à installer…).
        </p>
        <h2>Ce que l'analyse ne fait pas</h2>
        <ul>
          <li>Elle n'ouvre pas les liens et n'examine pas le contenu des pages.</li>
          <li>Elle ne vérifie pas la réputation d'un site en ligne, sauf si une intégration est configurée et que vous l'avez demandée ; la source et la date sont alors affichées.</li>
          <li>Elle n'appelle pas et n'écrit pas aux numéros ou adresses analysés, et ne peut pas confirmer l'identité d'un expéditeur : un numéro ou une adresse affichés peuvent être usurpés.</li>
          <li>Elle ne s'appuie sur aucun signalement communautaire public.</li>
        </ul>
        <h2>Erreurs possibles</h2>
        <ul>
          <li><strong>Faux négatifs</strong> : une fraude bien rédigée peut ne présenter aucun indice reconnu.</li>
          <li><strong>Faux positifs</strong> : un message légitime (banque, transporteur) peut contenir des formulations qui déclenchent une alerte.</li>
          <li>Les listes de domaines utilisées pour repérer les imitations sont indicatives et non exhaustives.</li>
          <li>La lecture d'image (OCR) peut mal reconnaître certains caractères : relisez le texte extrait.</li>
        </ul>
        <h2>Le niveau de confiance</h2>
        <p>
          Le niveau de confiance (faible, moyen, élevé) indique la quantité et la cohérence des éléments examinés. Il ne s'agit pas d'une probabilité et jamais d'une garantie. Lorsqu'aucun signe n'est détecté, la confiance ne dépasse jamais « moyenne ».
        </p>
        <h2>Fonctions non disponibles dans cette version</h2>
        <ul>
          <li>Analyse de messages vocaux.</li>
          <li>Alertes officielles locales en temps réel.</li>
          <li>Autres langues que le français.</li>
          <li>Espace de modération des signalements.</li>
        </ul>
      </div>
    </div>
  );
}
