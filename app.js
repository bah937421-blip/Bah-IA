const discussion = document.getElementById("discussion");
const msg = document.getElementById("msg");
const envoyer = document.getElementById("envoyer");
const nouveau = document.getElementById("nouveau");
const sidebar = document.getElementById("sidebar");
const fond = document.getElementById("fond");
const plusMenu = document.getElementById("plusMenu");
const historiqueDiv = document.getElementById("historique");
let historique = [];
let nom = localStorage.getItem("nom") || "Boss";

document.getElementById("menuBtn").onclick = () => {
  sidebar.classList.add("ouvert");
  fond.style.display = "block";
};
fond.onclick = () => {
  sidebar.classList.remove("ouvert");
  fond.style.display = "none";
};

const chatBtn = document.getElementById("chatBtn");
const workBtn = document.getElementById("workBtn");
chatBtn.onclick = () => {
  chatBtn.classList.add("actif");
  workBtn.classList.remove("actif");
};

document.getElementById("plusBtn").onclick = () => {
  plusMenu.style.display = plusMenu.style.display === "block" ? "none" : "block";
};
["photo", "camera", "fichier"].forEach(id => {
  document.getElementById(id).onchange = e => {
    plusMenu.style.display = "none";
    if (e.target.files[0]) {
      ajouter("📎 " + e.target.files[0].name, "moi");
      ajouter("J'ai reçu ton fichier, " + nom + ".", "ia");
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

async function demanderIA(texte) {
  const r = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: historique, message: texte })
  });
  const data = await r.json();
  return data.reponse || data.reply || data.message || data.texte || "Je n'ai pas pu répondre.";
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
    const reponse = await demanderIA(texte);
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

// Micro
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
  if (!SR) { alert("Essaie avec Chrome pour le micro."); return; }
  zoneTexte.style.display = "none";
  voixBar.style.display = "flex";
  animation = setInterval(() => {
    ondes.textContent = Array.from({ length: 30 }, () =>
      "•|".charAt(Math.floor(Math.random() * 2))).join("");
  }, 150);
  reco = new SR();
  reco.lang = "fr-FR";
  reco.onresult = e => { msg.value = e.results[0][0].transcript; fermerVoix(); };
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

// Panneau du menu
const panneau = document.createElement("div");
panneau.style.cssText = "position:fixed;inset:0;background:#fff;z-index:30;padding:20px;overflow-y:auto;display:none";
document.body.appendChild(panneau);
function ouvrir(titre, contenu) {
  sidebar.classList.remove("ouvert");
  fond.style.display = "none";
  const nuit = document.body.classList.contains("nuit");
  panneau.style.background = nuit ? "#212121" : "#fff";
  panneau.style.color = nuit ? "#ececec" : "#111";
  panneau.innerHTML = "<button id='retour' style='border:0;background:#f0f0f0;width:44px;height:44px;border-radius:50%;font-size:20px'>←</button><h2>" + titre + "</h2>" + contenu;
  panneau.style.display = "block";
  document.getElementById("retour").onclick = () => panneau.style.display = "none";
}

sidebar.querySelectorAll("p").forEach(p => {
  p.onclick = () => {
    const t = p.textContent;
    if (t.includes("Images")) {
      ouvrir("🖼️ Images",
        "<p>Écris ce que tu veux voir :</p>" +
        "<input id='promptImg' placeholder='Ex : un lion' style='width:100%;padding:14px;border-radius:14px;border:1px solid #ddd;font-size:16px'>" +
        "<button id='creerImg' style='width:100%;padding:14px;margin-top:12px;border:0;border-radius:999px;background:#111;color:#fff;font-size:16px'>Créer l'image</button>" +
        "<div id='resultatImg' style='margin-top:16px'></div>");
      document.getElementById("creerImg").onclick = () => {
        const texte = document.getElementById("promptImg").value.trim();
        if (!texte) return;
        document.getElementById("resultatImg").innerHTML =
          "<p>Je dessine...</p><img style='width:100%;border-radius:20px' src='https://image.pollinations.ai/prompt/" +
          encodeURIComponent(texte) + "?width=1024&height=1024'>";
      };
    }
    if (t.includes("Bibliothèque")) {
      ouvrir("📚 Bibliothèque", "<p>" + (historiqueDiv.innerText || "Aucune conversation.") + "</p>");
    }
    if (t.includes("Personnaliser")) {
      ouvrir("⚙️ Personnaliser",
        "<p>Ton nom :</p>" +
        "<input id='nomInput' value='" + nom + "' style='width:100%;padding:14px;border-radius:14px;border:1px solid #ddd;font-size:16px'>" +
        "<button id='sauver' style='width:100%;padding:14px;margin-top:16px;border:0;border-radius:999px;background:#111;color:#fff;font-size:16px'>Enregistrer</button>");
      document.getElementById("sauver").onclick = () => {
        nom = document.getElementById("nomInput").value.trim() || "Boss";
        localStorage.setItem("nom", nom);
        panneau.style.display = "none";
        ajouter("D'accord, je t'appelle " + nom + " maintenant !", "ia");
      };
    }
    if (t.includes("Projets")) {
      let projets = JSON.parse(localStorage.getItem("projets") || "[]");
      ouvrir("📁 Projets",
        "<input id='projetInput' placeholder='Nom du projet' style='width:100%;padding:14px;border-radius:14px;border:1px solid #ddd;font-size:16px'>" +
        "<button id='ajouterProjet' style='width:100%;padding:14px;margin-top:12px;border:0;border-radius:999px;background:#111;color:#fff;font-size:16px'>+ Nouveau projet</button>" +
        "<div id='listeProjets'>" + projets.map(x => "<p>📁 " + x + "</p>").join("") + "</div>");
      document.getElementById("ajouterProjet").onclick = () => {
        const v = document.getElementById("projetInput").value.trim();
        if (!v) return;
        projets.push(v);
        localStorage.setItem("projets", JSON.stringify(projets));
        document.getElementById("listeProjets").innerHTML = projets.map(x => "<p>📁 " + x + "</p>").join("");
        document.getElementById("projetInput").value = "";
      };
    }
    if (t.includes("Plus")) alert("✦ FOUTA Plus\n\nBientôt disponible, " + nom + " !");
  };
});

// Voix qui parle
let voixActive = localStorage.getItem("voix") === "oui";
const boutonVoix = document.createElement("button");
boutonVoix.textContent = voixActive ? "🔊" : "🔇";
boutonVoix.style.cssText = "position:fixed;top:14px;right:64px;width:44px;height:44px;border-radius:50%;border:0;background:#f0f0f0;font-size:20px;z-index:20";
document.body.appendChild(boutonVoix);
function parler(texte) {
  if (!voixActive) return;
  speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(texte);
  phrase.lang = "fr-FR";
  const v = speechSynthesis.getVoices().find(x => x.lang.startsWith("fr"));
  if (v) phrase.voice = v;
  speechSynthesis.speak(phrase);
}
boutonVoix.onclick = () => {
  voixActive = !voixActive;
  localStorage.setItem("voix", voixActive ? "oui" : "non");
  boutonVoix.textContent = voixActive ? "🔊" : "🔇";
  if (voixActive) parler("Salut " + nom + ", maintenant je peux parler !");
  else speechSynthesis.cancel();
};
const dejaDit = new Set();
new MutationObserver(() => {
  discussion.querySelectorAll(".msg.ia").forEach(m => {
    const texte = m.textContent.trim();
    if (texte && texte !== "..." && !dejaDit.has(m)) {
      dejaDit.add(m);
      parler(texte);
    }
  });
}).observe(discussion, { childList: true, subtree: true, characterData: true });

// Demander le nom la première fois
if (!localStorage.getItem("nom")) {
  setTimeout(() => {
    const reponse = prompt("Salut ! Moi c'est FOUTA AI. Comment tu t'appelles ?");
    if (reponse && reponse.trim()) {
      nom = reponse.trim();
      localStorage.setItem("nom", nom);
      ajouter("Enchanté " + nom + " ! Comment je peux t'aider ?", "ia");
    }
  }, 800);
}

// Mode nuit
const styleNuit = document.createElement("style");
styleNuit.textContent =
  "body.nuit{background:#212121!important;color:#ececec!important}" +
  "body.nuit #sidebar{background:#171717!important;color:#ececec!important}" +
  "body.nuit #plusMenu{background:#2f2f2f!important;color:#ececec!important}" +
  "body.nuit #plusMenu label{color:#ececec!important}" +
  "body.nuit .msg.moi{background:#2f2f2f!important;color:#ececec!important}" +
  "body.nuit .msg.ia{color:#ececec!important}" +
  "body.nuit #zoneTexte{background:#2f2f2f!important}" +
  "body.nuit #msg{background:transparent!important;color:#ececec!important}" +
  "body.nuit #voixBar{background:#2f2f2f!important;color:#ececec!important}" +
  "body.nuit #chatBtn,body.nuit #workBtn{color:#ececec!important}" +
  "body.nuit #chatBtn.actif,body.nuit #workBtn.actif{background:#2f2f2f!important;color:#fff!important}" +
  "body.nuit input,body.nuit textarea{background:#2f2f2f!important;color:#ececec!important}";
document.head.appendChild(styleNuit);
const boutonNuit = document.createElement("button");
boutonNuit.style.cssText = "position:fixed;top:14px;right:116px;width:44px;height:44px;border-radius:50%;border:0;background:#f0f0f0;font-size:20px;z-index:20";
document.body.appendChild(boutonNuit);
function appliquerNuit(actif) {
  document.body.classList.toggle("nuit", actif);
  boutonNuit.textContent = actif ? "☀️" : "🌙";
  boutonNuit.style.background = actif ? "#2f2f2f" : "#f0f0f0";
  localStorage.setItem("nuit", actif ? "oui" : "non");
}
boutonNuit.onclick = () => appliquerNuit(!document.body.classList.contains("nuit"));
appliquerNuit(localStorage.getItem("nuit") === "oui");

// Page Work
const pageWork = document.createElement("div");
pageWork.style.cssText = "position:fixed;inset:0;background:#fff;z-index:30;padding:20px;overflow-y:auto;display:none";
document.body.appendChild(pageWork);
let typeWork = "📄 Document";
const typesWork = [
  ["📄 Document", "Écris un document complet et officiel sur : "],
  ["📊 Présentation", "Fais une présentation page par page sur : "],
  ["🌐 Site web", "Écris le code HTML complet d'un site web pour : "],
  ["💼 Business", "Fais un plan de business complet avec les étapes et les prix pour : "],
  ["🎓 École", "Fais un exposé complet avec introduction et conclusion sur : "]
];
workBtn.onclick = () => {
  workBtn.classList.add("actif");
  chatBtn.classList.remove("actif");
  const nuit = document.body.classList.contains("nuit");
  pageWork.style.background = nuit ? "#212121" : "#fff";
  pageWork.style.color = nuit ? "#ececec" : "#111";
  pageWork.innerHTML =
    "<button id='retourWork' style='border:0;background:#f0f0f0;width:44px;height:44px;border-radius:50%;font-size:20px'>←</button>" +
    "<h2>✦ FOUTA Work</h2>" +
    "<p>Salut " + nom + ", je travaille pour toi. Choisis :</p>" +
    typesWork.map(t =>
      "<button class='typeWork' data-t='" + t[0] + "' style='display:block;width:100%;text-align:left;padding:16px;margin:8px 0;border:1px solid #ddd;border-radius:16px;background:transparent;font-size:17px;color:inherit'>" + t[0] + "</button>"
    ).join("") +
    "<textarea id='sujetWork' placeholder='Ex : vendre des chaussures à Thiès' style='width:100%;height:110px;padding:14px;border-radius:16px;border:1px solid #ddd;font-size:16px;margin-top:12px'></textarea>" +
    "<button id='lancerWork' style='width:100%;padding:16px;margin-top:12px;border:0;border-radius:999px;background:#111;color:#fff;font-size:17px'>✦ Lancer le travail</button>" +
    "<div id='resultatWork' style='margin-top:20px;white-space:pre-wrap;line-height:1.6'></div>";
  pageWork.style.display = "block";
  document.getElementById("retourWork").onclick = () => {
    pageWork.style.display = "none";
    chatBtn.click();
  };
  document.querySelectorAll(".typeWork").forEach(b => {
    b.onclick = () => {
      typeWork = b.dataset.t;
      document.querySelectorAll(".typeWork").forEach(x => x.style.border = "1px solid #ddd");
      b.style.border = "2px solid #0b57d0";
    };
  });
  document.getElementById("lancerWork").onclick = async () => {
    const sujet = document.getElementById("sujetWork").value.trim();
    if (!sujet) { alert("Écris d'abord ton travail, " + nom); return; }
    const zone = document.getElementById("resultatWork");
    zone.textContent = "✦ Je travaille... attends un peu";
    const consigne = typesWork.find(t => t[0] === typeWork)[1];
    try {
      const texte = await demanderIA(consigne + sujet);
      zone.innerHTML = "";
      const p = document.createElement("div");
      p.textContent = texte;
      zone.appendChild(p);
      const copier = document.createElement("button");
      copier.textContent = "📋 Copier le résultat";
      copier.style.cssText = "width:100%;padding:14px;margin-top:16px;border:0;border-radius:999px;background:#0b57d0;color:#fff;font-size:16px";
      copier.onclick = () => {
        navigator.clipboard.writeText(texte);
        copier.textContent = "✅ Copié !";
      };
      zone.appendChild(copier);
    } catch (e) {
      zone.textContent = "Erreur de connexion, réessaie.";
    }
  };
};
