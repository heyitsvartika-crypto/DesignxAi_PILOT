// Vercel serverless entry: the same handler as the local server (server/ai-proxy.js).
// Static pages come straight from src/ (vercel.json → outputDirectory); /api, /docs and /prompts are rewritten here.
module.exports = require('../server/ai-proxy.js');
