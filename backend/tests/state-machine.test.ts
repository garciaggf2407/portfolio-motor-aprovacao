import { describe, it, expect } from "vitest";
import { applyTransition, InvalidTransitionError } from "../src/workflow/state-machine";

describe("applyTransition", () => {
  it("permite ABERTO -> EM_ANALISE via enviar_para_analise", () => {
    const result = applyTransition("ABERTO", "enviar_para_analise");
    expect(result).toEqual({ fromStatus: "ABERTO", toStatus: "EM_ANALISE" });
  });

  it("permite EM_ANALISE -> APROVADO via aprovar", () => {
    const result = applyTransition("EM_ANALISE", "aprovar");
    expect(result).toEqual({ fromStatus: "EM_ANALISE", toStatus: "APROVADO" });
  });

  it("permite EM_ANALISE -> REJEITADO via rejeitar", () => {
    const result = applyTransition("EM_ANALISE", "rejeitar");
    expect(result).toEqual({ fromStatus: "EM_ANALISE", toStatus: "REJEITADO" });
  });

  it("permite APROVADO -> CONCLUIDO via concluir", () => {
    const result = applyTransition("APROVADO", "concluir");
    expect(result).toEqual({ fromStatus: "APROVADO", toStatus: "CONCLUIDO" });
  });

  it("rejeita aprovar direto de ABERTO (pula EM_ANALISE)", () => {
    expect(() => applyTransition("ABERTO", "aprovar")).toThrow(InvalidTransitionError);
  });

  it("rejeita dupla aprovacao (APROVADO -> APROVADO)", () => {
    expect(() => applyTransition("APROVADO", "aprovar")).toThrow(InvalidTransitionError);
  });

  it("rejeita qualquer transicao a partir de REJEITADO (estado terminal)", () => {
    expect(() => applyTransition("REJEITADO", "aprovar")).toThrow(InvalidTransitionError);
    expect(() => applyTransition("REJEITADO", "concluir")).toThrow(InvalidTransitionError);
  });

  it("rejeita qualquer transicao a partir de CONCLUIDO (estado terminal)", () => {
    expect(() => applyTransition("CONCLUIDO", "aprovar")).toThrow(InvalidTransitionError);
  });

  it("mensagem de erro identifica origem e destino tentado", () => {
    try {
      applyTransition("ABERTO", "concluir");
      expect.fail("deveria ter lancado InvalidTransitionError");
    } catch (err) {
      expect(err).toBeInstanceOf(InvalidTransitionError);
      expect((err as Error).message).toBe("Transicao invalida: ABERTO -> CONCLUIDO");
    }
  });
});
