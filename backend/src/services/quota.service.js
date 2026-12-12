// Billing installs the real quota checks at startup; until then everything is allowed.
export const quotaService = {
  aiQuota: (req, res, next) => next(),
  checkAnswerQuota: async () => ({allowed: true}),
};
