const discussion = document.getElementById("discussion");
const msg = document.getElementById("msg");
const envoyer = document.getElementById("envoyer");
const nouveau = document.getElementById("nouveau");
const sidebar = document.getElementById("sidebar");
const fond = document.getElementById("fond");
const plusMenu = document.getElementById("plusMenu");
const historiqueDiv = document.getElementById("historique");
let historique = [];

// Menu ☰
document.getElementById("menuBtn").onclick = () => {
  sidebar.classList.add("ouvert");
  fond.style.display = "block";
};
fond.onclick = () => {
  sidebar.classList.remove("ouvert");
  fond.style.display = "none";
};

// Chat / Work
const chatBtn = document.getElementById("chatBtn");
const workBtn = document.getElementById("workBtn");
chatBtn.onclick = () => {
  chatBtn.classList.add("actif");
  workBtn.classList.remove("actif");
};
workBtn.onclick = () => {
  workBtn.classList.add("actif");
  chatBtn.classList.remove("actif");
  alert("✦ FOUTA Work\n\nBientôt disponible, Boss !");
  chatBtn.click();
};

// Bouton +
document.getElementById("plusBtn").onclick = () => {
  plusMenu.style.display = plusMenu.style.display === "block" ? "none" : "block";
};
["photo", "camera", "fichier"].forEach(id => {
  document.getElementById(id).onchange = e => {
    plusMenu.style.display = "none";
    if (e.target.files[0]) {
      ajouter("📎 " + e.target.files[0].name, "moi");
      ajouter("J'ai reçu ton fichier, Boss. Bientôt je pourrai le regarder.", "ia");
    }
  };
});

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
  if (historique.length === 0) {
    const p = document.createElement("p");
    p.textContent = texte;
    historiqueDiv.appendChild(p);
  }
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

// Micro 🎤 avec les vagues
const zoneTexte = document.getElementById("zoneTexte");
const voixBar = document.getElementById("voixBar");
const ondes = document.getElementById("ondes");
let reco = null;
let animation = null;

function fermerVoix() {
  voixBar.style.display = "none";
  zoneTexte.style.display = "flex";
  clearInterval(animation);
  if (reco) reco.stop();
}

document.getElementById("micro").onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert("Ton navigateur ne fait pas le micro. Essaie avec Chrome.");
    return;
  }
  zoneTexte.style.display = "none";
  voixBar.style.display = "flex";
  animation = setInterval(() => {
    ondes.textContent = Array.from({length: 30}, () =>
      "•|".charAt(Math.floor(Math.random() * 2))).join("");
  }, 150);
  reco = new SR();
  reco.lang = "fr-FR";
  reco.onresult = e => {
    msg.value = e.results[0][0].transcript;
    fermerVoix();
  };
  reco.onerror = fermerVoix;
  reco.onend = () => {
    voixBar.style.display = "none";
    zoneTexte.style.display = "flex";
    clearInterval(animation);
  };
  reco.start();
};
document.getElementById("annulerVoix").onclick = () => { msg.value = ""; fermerVoix(); };
document.getElementById("stopVoix").onclick = fermerVoix;
