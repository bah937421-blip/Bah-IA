export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  const { message, image } = req.body || {};

  if (image) {
    try {
      const demande = message || "nettoie cette photo, qualité propre";
      let promptEN = demande;
      try {
        const trad = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            messages: [
              { role: "system", content: "Translate the user photo edit request into a short English editing instruction. Reply with only the instruction, nothing else." },
              { role: "user", content: demande }
            ]
          })
        });
        const td = await trad.json();
        const t = td?.choices?.[0]?.message?.content;
        if (t) promptEN = t;
      } catch (e) {}

      const form = new FormData();
      form.append("prompt", "Edit image 0: " + promptEN + ". Keep the exact same person, same face, same identity, same pose. Photorealistic, clean, sharp, high quality photo.");
      form.append("width", "768");
      form.append("height", "1024");
      const buf = Buffer.from(image, "base64");
      form.append("input_image_0", new Blob([buf], { type: "image/jpeg" }), "photo.jpg");

      const cf = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}` },
        body: form
      });

      const type = cf.headers.get("content-type") || "";
      if (!cf.ok) {
        const txt = await cf.text();
        return res.status(500).json({ error: "Cloudflare " + cf.status + " : " + txt.slice(0, 200) });
      }
      if (type.includes("application/json")) {
        const data = await cf.json();
        const img = data?.result?.image;
        if (img) return res.status(200).json({ image: img });
        return res.status(500).json({ error: "Réponse bizarre : " + JSON.stringify(data).slice(0, 200) });
      }
      const out = Buffer.from(await cf.arrayBuffer());
      return res.status(200).json({ image: out.toString("base64") });
    } catch (e) {
      return res.status(500).json({ error: "Erreur photo : " + e.message });
    }
  }

  if (!message) return res.status(400).json({ error: "Message manquant" });
  const messages = [
    { role: "system", content: "Tu es FOUTA AI, assistant intelligent créé par Alpha Diallo à Thiès, Sénégal. Réponds en français simple, clair, sans markdown, sans étoiles, sans #. Sois utile, direct. Si on te demande qui t'a créé, dis Alpha Diallo." },
    { role: "user", content: message }
  ];

  try {
    const cf = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.CF_API_TOKEN}` },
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
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({ model: "openai/gpt-oss-120b", messages })
      });
      const groqData = await groq.json();
      const groqReply = groqData?.choices?.[0]?.message?.content;
      if (groq.ok && groqReply) return res.status(200).json({ reply: groqReply });
    } catch (e2) {}
    return res.status(500).json({ error: "Erreur serveur, réessaie" });
  }
}
