
const chat = document.getElementById("chat");
const input = document.getElementById("msg");
const sendBtn = document.getElementById("send");
const fileInput = document.getElementById("file");
const photoBtn = document.getElementById("photoBtn");
const preview = document.getElementById("preview");
const previewImg = document.getElementById("previewImg");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const historyList = document.getElementById("historyList");

let photoBase64 = null;
let convs = JSON.parse(localStorage.getItem("fouta_convs") || "[]");
let currentId = null;

function saveConvs() {
  localStorage.setItem("fouta_convs", JSON.stringify(convs));
}

function renderHistory() {
  historyList.innerHTML = "";

  if (!convs.length) {
    historyList.innerHTML = "<div style='color:#999;font-size:14px;padding:8px 12px'>Aucune conversation</div>";
    return;
  }

  convs.forEach(c => {
    const d = document.createElement("div");
    d.className = "histItem";

    const s = document.createElement("span");
    s.textContent = c.title;

    const del = document.createElement("button");
    del.textContent = "🗑";

    del.onclick = e => {
      e.stopPropagation();
      convs = convs.filter(x => x.id !== c.id);
      saveConvs();
      renderHistory();

      if (currentId === c.id) newChat();
    };

    d.onclick = () => {
      loadConv(c.id);
      closeSidebar();
    };

    d.appendChild(s);
    d.appendChild(del);
    historyList.appendChild(d);
  });
}

function record(text, who, image = null) {
  if (!currentId) {
    currentId = Date.now();
    convs.unshift({
     
            id: currentId,
      title: text ? text.slice(0, 40) : "Photo",
      messages: []
     
    });
  }

  const c = convs.find(x => x.id === currentId);

  if (c) {
    c.messages.push({ text, who, image  });
    saveConvs();
    renderHistory();
  }
}

function loadConv(id) {
  const c = convs.find(x => x.id === id);
  if (!c) return;

  currentId = id;
  chat.innerHTML = "";

  c.messages.forEach(m => addMsg(m.text, m.who, false, m.image));
}

function newChat() {
  currentId = null;
  chat.innerHTML = "<div class='welcome' id='welcome'><h2>Comment puis-je vous aider ?</h2></div>";
  closeSidebar();
}

function openSidebar() {
  sidebar.classList.add("open");
  overlay.style.display = "block";
}

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.style.display = "none";
}

document.getElementById("menuBtn").onclick = openSidebar;
overlay.onclick = closeSidebar;
document.getElementById("newChatBtn").onclick = newChat;
document.getElementById("newChatTop").onclick = newChat;

function addMsg(text, who, save = true, image = null) {
  const w = document.getElementById("welcome");
  if (w) w.remove();

  const d = document.createElement("div");
  d.className = "msg " + who;
    if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.className = "msg-img";
    d.appendChild(img);
  }
  if (text) {
    const s = document.createElement("div");
    s.textContent = text;
    d.appendChild(s);
  }

  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;

  if (save) record(text, who, image);

  return d;
}

function addImage(base64, who) {
  const w = document.getElementById("welcome");
  if (w) w.remove();

  const d = document.createElement("div");
  d.className = "msg " + who;

  const img = document.createElement("img");
  img.src = "data:image/png;base64," + base64;
  d.appendChild(img);
record("", who, img.src);

  if (who === "ai") {
    const a = document.createElement("a");
    a.href = img.src;
    a.download = "fouta-ai-photo.png";
    a.textContent = "⬇ Télécharger la photo";
    a.style.cssText = "display:block;margin-top:8px;color:#111;font-weight:bold;font-size:14px";
    d.appendChild(a);
  }

  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
}

photoBtn.onclick = () => fileInput.click();

