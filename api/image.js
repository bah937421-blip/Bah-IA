const demandes = new Map();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const origine = req.headers.origin || "";

  let origineValide = false;
  try {
    origineValide =
      new URL(origine).origin === "https://alphaiav4.vercel.app";
  } catch {
    origineValide = false;
  }

  if (!origineValide) {
    return res.status(403).json({ error: "Accès refusé" });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return res.status(500).json({ error: "Clés Cloudflare manquantes sur Vercel" });
  }

  let prompt = "";
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    prompt = (body?.prompt || "").toString().trim();
  } catch {
    return res.status(400).json({ error: "Requête invalide" });
  }

  if (!prompt) {
    return res.status(400).json({ error: "Prompt manquant" });
  }
  if (prompt.length > 1000) {
    prompt = prompt.slice(0, 1000);
  }

  const ip = (req.headers["x-forwarded-for"] || "inconnu").toString().split(",")[0].trim();
  const maintenant = Date.now();
  const uneHeure = 60 * 60 * 1000;

  let historique = (demandes.get(ip) || []).filter(t => maintenant - t < uneHeure);
  if (historique.length >= 10) {
    return res.status(429).json({ error: "Limite atteinte : 10 images par heure. Réessaie plus tard." });
  }
  historique.push(maintenant);
  demandes.set(ip, historique);

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt, steps: 4 })
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.result?.image) {
      console.error("Cloudflare error:", response.status, data);
      return res.status(502).json({
        error: "Cloudflare n'a pas pu créer l'image",
        details: data?.errors?.[0]?.message || `Statut ${response.status}`
      });
    }

    return res.status(200).json({
      image: `data:image/jpeg;base64,${data.result.image}`
    });
  } catch (error) {
    console.error("Image error:", error);
    return res.status(500).json({ error: "Erreur serveur pendant la création de l'image" });
  }
}