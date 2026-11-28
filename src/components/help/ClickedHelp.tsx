"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CreditCard, Download, FileText, KeyRound, MessageSquareText, MousePointerClick } from "lucide-react";
import type { SituationId } from "@/lib/resources/data";
import { CountrySelect } from "./CountrySelect";
import { ResourcesList } from "./ResourcesList";
import { useCountry } from "@/hooks/useCountry";

export interface SituationGuide {
  id: SituationId;
  label: string;
  Icon: typeof KeyRound;
  intro: string;
  steps: string[];
  caution?: string;
}

/** Conseils par situation : simples, non alarmistes, sans promesse de résultat. */
export const SITUATIONS: SituationGuide[] = [
  {
    id: "ouvert",
    label: "J'ai seulement ouvert le lien",
    Icon: MousePointerClick,
    intro: "Si vous n'avez rien saisi ni téléchargé, le risque est généralement limité. Quelques gestes suffisent.",
    steps: [
      "Fermez la page sans rien saisir (ni identifiant, ni mot de passe, ni coordonnées bancaires).",
      "Ne téléchargez rien. Si un fichier s'est téléchargé tout seul, ne l'ouvrez pas et supprimez-le.",
      "Ne répondez pas au message et n'appelez pas les numéros qu'il contient.",
      "Vérifiez que votre téléphone ou votre ordinateur et votre navigateur sont à jour.",
      "Si vous avez finalement saisi quelque chose sur la page, choisissez la situation correspondante ci-dessus.",
    ],
  },
  {
    id: "mot_de_passe",
    label: "J'ai donné un mot de passe",
    Icon: KeyRound,
    intro: "Agissez dès maintenant pour reprendre la main sur votre compte. C'est souvent rapide.",
    steps: [
      "Allez vous-même sur le site ou dans l'application officielle (sans passer par le lien reçu) et changez le mot de passe.",
      "Changez aussi le mot de passe de tous les comptes où vous utilisiez le même, en commençant par votre messagerie.",
      "Activez la double authentification (validation en deux étapes) si le service la propose.",
      "Vérifiez l'activité récente du compte et ses réglages : adresse ou numéro de récupération, transferts automatiques de messages, appareils connectés.",
      "Si vous ne pouvez plus vous connecter, utilisez la procédure officielle de récupération de compte du service.",
    ],
    caution: "Méfiez-vous des messages qui arrivent ensuite en proposant de « sécuriser » votre compte : ce peut être la suite de la même tentative.",
  },
  {
    id: "code_sms",
    label: "J'ai partagé un code reçu par SMS",
    Icon: MessageSquareText,
    intro: "Un code de validation permet de confirmer une opération à votre place. Il faut prévenir rapidement le service concerné.",
    steps: [
      "S'il s'agit d'un code bancaire : contactez immédiatement votre banque via son application officielle ou le numéro figurant au dos de votre carte, jamais via les coordonnées du message.",
      "Expliquez que vous avez communiqué un code et demandez quelles mesures prendre (blocage d'une opération, opposition à la carte, sécurisation de l'accès).",
      "S'il s'agit d'un autre compte (messagerie, réseau social, WhatsApp…) : ouvrez l'application officielle, changez le mot de passe, déconnectez les appareils inconnus et activez la validation en deux étapes.",
      "Surveillez vos comptes et vos relevés dans les jours qui suivent.",
      "Conservez le message reçu et notez l'heure et ce que vous avez communiqué.",
    ],
  },
  {
    id: "banque",
    label: "J'ai transmis des coordonnées bancaires ou payé",
    Icon: CreditCard,
    intro: "Contactez votre banque sans attendre : plus la démarche est rapide, plus il y a de possibilités d'agir.",
    steps: [
      "Contactez votre banque via son application officielle ou un numéro obtenu indépendamment (dos de la carte, contrat). Demandez quelles mesures prendre : opposition, blocage, contestation d'une opération.",
      "Conservez les preuves : messages, captures d'écran, références de paiement, date et heure.",
      "Si votre carte a été utilisée sans votre accord, faites opposition puis renseignez-vous sur les démarches de signalement indiquées ci-dessous pour votre pays.",
      "Vous pouvez déposer plainte auprès de la police ou de la gendarmerie, avec les preuves conservées.",
    ],
    caution: "Le remboursement n'est pas garanti : il dépend de votre situation et des règles applicables. Méfiez-vous des personnes qui vous contactent ensuite en promettant de récupérer votre argent contre paiement : c'est une autre arnaque courante.",
  },
  {
    id: "fichier",
    label: "J'ai téléchargé un fichier ou installé une application",
    Icon: Download,
    intro: "Le but est d'éviter que le fichier ou l'application agisse davantage, puis de sécuriser vos comptes depuis un appareil fiable.",
    steps: [
      "N'ouvrez pas le fichier davantage. S'il n'a pas été ouvert, supprimez-le.",
      "Si vous avez installé une application à la demande de quelqu'un, désinstallez-la.",
      "Si une personne a pris le contrôle de votre appareil à distance (AnyDesk, TeamViewer…), coupez sa connexion à Internet (mode avion, Wi-Fi désactivé) et n'utilisez plus vos applications bancaires sur cet appareil pour l'instant.",
      "Depuis un autre appareil de confiance, changez les mots de passe importants (messagerie, banque) et prévenez votre banque si des applications bancaires étaient installées.",
      "Faites vérifier l'appareil avec un antivirus à jour ou par un professionnel. Un antivirus ne détecte pas toujours tout : en cas de doute, demandez de l'aide.",
    ],
  },
  {
    id: "donnees_perso",
    label: "J'ai envoyé un document ou des informations personnelles",
    Icon: FileText,
    intro: "Ces informations peuvent servir à rendre de futures tentatives plus crédibles ou à usurper votre identité. Restez vigilant et gardez une trace.",
    steps: [
      "Notez précisément ce que vous avez transmis (pièce d'identité, justificatif de domicile, RIB, numéro de sécurité sociale…), à qui et quand.",
      "Conservez les messages et les preuves de l'échange.",
      "Si vous avez transmis un RIB ou des informations bancaires, prévenez votre banque et surveillez les prélèvements.",
      "Si vous avez transmis une pièce d'identité, renseignez-vous sur les démarches en cas d'usurpation d'identité et envisagez un dépôt de plainte.",
      "Soyez particulièrement prudent face aux appels et messages des semaines suivantes, même s'ils citent des informations exactes vous concernant.",
    ],
  },
];

