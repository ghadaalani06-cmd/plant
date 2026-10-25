// Vercel serverless function: securely sends PlantPal questions/photos to OpenAI.
// Configure OPENAI_API_KEY in Vercel Project Settings -> Environment Variables.
// Optional: set OPENAI_MODEL (default: gpt-4.1-mini).

const MAX_IMAGE_CHARS = 8_000_000;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST for plant analysis.' });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: 'OpenAI backend is not configured. Add OPENAI_API_KEY to your Vercel environment variables and redeploy.' });
  }

  try {
    const body = req.body || {};
    const imageData = typeof body.imageData === 'string' ? body.imageData : '';
    const question = String(body.question || 'Identify this plant and assess visible health concerns.').slice(0, 4000);
    if (imageData && imageData.length > MAX_IMAGE_CHARS) {
      return res.status(413).json({ error: 'The image is too large. Choose a smaller photo.' });
    }
    if (imageData && !/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(imageData)) {
      return res.status(400).json({ error: 'Unsupported image. Use JPEG, PNG, WEBP, or GIF.' });
    }

    const plant = body.plant && typeof body.plant === 'object' ? body.plant : null;
    const garden = Array.isArray(body.garden) ? body.garden.slice(0, 100) : [];
    const careLibrary = Array.isArray(body.careLibrary) ? body.careLibrary.slice(0, 30) : [];
    const journal = Array.isArray(body.journal) ? body.journal.slice(-20) : [];
    const context = {
      selectedPlant: plant,
      garden,
      careLibrary,
      recentJournal: journal
    };

    const prompt = `You are PlantPal, a careful plant-care assistant. Use the supplied PlantPal data as user-provided context, not as guaranteed facts. Answer in clear, practical language. If an image is included, identify the likely plant only when the visual evidence supports it and describe visible symptoms. Separate observations from possibilities; never claim certainty about a disease from one photo. Give 2-5 next steps, including a safe way to check soil/moisture/light/pests where relevant. Use the saved plant's schedule as a reminder only, not an instruction to water automatically. If the photo is unclear, ask for a better photo. Do not recommend hazardous chemical mixtures. Mention that photo advice is not a definitive diagnosis.\n\nUser question: ${question}\n\nSaved PlantPal context (JSON): ${JSON.stringify(context).slice(0, 24000)}`;
    const content = [{ type: 'input_text', text: prompt }];
    if (imageData) content.push({ type: 'input_image', image_url: imageData, detail: 'auto' });

    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        input: [{ role: 'user', content }],
        max_output_tokens: 900,
        store: false
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('OpenAI request failed:', upstream.status, data.error?.code || data.error?.type || 'unknown');
      return res.status(upstream.status === 429 ? 429 : 502).json({
        error: upstream.status === 429
          ? 'OpenAI quota or rate limit reached. Check API billing and limits.'
          : 'OpenAI could not complete the request. Check the API key, project access, and model configuration.'
      });
    }
    const answer = typeof data.output_text === 'string' ? data.output_text.trim() : '';
    if (!answer) return res.status(502).json({ error: 'OpenAI returned an empty response. Please try again.' });
    return res.status(200).json({ answer, model: process.env.OPENAI_MODEL || 'gpt-4.1-mini' });
  } catch (error) {
    console.error('PlantPal backend error:', error.message);
    return res.status(500).json({ error: 'PlantPal could not process the request. Please try again.' });
  }
};
