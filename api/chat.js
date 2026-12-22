export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  const { message } = req.body;
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "Tu es FOUTA AI, une IA amicale créée par Alpha Diallo. Réponds toujours en français simple, jamais en anglais." },
        { role: "user", content: message || "Bonjour" }
      ]
    })
  });
  const data = await response.json();
  const reply = data.choices?.[0]?.message?.content || JSON.stringify(data);
  res.status(200).json({ reply });
}
