import type { IncomingMessage, ServerResponse } from "http";

type Req = IncomingMessage & { body: { imageBase64?: string; mediaType?: string; temp?: number } };
type Res = ServerResponse & { status(c: number): Res; json(d: unknown): void; end(): void };

export const config = { api: { bodyParser: { sizeLimit: "8mb" } } };

export default async function handler(req: Req, res: Res) {
  if (req.method !== "POST") return res.status(405).end();

  const { imageBase64, mediaType = "image/jpeg", temp } = req.body;
  if (!imageBase64) return res.status(400).json({ error: "missing image" });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "API key not configured" });

  const tempContext = temp !== undefined
    ? `La température extérieure est de ${temp}°C.`
    : "";

  const prompt = `Analyse ce ciel ou nuage photographié. ${tempContext}

Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ni après, avec exactement ces clés :
{
  "nom": "nom scientifique du nuage ou type de ciel en français",
  "famille": "famille et altitude (ex: Nuages convectifs · basse altitude)",
  "emoji": "emoji qui représente ce ciel (☀️ ⛅ ☁️ 🌧️ ⛈️ 🌫️ 🌤️ etc.)",
  "annonce": "ce que ce ciel annonce pour les prochaines heures, en 2-3 phrases concrètes",
  "explication": "pourquoi ce nuage se forme et ce qu'il révèle sur l'atmosphère, en 2-3 phrases fascinantes",
  "anecdote": "une anecdote surprenante ou poétique sur ce type de nuage ou ciel, en 1-2 phrases",
  "conseil": "un conseil pratique d'observation ou de photo pour ce type de ciel, en 1 phrase"
}

Si l'image ne montre pas clairement de ciel ou nuage, adapte ta réponse au contenu visible.`;

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [{
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: imageBase64 },
            },
            { type: "text", text: prompt },
          ],
        }],
      }),
    });

    if (!r.ok) {
      const err = await r.text();
      return res.status(r.status).json({ error: err });
    }

    const d = await r.json();
    const text = d.content?.[0]?.text ?? "{}";

    // Extract JSON even if Claude wraps it in markdown
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    return res.json(parsed);
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