fileInput.onchange = () => {
  const file = fileInput.files[0];
  if (!file) return;

  const img = new Image();

  img.onload = () => {
    const max = 500;
    let w = img.width;
    let h = img.height;

    if (w > h && w > max) {
      h = h * max / w;
      w = max;
    }

    if (h >= w && h > max) {
      w = w * max / h;
      h = max;
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;

    canvas.getContext("2d").drawImage(img, 0, 0, w, h);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    photoBase64 = dataUrl.split(",")[1];

    previewImg.src = dataUrl;
    preview.style.display = "block";

    input.placeholder = "Dis-moi quoi faire : nettoie, mets un boubou...";
    input.focus();
  };

  img.src = URL.createObjectURL(file);
};

document.getElementById("removePhoto").onclick = () => {
  photoBase64 = null;
  preview.style.display = "none";
  fileInput.value = "";
  input.placeholder = "Pose une question";
};

document.getElementById("micBtn").onclick = () => {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!Rec) {
    alert("La voix marche sur Chrome Boss");
    return;
  }

  const rec = new Rec();
  rec.lang = "fr-FR";

  input.placeholder = "Parle maintenant 🎤";

  rec.onresult = e => {
    input.value = e.results[0][0].transcript;
    input.placeholder = "Pose une question";
    send();
  };

  rec.onerror = () => {
    input.placeholder = "Pose une question";
  };

  rec.start();
};

async function send() {
  const text = input.value.trim();

  // ENVOI D'UNE PHOTO
  if (photoBase64) {
    const demande = text || "nettoie cette photo, qualité propre";

    addImage(photoBase64, "me");
    addMsg(demande, "me");

    input.value = "";

    const photo = photoBase64;
    photoBase64 = null;

    preview.style.display = "none";
    fileInput.value = "";
    input.placeholder = "Pose une question";

    const wait = addMsg("Je modifie ta photo... ⏳", "ai", false);

    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: demande,
          image: photo
        })
      });

      const data = await r.json();
      wait.remove();

      if (data.image) {
        addImage(data.image, "ai");
        record("📸 Photo modifiée", "ai");
      } else {
        addMsg(data.error || "Erreur photo, réessaie", "ai");
      }

    } catch (e) {
      wait.textContent = "Erreur de connexion, réessaie";
    }

    return;
  }

  //   // CREATION IMAGE
  if (/(crée|cree|dessine|génère|genere|fais|fabrique).*(image|photo|dessin|sticker|illustration)|^dessine|^image de/i.test(text)) {
    addMsg(text, "me");
    input.value = "";
    const wait = addMsg("Je crée ton image... 🎨", "ai", false);
    try {
      const r = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text })
      });
      const data = await r.json();
      wait.remove();
      if (data.image) {
        addImage(data.image.split(",")[1], "ai");
        record("🎨 Image créée", "ai");
      } else {
        addMsg(data.error || "Erreur image, réessaie", "ai");
      }
    } catch (e) {
      wait.remove();
      addMsg("Erreur de connexion, réessaie", "ai");
    }
    return;
  }
 // MESSAGE TEXTE
  if (!text) return;

  addMsg(text, "me");
  input.value = "";

  // RÉCUPÉRATION DE L'HISTORIQUE DE CETTE CONVERSATION
  const currentConv = convs.find(c => c.id === currentId);

  const history = currentConv
    ? currentConv.messages
        .filter(m => m && typeof m.text === "string")
        .slice(-24)
        .map(m => ({
          text: m.text,
          who: m.who
        }))
    : [];

  const wait = addMsg("●●●", "ai", false);

  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        history: history
      })
    });

    const data = await r.json();

    const reply = data.reply || data.error || "Erreur, réessaie";

    wait.textContent = reply;
    record(reply, "ai");

  } catch (e) {
    wait.textContent = "Erreur de connexion, réessaie";
  }

  chat.scrollTop = chat.scrollHeight;
}

sendBtn.onclick = send;

input.addEventListener("keydown", e => {
  if (e.key === "Enter") send();
});

document.querySelectorAll(".chip").forEach(c => {
  c.onclick = () => {
    if (c.textContent.includes("photo")) {
      fileInput.click();
      return;
    }

    input.value = c.textContent;
    send();
  };
});

renderHistory();