export function ClickedHelp() {
  const [selected, setSelected] = useState<SituationId | null>(null);
  const [country, setCountry] = useCountry();
  const detailRef = useRef<HTMLHeadingElement>(null);
  const guide = SITUATIONS.find((s) => s.id === selected) ?? null;

  useEffect(() => {
    if (selected) detailRef.current?.focus();
  }, [selected]);

  if (!guide) {
    return (
      <div>
        <h2 className="text-xl font-bold">Qu'avez-vous fait ?</h2>
        <p className="mt-1 text-nuit-700">Choisissez la situation qui correspond le mieux. Vous pourrez en consulter plusieurs.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {SITUATIONS.map(({ id, label, Icon }) => (
            <li key={id}>
              <button type="button" onClick={() => setSelected(id)} className="card flex h-full min-h-[76px] w-full items-center gap-4 text-left transition-shadow hover:shadow-md">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-nuit-50 text-nuit-800">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-[17px] font-semibold leading-snug">{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button type="button" className="btn-ghost btn-sm -ml-2" onClick={() => setSelected(null)}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Choisir une autre situation
      </button>
      <section aria-labelledby="situation-titre" className="card">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-nuit-50 text-nuit-800">
            <guide.Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 id="situation-titre" ref={detailRef} tabIndex={-1} className="text-2xl font-extrabold leading-tight outline-none">
            {guide.label}
          </h2>
        </div>
        <p className="mt-4 text-lg leading-relaxed text-nuit-800">{guide.intro}</p>
        <ol className="mt-5 space-y-4" data-testid="etapes-situation">
          {guide.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-action-700 font-bold text-white" aria-hidden="true">
                {i + 1}
              </span>
              <span className="pt-1 leading-relaxed text-nuit-800">{s}</span>
            </li>
          ))}
        </ol>
        {guide.caution && <p className="mt-5 rounded-xl bg-amber-50 p-4 leading-relaxed text-amber-950 ring-1 ring-amber-200">{guide.caution}</p>}
      </section>

      <section aria-labelledby="ressources-titre" className="space-y-4">
        <h2 id="ressources-titre" className="text-xl font-bold">
          Où trouver de l'aide ?
        </h2>
        <CountrySelect value={country} onChange={setCountry} />
        <ResourcesList country={country} situation={guide.id} headingLevel={3} />
      </section>
    </div>
  );
}
