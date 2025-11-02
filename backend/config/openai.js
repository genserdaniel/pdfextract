const OpenAI = require('openai');
require('dotenv').config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const config = {
  modelLayout: process.env.OPENAI_MODEL_LAYOUT || 'gpt-4o',
  model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  temperature: parseFloat(process.env.OPENAI_TEMPERATURE) || 1,
  max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 16000,
  useMaxCompletionTokens: process.env.OPENAI_USE_MAX_COMPLETION_TOKENS === 'true'
};

module.exports = { openai, config };
