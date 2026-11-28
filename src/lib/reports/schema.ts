import { z } from "zod";
import { LIMITS, SignalTypeSchema, VerdictSchema, InputKindSchema } from "@/lib/analysis/types";

/** Données minimales d'un signalement volontaire. Partagé client/serveur. */
export const ReportPayloadSchema = z
  .object({
    consent: z.literal(true, { errorMap: () => ({ message: "Votre accord explicite est nécessaire pour envoyer un signalement." }) }),
    redactedText: z.string().trim().min(1, "Le contenu du signalement est vide.").max(LIMITS.reportTextMax, `Le signalement dépasse ${LIMITS.reportTextMax} caractères.`),
    inputKind: InputKindSchema,
    verdict: VerdictSchema,
    signalTypes: z.array(SignalTypeSchema).max(30),
    domains: z.array(z.string().max(253).regex(/^[a-z0-9.-]+$/i, "Domaine invalide.")).max(10),
    country: z.string().regex(/^[A-Z]{2}$/).optional(),
    /** Champ piège anti-robots : doit rester vide */
    website: z.string().max(0).optional(),
  })
  .strict();

export type ReportPayload = z.infer<typeof ReportPayloadSchema>;

export interface StoredReport {
  id: string;
  receivedAt: string;
  status: "en_attente_moderation";
  inputKind: ReportPayload["inputKind"];
  verdict: ReportPayload["verdict"];
  signalTypes: ReportPayload["signalTypes"];
  domains: string[];
  country: string | null;
  redactedText: string;
}
