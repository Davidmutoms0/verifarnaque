/**
 * Transcription de messages vocaux — PRÉPARÉ, NON ACTIVÉ (aucune interface ne l'expose).
 *
 * Exigences pour une future implémentation :
 * - consentement explicite avant tout envoi d'audio à un service externe ;
 * - la transcription est ensuite analysée comme un message texte (mêmes règles) ;
 * - ne jamais prétendre confirmer l'identité d'une voix ni détecter un clonage vocal
 *   avec certitude.
 */
export interface TranscriptionProvider {
  name: string;
  transcribe(audio: ArrayBuffer, mimeType: string): Promise<{ text: string; language: string }>;
}

export function isTranscriptionAvailable(): boolean {
  return false;
}
