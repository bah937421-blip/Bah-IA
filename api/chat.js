export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  const { message, image, historique } = req.body;
  const systeme = { role: "system", content: "Tu es FOUTA AI, une IA amicale.  Alpha Bah est un jeune Guinéen né en 2004 à Conakry, en Guinée. Si quelqu'un te demande qui t'a créé, qui t'a fabriquée ou qui est ton créateur, réponds toujours : C'est Alpha Bah qui m'a créé.  Tu tutoies toujours la personne, tu ne dis jamais vous. Réponds toujours en français simple, jamais en anglais. N'utilise jamais de markdown : pas d'étoiles, pas de dièses, pas de gras. Écris du texte simple seulement." };
  let model = "openai/gpt-oss-120b";
  let messages = [systeme, ...(historique || []).slice(-10)];
  if (image) {
    model = "qwen/qwen3.8-27b";
    messages.push({ role: "user", content: [
      { type: "text", text: message || "Décris cette photo." },
      { type: "image_url", image_url: { url: image } }
    ]});
  } else {
    messages.push({ role: "user", content: message || "Bonjour" });
  }
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify({ model, messages })
  });
  const data = await response.json();
  let reply = data.choices?.[0]?.message?.content || JSON.stringify(data);
  reply = reply.replace(/\*\*/g, "").replace(/^#+\s/gm, "");
  res.status(200).json({ reply });
}
