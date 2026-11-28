import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page max-w-2xl py-16 text-center">
      <h1 className="text-3xl font-extrabold">Page introuvable</h1>
      <p className="mt-3 text-nuit-700">Cette page n'existe pas ou a été déplacée.</p>
      <Link href="/" className="btn-primary mt-6">
        Retour à l'accueil
      </Link>
    </div>
  );
}
