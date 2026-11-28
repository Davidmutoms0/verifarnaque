import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));

import { Verifier } from "@/components/verify/Verifier";
import { OcrReview } from "@/components/verify/ImageAnalyzer";
import { SensitiveWarning } from "@/components/verify/SensitiveWarning";
import { ReportPanel } from "@/components/result/ReportPanel";
import { ClickedHelp } from "@/components/help/ClickedHelp";
import { Quiz } from "@/components/learn/Quiz";
import { HistoryManager } from "@/components/history/HistoryManager";
import { analyzeLocal } from "@/lib/analysis/engine";
import { QUIZ } from "@/lib/learn/content";
import { saveToHistory } from "@/lib/history/local";

const NO_INTEGRATIONS = { reputation: { available: false, providerName: null }, ai: { available: false, providerName: null }, reports: { available: false } };
const jsonResponse = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  fetchMock = vi.fn((url: string) => (String(url).includes("/api/config") ? jsonResponse(NO_INTEGRATIONS) : Promise.reject(new TypeError("Failed to fetch"))));
  vi.stubGlobal("fetch", fetchMock);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Formulaire de vérification", () => {
  it("affiche une erreur compréhensible et place le focus sur le champ vide", async () => {
    const user = userEvent.setup();
    render(<Verifier />);
    await user.click(screen.getByRole("button", { name: /Analyser le message/ }));
    const err = await screen.findByRole("alert");
    expect(err).toHaveTextContent("Collez ou saisissez le texte à analyser.");
    const field = screen.getByLabelText(/Collez ou saisissez le message reçu/);
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-invalid", "true");
  });

  it("onglets accessibles au clavier (flèches)", async () => {
    const user = userEvent.setup();
    render(<Verifier />);
    const tab = screen.getByRole("tab", { name: /Message/ });
    tab.focus();
    await user.keyboard("{ArrowRight}");
    const linkTab = screen.getByRole("tab", { name: /Lien/ });
    expect(linkTab).toHaveAttribute("aria-selected", "true");
    expect(linkTab).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "onglet-url");
  });

  it("analyse locale d'un message, sans aucun envoi du contenu au serveur", async () => {
    const user = userEvent.setup();
    render(<Verifier />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/config", expect.anything()));
    await user.type(screen.getByLabelText(/Collez ou saisissez le message reçu/), "Urgent : communiquez le code reçu par SMS à votre conseiller sinon votre compte sera bloqué.");
    await user.click(screen.getByRole("button", { name: /Analyser le message/ }));
    const res = await screen.findByTestId("resultat");
    expect(within(res).getAllByText(/Très suspect|À vérifier/).length).toBeGreaterThan(0);
    expect(fetchMock.mock.calls.every(([u]) => String(u).includes("/api/config"))).toBe(true);
    // Retour au formulaire
    await user.click(screen.getByRole("button", { name: /Vérifier un autre message/ }));
    expect(screen.getByLabelText(/Collez ou saisissez le message reçu/)).toHaveValue("");
  });

  it("le domaine d'un lien est affiché en texte, jamais comme lien cliquable", async () => {
    const user = userEvent.setup();
    render(<Verifier initialMode="url" />);
    await user.type(screen.getByLabelText(/Adresse/i), "https://bit.ly/3abc");
    expect(screen.getAllByText(/bit\.ly/).length).toBeGreaterThan(0);
    expect(document.querySelector('a[href*="bit.ly"]')).toBeNull();
    await user.click(screen.getByRole("button", { name: /Analyser le lien/ }));
    await screen.findByTestId("resultat");
    expect(screen.getAllByText(/Lien raccourci/).length).toBeGreaterThan(0);
    expect(document.querySelector('a[href*="bit.ly"]')).toBeNull();
  });

  it("adresse invalide → message d'erreur clair", async () => {
    const user = userEvent.setup();
    render(<Verifier initialMode="url" />);
    await user.click(screen.getByRole("button", { name: /Analyser le lien/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/adresse/i);
  });
});

describe("Relecture OCR", () => {
  it("le texte extrait est modifiable avant analyse", async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();
    function Wrapper() {
      const [t, setT] = useState("Vofre colis est bloqué");
      return <OcrReview text={t} onTextChange={setT} onAnalyze={() => onAnalyze(t)} />;
    }
    render(<Wrapper />);
    const ta = screen.getByLabelText(/Texte extrait de l'image/);
    await user.clear(ta);
    await user.type(ta, "Votre colis est bloqué");
    await user.click(screen.getByRole("button", { name: /Analyser ce texte/ }));
    expect(onAnalyze).toHaveBeenCalledWith("Votre colis est bloqué");
  });

  it("échec OCR → saisie manuelle proposée", () => {
    render(<OcrReview text="" onTextChange={() => {}} onAnalyze={() => {}} failed />);
    expect(screen.getByLabelText(/Saisissez le texte de l'image/)).toBeInTheDocument();
  });
});

describe("Avertissement données sensibles", () => {
  it("détecte un code et permet de le masquer", async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [t, setT] = useState("Mon code est 482913 merci");
      return (
        <>
          <output data-testid="texte">{t}</output>
          <SensitiveWarning text={t} onChange={setT} />
        </>
      );
    }
    render(<Wrapper />);
    expect(screen.getByTestId("alerte-donnees-sensibles")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Masquer les codes/ }));
    expect(screen.getByTestId("texte").textContent).not.toContain("482913");
    expect(screen.queryByTestId("alerte-donnees-sensibles")).toBeNull();
  });
});

