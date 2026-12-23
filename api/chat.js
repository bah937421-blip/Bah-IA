export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  const { message } = req.body || {};
  if (!message) return res.status(400).json({ error: "Message manquant" });

  const messages = [
    { role: "system", content: "Tu es FOUTA AI, assistant intelligent créé par Alpha Diallo à Thiès, Sénégal. Réponds en français simple, clair, sans markdown, sans étoiles, sans #. Sois utile, direct. Si on te demande qui t'a créé, dis Alpha Diallo." },
    { role: "user", content: message }
  ];

  try {
    const cf = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CF_API_TOKEN}`
      },
      body: JSON.stringify({ model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", messages })
    });
    const cfData = await cf.json();
    const cfReply = cfData?.choices?.[0]?.message?.content;
    if (cf.ok && cfReply) return res.status(200).json({ reply: cfReply });
    throw new Error("Cloudflare indisponible");
  } catch (e) {
    try {
      const groq = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({ model: "openai/gpt-oss-120b", messages })
      });
      const groqData = await groq.json();
      const groqReply = groqData?.choices?.[0]?.message?.content;
      if (groq.ok && groqReply) return res.status(200).json({ reply: groqReply });
    } catch (e2) {}
    return res.status(500).json({ error: "Erreur serveur, réessaie" });
  }
}