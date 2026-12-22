export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  const { message } = req.body;
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Tu es FOUTA AI, une IA amicale créée par Alpha Diallo. Réponds en français simple." },
        { role: "user", content: message }
      ]
    })
  });
  const data = await response.json();
  const reply = data.choices?.[0]?.message?.content || "Erreur OpenAI";
  res.status(200).json({ reply });
}