describe("Signalement", () => {
  const result = analyzeLocal({ kind: "url", url: "https://bit.ly/abc" });

  it("indisponible si aucun service n'est configuré (aucun faux bouton)", () => {
    render(<ReportPanel result={result} original="https://bit.ly/abc" config={{ status: "ready", config: NO_INTEGRATIONS }} />);
    expect(screen.getByText(/non disponible/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Signaler/ })).toBeNull();
  });

  const enabled = { status: "ready" as const, config: { ...NO_INTEGRATIONS, reports: { available: true } } };

  it("exige l'accord explicite avant l'envoi", async () => {
    const user = userEvent.setup();
    render(<ReportPanel result={result} original="https://bit.ly/abc" config={enabled} />);
    await user.click(screen.getByRole("button", { name: /Signaler ce contenu/ }));
    await user.click(screen.getByRole("button", { name: /Envoyer le signalement/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/accord/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("n'affiche « reçu » qu'après confirmation du serveur", async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation(() => jsonResponse({ ok: false, message: "Le serveur n'a pas pu enregistrer le signalement. Il n'a pas été envoyé." }, 502));
    render(<ReportPanel result={result} original="Payez sur https://bit.ly/abc?u=jean" config={enabled} />);
    await user.click(screen.getByRole("button", { name: /Signaler ce contenu/ }));
    expect((screen.getByLabelText(/Aperçu expurgé/) as HTMLTextAreaElement).value).not.toContain("u=jean");
    await user.click(screen.getByLabelText(/J'accepte d'envoyer/));
    await user.click(screen.getByRole("button", { name: /Envoyer le signalement/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/n'a pas été envoyé/);
    expect(screen.queryByText(/Signalement reçu/)).toBeNull();

    fetchMock.mockImplementation(() => jsonResponse({ ok: true, id: "abcdef12-0000", receivedAt: "2026-11-27T10:00:00.000Z", status: "en_attente_moderation" }, 201));
    await user.click(screen.getByRole("button", { name: /Envoyer le signalement/ }));
    expect(await screen.findByText(/Signalement reçu par le serveur/)).toBeInTheDocument();
  });
});

describe("J'ai déjà cliqué ou répondu", () => {
  it("affiche des étapes différentes selon la situation", async () => {
    const user = userEvent.setup();
    render(<ClickedHelp />);
    await user.click(screen.getByRole("button", { name: /J'ai partagé un code reçu par SMS/ }));
    const heading = screen.getByRole("heading", { level: 2, name: /code reçu par SMS/ });
    expect(heading).toHaveFocus();
    const stepsSms = screen.getByTestId("etapes-situation").textContent;
    await user.click(screen.getByRole("button", { name: /Choisir une autre situation/ }));
    await user.click(screen.getByRole("button", { name: /J'ai seulement ouvert le lien/ }));
    const stepsLink = screen.getByTestId("etapes-situation").textContent;
    expect(stepsSms).not.toEqual(stepsLink);
    expect(stepsLink).not.toMatch(/100\s?%|garanti/i);
  });

  it("demande le pays avant d'afficher des contacts précis", async () => {
    const user = userEvent.setup();
    render(<ClickedHelp />);
    await user.click(screen.getByRole("button", { name: /coordonnées bancaires/ }));
    expect(screen.queryByText(/0 805 805 817/)).toBeNull();
    await user.selectOptions(screen.getByRole("combobox"), "FR");
    expect(await screen.findAllByText(/cybermalveillance/i)).not.toHaveLength(0);
  });
});

describe("Quiz", () => {
  it("donne un retour après chaque réponse et un score final", async () => {
    const user = userEvent.setup();
    render(<Quiz />);
    for (let i = 0; i < QUIZ.length; i++) {
      const radios = screen.getAllByRole("radio");
      await user.click(radios[QUIZ[i].correct]);
      expect(screen.getByText(/Exact\./)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: i + 1 < QUIZ.length ? /Question suivante/ : /Voir le résultat/ }));
    }
    expect(screen.getByText(new RegExp(`${QUIZ.length} bonnes réponses sur ${QUIZ.length}`))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Recommencer/ }));
    expect(screen.getByText(/Question 1 sur/)).toBeInTheDocument();
  });
});

describe("Historique local", () => {
  it("rien n'est enregistré sans activation volontaire", () => {
    const r = analyzeLocal({ kind: "message", text: "Votre compte sera bloqué, envoyez le code reçu par SMS." });
    expect(saveToHistory(r)).toBeFalsy();
    expect(Object.keys(localStorage).filter((k) => k.includes("history") || k.includes("historique"))).toHaveLength(0);
  });

  it("activation, enregistrement sans le texte du message, puis effacement", async () => {
    const user = userEvent.setup();
    render(<HistoryManager />);
    await user.click(screen.getByRole("checkbox", { name: /J'active l'historique/ }));
    const secret = "Votre compte sera bloqué, envoyez le code reçu par SMS au 06 11 22 33 44.";
    act(() => {
      saveToHistory(analyzeLocal({ kind: "message", text: secret }));
    });
    expect(await screen.findByText(/Résumés enregistrés \(1\)/)).toBeInTheDocument();
    expect(JSON.stringify(localStorage)).not.toContain("06 11 22 33 44");
    expect(JSON.stringify(localStorage)).not.toContain("envoyez le code");
    await user.click(screen.getByRole("button", { name: /Tout effacer/ }));
    expect(await screen.findByText(/Résumés enregistrés \(0\)/)).toBeInTheDocument();
  });
});
