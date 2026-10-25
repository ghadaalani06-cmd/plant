PLANTPAL + OPENAI VISION BACKEND

What's included:
- index.html: existing PlantPal app, photo upload/camera, plant profiles and reminders.
- api/plant-analyze.js: Vercel serverless endpoint that sends questions and optional photos to OpenAI Responses API.
- manifest.webmanifest, plantpal-icon.svg, sw.js: PWA assets.

DEPLOY TO VERCEL
1. Put the contents of this folder in your project/repository root (keep the api folder at root).
2. Deploy the project to Vercel.
3. In Vercel: Project -> Settings -> Environment Variables, add:
   Name: OPENAI_API_KEY
   Value: your secret OpenAI API key
   Environment: Production (and Preview/Development if needed)
4. Optional: add OPENAI_MODEL = gpt-4.1-mini
5. Redeploy after adding/changing environment variables.
6. Open the deployed HTTPS site, open Plant AI Care Assistant, select a plant if you have one saved, take/upload a photo, and choose Analyze. Text-only questions also use OpenAI.

SECURITY / COST
- Never paste your API key into index.html, a public GitHub repository, or the endpoint URL.
- Calls go from the browser to /api/plant-analyze; the key is read only on the server.
- OpenAI API usage may cost money and requires API billing/available quota; ChatGPT subscriptions do not automatically include API credits.
- The backend sends the selected photo and saved plant context to OpenAI for processing. Do not submit images you do not want processed by the service.
- For public production use, add authentication and rate limiting to prevent other people from consuming your API quota.
- This is a plant-care assistant, not a definitive botanical or disease diagnosis.

LOCAL PREVIEW
Opening index.html directly from disk does not run the serverless API. The app will show local fallback guidance until deployed with the backend or configured to use a compatible HTTPS endpoint.
