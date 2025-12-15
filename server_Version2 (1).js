// server.js - simple Express proxy for Google Gemini
// Install: npm init -y && npm i express axios dotenv express-rate-limit
// Run: node server.js
require('dotenv').config();
const express = require('express');
const axios = require('axios');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent';

// Basic checks
if (!GEMINI_API_KEY) {
  console.error('ERROR: GEMINI_API_KEY not set in environment.');
  process.exit(1);
}

app.use(express.json());

// Add simple rate limiting
app.use('/api/gemini', rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // adjust to your needs
  message: { error: 'Too many requests, slow down.' }
}));

// Optional: add authentication middleware here (cookie/session/JWT/OAuth)
app.post('/api/gemini', async (req, res) => {
  try {
    const prompt = (req.body && req.body.prompt) ? String(req.body.prompt) : '';
    if (!prompt || prompt.length > 2000) {
      return res.status(400).json({ error: 'Invalid prompt (required, max length 2000 chars).' });
    }

    // Build request body per Gemini (simple text gen example)
    const body = {
      contents: [
        { role: "user", parts: [{ text: prompt }] }
      ]
    };

    // Forward to Google Gemini (using the API key as query param here)
    const gRes = await axios.post(
      `${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      body,
      { headers: { 'Content-Type': 'application/json' }, timeout: 20000 }
    );

    // Return Gemini response directly (or transform to a simpler shape)
    res.json(gRes.data);
  } catch (err) {
    console.error('Gemini proxy error:', err.response ? err.response.data || err.response.statusText : err.message);
    const msg = err.response && err.response.data ? err.response.data : { error: err.message };
    res.status(500).json(msg);
  }
});

app.listen(PORT, () => console.log(`Gemini proxy running on port ${PORT}`));