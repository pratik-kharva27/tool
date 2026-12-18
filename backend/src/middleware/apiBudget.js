const rateLimit = require('express-rate-limit');

const options = {
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler(req, res) {
    const retryAfter = Math.max(1, Number(res.get('Retry-After')) || 900);
    res.status(429).json({
      error: 'Too many requests. Try again in ' + retryAfter + ' seconds.',
      retryAfter,
    });
  },
};

// Reserve a slot before authentication. Return it once a verified account
// takes responsibility for the request, even if the operation itself fails.
const failedAuthenticationBudget = rateLimit({
  ...options,
  standardHeaders: false,
  skipSuccessfulRequests: true,
  requestWasSuccessful: req => Boolean(req.user?.id),
});

// One shared instance across meetings, sessions and organization routes.
// Only mount after authenticate has loaded the account.
const accountBudget = rateLimit({
  ...options,
  keyGenerator: req => String(req.user.id),
});

module.exports = { failedAuthenticationBudget, accountBudget };
