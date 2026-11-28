import { z } from "zod";

/** Limites d'entrée partagées par le client et le serveur. */
export const LIMITS = {
  textMax: 5000,
  urlMax: 2048,
  senderMax: 254,
  claimedOrgMax: 80,
  imageMaxBytes: 8 * 1024 * 1024,
  imageMaxPixels: 4000,
  reportTextMax: 3000,
} as const;

export const InputKindSchema = z.enum(["message", "url", "sender", "image"]);
export type InputKind = z.infer<typeof InputKindSchema>;

export const VerdictSchema = z.enum(["TRES_SUSPECT", "A_VERIFIER", "AUCUN_SIGNAL_EVIDENT", "INCONCLUSIF"]);
export type Verdict = z.infer<typeof VerdictSchema>;

export const ConfidenceSchema = z.enum(["FAIBLE", "MOYENNE", "ELEVEE"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const SeveritySchema = z.enum(["faible", "moyenne", "forte"]);
export type Severity = z.infer<typeof SeveritySchema>;

/** Origine d'une observation : le contenu fourni, ou une source externe réellement consultée. */
export const SignalSourceSchema = z.enum(["contenu fourni", "source externe vérifiée"]);
export type SignalSource = z.infer<typeof SignalSourceSchema>;

/** Méthode ayant produit le signal (affichée pour la transparence). */
export const DetectorSchema = z.enum(["regles", "ia", "reputation"]);
export type Detector = z.infer<typeof DetectorSchema>;

export const SignalTypeSchema = z.enum([
  "demande_code",
  "demande_identifiants",
  "donnees_bancaires",
  "paiement_inhabituel",
  "demande_argent",
  "urgence",
  "menace",
  "gain_trop_beau",
  "frais_livraison",
  "telechargement",
  "acces_distance",
  "organisme_mentionne",
  "incoherence_expediteur_lien",
  "usurpation_proche",
  "secret_isolement",
  "changement_canal",
  "formule_generique",
  "lien_raccourci",
  "domaine_ressemblant",
  "adresse_ip",
  "caracteres_trompeurs",
  "url_masquee",
  "fichier_executable",
  "extension_domaine",
  "structure_url",
  "connexion_non_chiffree",
  "numero_surtaxe",
  "numero_international",
  "messagerie_gratuite",
  "mule_financiere",
  "demande_documents",
  "rarete_artificielle",
  "sollicitation_cpf",
  "reputation_signalee",
  "autre",
]);
export type SignalType = z.infer<typeof SignalTypeSchema>;

export const SignalSchema = z.object({
  type: SignalTypeSchema,
  title: z.string(),
  evidence: z.string(),
  explanation: z.string(),
  severity: SeveritySchema,
  source: SignalSourceSchema,
  detector: DetectorSchema,
});
export type Signal = z.infer<typeof SignalSchema>;

export const SourceRefSchema = z.object({
  name: z.string(),
  url: z.string(),
  checkedAt: z.string(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

export const UrlInfoSchema = z.object({
  input: z.string(),
  hostname: z.string(),
  registrableDomain: z.string().nullable(),
  scheme: z.string(),
});
export type UrlInfo = z.infer<typeof UrlInfoSchema>;

export const ExternalCheckStatusSchema = z.object({
  reputation: z.enum(["non_configure", "non_demande", "effectue", "echec", "sans_objet"]),
  ai: z.enum(["non_configure", "non_demande", "effectue", "echec", "rejete", "sans_objet"]),
});
export type ExternalCheckStatus = z.infer<typeof ExternalCheckStatusSchema>;

export const AnalysisResultSchema = z.object({
  verdict: VerdictSchema,
  confidence: ConfidenceSchema,
  summary: z.string(),
  signals: z.array(SignalSchema),
  safeSteps: z.array(z.string()),
  limitations: z.array(z.string()),
  sources: z.array(SourceRefSchema),
  urls: z.array(UrlInfoSchema),
  inputKind: InputKindSchema,
  analyzedAt: z.string(),
  external: ExternalCheckStatusSchema,
  notes: z.array(z.string()),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

/** Entrée d'analyse validée (client et serveur). */
export const AnalysisInputSchema = z
  .object({
    kind: InputKindSchema,
    text: z.string().max(LIMITS.textMax, `Le texte dépasse ${LIMITS.textMax} caractères.`).optional(),
    url: z.string().max(LIMITS.urlMax, `L'adresse dépasse ${LIMITS.urlMax} caractères.`).optional(),
    sender: z.string().max(LIMITS.senderMax, "L'expéditeur est trop long.").optional(),
    claimedOrg: z.string().max(LIMITS.claimedOrgMax, "Le nom de l'organisation est trop long.").optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    const has = (s?: string) => typeof s === "string" && s.trim().length > 0;
    if ((v.kind === "message" || v.kind === "image") && !has(v.text)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["text"], message: "Collez ou saisissez le texte à analyser." });
    }
    if (v.kind === "url" && !has(v.url)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["url"], message: "Saisissez l'adresse web à analyser." });
    }
    if (v.kind === "sender" && !has(v.sender)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sender"], message: "Saisissez un numéro de téléphone ou une adresse e-mail." });
    }
  });
export type AnalysisInput = z.infer<typeof AnalysisInputSchema>;
