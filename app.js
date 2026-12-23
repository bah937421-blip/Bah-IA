const discussion = document.getElementById("discussion");
const msg = document.getElementById("msg");
const envoyer = document.getElementById("envoyer");
const nouveau = document.getElementById("nouveau");
let historique = [];

function ajouter(texte, classe) {
  const div = document.createElement("div");
  div.className = "msg " + classe;
  div.textContent = texte;
  discussion.appendChild(div);
  discussion.scrollTop = discussion.scrollHeight;
  return div;
}

async function envoyerMessage() {
  const texte = msg.value.trim();
  if (!texte) return;
  msg.value = "";
  ajouter(texte, "moi");
  historique.push({ role: "user", content: texte });
  const attente = ajouter("...", "ia");
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: historique, message: texte })
    });
    const data = await r.json();
    const reponse = data.reponse || data.reply || data.message || data.texte || "Je n'ai pas pu répondre.";
    attente.textContent = reponse;
    historique.push({ role: "assistant", content: reponse });
  } catch (e) {
    attente.textContent = "Erreur de connexion, réessaie.";
  }
  discussion.scrollTop = discussion.scrollHeight;
}

envoyer.onclick = envoyerMessage;
msg.addEventListener("keydown", e => {
  if (e.key === "Enter") envoyerMessage();
});
nouveau.onclick = () => {
  historique = [];
  discussion.innerHTML = "";
};
