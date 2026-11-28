import Link from "next/link";
import { ArrowRight, ClipboardCopy, Hand, KeyRound, Link2, ListChecks, Lock, MessageSquareText, Phone, QrCode, ScanSearch, ShieldAlert, Timer } from "lucide-react";
import { getVerifiedAlerts } from "@/lib/alerts";
import { LogoMark } from "@/components/Logo";

export const dynamic = "force-dynamic";

const QUICK = [
  { href: "/verifier?mode=message", title: "Analyser un message", text: "SMS, e-mail, message WhatsApp…", Icon: MessageSquareText },
  { href: "/verifier?mode=url", title: "Vérifier un lien", text: "Sans jamais l'ouvrir", Icon: Link2 },
  { href: "/verifier?mode=image", title: "Capture d'écran ou QR code", text: "Lecture sur votre appareil", Icon: QrCode },
];

const STEPS = [
  { title: "Collez ou importez", text: "Copiez le message, l'adresse du lien ou importez une capture d'écran. Aucun compte n'est nécessaire." },
  { title: "Repérez les signes", text: "VerifArnaque met en évidence les éléments suspects observés et explique pourquoi ils méritent attention." },
  { title: "Agissez sereinement", text: "Suivez les conseils pour vérifier par un canal officiel, ou les étapes à suivre si vous avez déjà répondu." },
];

const TIPS = [
  { Icon: Timer, title: "L'urgence est un signal", text: "Un délai très court ou une menace de blocage vise à vous faire agir sans réfléchir. Prenez le temps." },
  { Icon: KeyRound, title: "Un code ne se partage jamais", text: "Aucun conseiller, livreur ou agent public ne vous demandera le code reçu par SMS." },
  { Icon: Link2, title: "Saisissez vous-même l'adresse", text: "Plutôt que de cliquer, ouvrez l'application ou tapez l'adresse officielle que vous connaissez." },
  { Icon: Phone, title: "Rappelez par un numéro connu", text: "Un numéro affiché peut être usurpé. Raccrochez et rappelez via le numéro de votre carte ou contrat." },
  { Icon: Lock, title: "Le cadenas ne suffit pas", text: "« https » signifie que la connexion est chiffrée, pas que le site est honnête." },
  { Icon: Hand, title: "Demandez un deuxième avis", text: "En parler à un proche avant de payer ou d'installer quelque chose évite bien des pièges." },
];

export default async function HomePage() {
  const alerts = await getVerifiedAlerts();
  return (
    <>
      {/* Accroche */}
      <section className="bg-gradient-to-b from-nuit-900 to-nuit-800 text-white">
        <div className="container-page grid items-center gap-8 py-10 sm:py-16 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-action-100">
              Un doute ? Vérifiez avant d'agir.
            </p>
            <h1 className="mt-4 text-[2.1rem] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">Un doute avant de cliquer ?</h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-nuit-100">
              Analysez un message ou un lien et découvrez les signes à vérifier.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/verifier" className="btn bg-action-500 text-nuit-950 hover:bg-action-100">
                <ScanSearch className="h-5 w-5" aria-hidden="true" />
                Vérifier maintenant
              </Link>
              <Link href="/deja-clique" className="btn border-2 border-white/70 text-white hover:bg-white/10">
                J'ai déjà cliqué ou répondu
              </Link>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-nuit-200">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Sans compte. Rien n'est conservé par défaut. L'analyse de base se fait sur votre appareil.
            </p>
          </div>
          <div className="hidden justify-center md:flex" aria-hidden="true">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-action-500/20 blur-3xl" />
              <LogoMark className="relative h-56 w-56" />
            </div>
          </div>
        </div>
      </section>

      {/* Accès rapides */}
      <section aria-labelledby="acces-rapides" className="container-page -mt-6 sm:-mt-8">
        <h2 id="acces-rapides" className="sr-only">Accès rapides</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {QUICK.map(({ href, title, text, Icon }) => (
            <li key={href}>
              <Link href={href} className="card group flex h-full min-h-[88px] items-center gap-4 transition-shadow hover:shadow-md">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-action-50 text-action-700">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-nuit-900">{title}</span>
                  <span className="block text-sm text-nuit-600">{text}</span>
                </span>
                <ArrowRight className="h-5 w-5 text-nuit-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Comment ça marche */}
      <section aria-labelledby="comment" className="container-page mt-14">
        <h2 id="comment" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Comment ça marche ?</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-nuit-900 text-lg font-bold text-white" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-bold">
                <span className="sr-only">Étape {i + 1} : </span>
                {s.title}
              </h3>
              <p className="mt-2 leading-relaxed text-nuit-700">{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-2 text-sm text-nuit-600">
          <ListChecks className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Le résultat est une aide à la décision, jamais une garantie : aucun outil ne peut affirmer qu'un message est sûr à 100 %.
        </p>
      </section>

      {/* Alertes : affichées uniquement si une source officielle vérifiée est branchée */}
      {alerts.length > 0 && (
        <section aria-labelledby="alertes" className="container-page mt-14">
          <h2 id="alertes" className="text-2xl font-extrabold tracking-tight">Alertes publiées par des sources officielles</h2>
          <ul className="mt-4 space-y-3">
            {alerts.map((a) => (
              <li key={a.sourceUrl} className="card">
                <p className="font-semibold">{a.title}</p>
                <p className="mt-1 text-sm text-nuit-600">
                  Source : {a.sourceName} — publié le {new Date(a.publishedAt).toLocaleDateString("fr-FR")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Conseils */}
      <section aria-labelledby="conseils" className="container-page mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="conseils" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Les bons réflexes</h2>
          <Link href="/apprendre" className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-action-700 underline-offset-4 hover:underline">
            Apprendre à repérer les arnaques <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TIPS.map(({ Icon, title, text }) => (
            <li key={title} className="card">
              <Icon className="h-7 w-7 text-action-700" aria-hidden="true" />
              <h3 className="mt-3 text-lg font-bold">{title}</h3>
              <p className="mt-1 leading-relaxed text-nuit-700">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Déjà cliqué */}
      <section className="container-page mt-14">
        <div className="card flex flex-col items-start gap-4 border-amber-200 bg-amber-50 sm:flex-row sm:items-center">
          <ShieldAlert className="h-10 w-10 shrink-0 text-amber-700" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="text-xl font-bold">Vous avez déjà cliqué, répondu ou payé ?</h2>
            <p className="mt-1 text-nuit-700">Pas de panique. Des étapes simples, adaptées à votre situation, permettent souvent de limiter les conséquences.</p>
          </div>
          <Link href="/deja-clique" className="btn-primary w-full sm:w-auto">
            Voir quoi faire
          </Link>
        </div>
        <p className="mt-6 flex items-start gap-2 text-sm text-nuit-600">
          <ClipboardCopy className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Pour aider un proche : vous pouvez analyser le message qu'il a reçu, puis copier les conseils pour les lui transmettre.
        </p>
      </section>
    </>
  );
}
