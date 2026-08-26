/**
 * AI adapter — pluggable interface for future LLM integration.
 *
 * v1 ships with a deterministic local explainer so the platform works fully
 * offline. A real LLM provider can be wired in later by implementing
 * `AiExplainer` and exporting it from this module.
 */
export interface AiExplainer {
  /** Human-friendly explanation of a recommendation. */
  explain(input: { title_en: string; title_bn: string; body_en: string; body_bn: string; rule_id: string }): Promise<string>;
}

export const localExplainer: AiExplainer = {
  async explain({ body_en, title_en, rule_id }) {
    // Deterministic, no network. Surfaces the rule id so the reasoning is auditable.
    return `${title_en}. Source rule: ${rule_id}. Details: ${body_en}`;
  },
};

let active: AiExplainer = localExplainer;

export function setAiExplainer(impl: AiExplainer) {
  active = impl;
}

export function getAiExplainer(): AiExplainer {
  return active;
}