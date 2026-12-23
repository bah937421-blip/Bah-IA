const chat = document.getElementById("chat");
const input = document.getElementById("msg");
const sendBtn = document.getElementById("send");
const fileInput = document.getElementById("file");
const photoBtn = document.getElementById("photoBtn");
const preview = document.getElementById("preview");
const previewImg = document.getElementById("previewImg");
let photoBase64 = null;

function addMsg(text, who) {
  const w = document.getElementById("welcome");
  if (w) w.remove();
  const d = document.createElement("div");
  d.className = "msg " + who;
  d.textContent = text;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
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
    const max = 512;
    let w = img.width, h = img.height;
    if (w > h && w > max) { h = h * max / w; w = max; }
    if (h >= w && h > max) { w = w * max / h; h = max; }
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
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
  input.placeholder = "Écris ton message...";
};

async function send() {
  const text = input.value.trim();

  if (photoBase64) {
    const demande = text || "nettoie cette photo, qualité propre";
    addImage(photoBase64, "me");
    addMsg(demande, "me");
    input.value = "";
    const photo = photoBase64;
    photoBase64 = null;
    preview.style.display = "none";
    fileInput.value = "";
    const wait = addMsg("Je modifie ta photo... ⏳ 20 secondes", "ai");
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: demande, image: photo })
      });
      const data = await r.json();
      wait.remove();
      if (data.image) addImage(data.image, "ai");
      else addMsg(data.error || "Erreur photo, réessaie", "ai");
    } catch (e) {
      wait.textContent = "Erreur de connexion, réessaie";
    }
    return;
  }

  if (!text) return;
  addMsg(text, "me");
  input.value = "";
  const wait = addMsg("Je réfléchis... ⏳", "ai");
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await r.json();
    wait.textContent = data.reply || data.error || "Erreur, réessaie";
  } catch (e) {
    wait.textContent = "Erreur de connexion, réessaie";
  }
  chat.scrollTop = chat.scrollHeight;
}

sendBtn.onclick = send;
input.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
document.querySelectorAll(".chip").forEach(c => {
  c.onclick = () => { input.value = c.textContent; send(); };
});
