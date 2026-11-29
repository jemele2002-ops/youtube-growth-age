export default async (request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }

  const apiKey = Netlify.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return Response.json({ error: "Gemini API key is not configured for this deployment." }, { status: 503 });
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const task = input?.task;
  if (task === "ideas") {
    const topic = String(input.topic || "").trim().slice(0, 500);
    if (!topic) return Response.json({ error: "Please enter a topic." }, { status: 400 });
    const prompt = `You are a senior YouTube Shorts strategist and medically careful science communicator for the channel BioInside. Audience: primarily US viewers. Format: engaging vertical 3D transparent-body medical explainers, normally 30–60 seconds. Create exactly four distinct concepts about this topic: "${topic}". Avoid repeating the same angle. Make hooks specific, curiosity-driven, accurate, and non-alarmist. Do not invent medical facts or promise cures. Return ONLY valid JSON, no markdown, in this exact shape: {"ideas":[{"title":"...","angle":"...","hook":"...","outline":"...","visualDirection":"..."}]}. Each outline should be 2–3 concise sentences and visualDirection should describe a clear 3D internal-body visual.`;
    return await callGemini(prompt, apiKey, "ideas");
  }

  if (task === "script") {
    const title = String(input.title || "").trim().slice(0, 300);
    const duration = Number(input.duration);
    if (!title || ![30, 45, 60, 90].includes(duration)) {
      return Response.json({ error: "A title and valid duration are required." }, { status: 400 });
    }
    const prompt = `Write a polished YouTube video voiceover script for the health/science channel BioInside. Video concept: "${title}". Target duration: ${duration} seconds. Audience: US general audience. Style: compelling opening in the first 2 seconds, clear conversational American English, medically responsible, accurate, no sensationalism, no diagnosis, no cure promises. Explain the biological mechanism in an accessible way. Format the output with timestamps, [VOICEOVER], [ON-SCREEN TEXT], and [3D VISUAL] cues. Include a concise ending and a short "FACT-CHECK BEFORE PUBLISHING" section listing medical claims that need reliable sources. Match the duration realistically; do not pad. Output plain text only.`;
    return await callGemini(prompt, apiKey, "script");
  }

  return Response.json({ error: "Unknown generation task." }, { status: 400 });
};

async function callGemini(prompt, apiKey, task) {
  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: task === "ideas" ? 0.85 : 0.65,
          maxOutputTokens: task === "ideas" ? 1800 : 3500
        }
      })
    });
  } catch {
    return Response.json({ error: "Could not reach the Gemini service. Check your connection and try again." }, { status: 502 });
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const status = response.status;
    const message = status === 401 || status === 403
      ? "Gemini rejected the API key. Check that it is valid and enabled."
      : status === 429
        ? "Gemini quota or rate limit reached. Try again later or review your Google AI Studio limits."
        : "Gemini could not complete the request. Please try again.";
    return Response.json({ error: message }, { status: status === 429 ? 429 : 502 });
  }

  const text = (data.candidates?.[0]?.content?.parts || [])
    .map(part => part.text || "")
    .join("\n")
    .trim();

  if (!text) return Response.json({ error: "Gemini returned no text. Please try again." }, { status: 502 });
  return Response.json({ text });
}
