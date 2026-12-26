import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { HUB_DATA } from "./datos.js";

const firebaseConfig = {
  apiKey: "AIzaSyDazL42wWOMDSAmJHOPXP1rF1TzravMot4",
  authDomain: "uni-1er-cc.firebaseapp.com",
  projectId: "uni-1er-cc",
  storageBucket: "uni-1er-cc.firebasestorage.app",
  messagingSenderId: "330833288598",
  appId: "1:330833288598:web:bef44e5d4e6f7bb70311b7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let currentUser = null;

// Tema oscuro por defecto
const htmlEl = document.documentElement;
const themeBtn = document.getElementById("themeBtn");
const savedTheme = localStorage.getItem("hub_theme") || "dark";
setTheme(savedTheme);

function setTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  localStorage.setItem("hub_theme", theme);
  themeBtn.textContent = theme === "dark" ? "Claro" : "Oscuro";
}
themeBtn.addEventListener("click", () => {
  setTheme(htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

// Pestañas
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Moderador Auth
const modBtn = document.getElementById("modBtn");
const modDialog = document.getElementById("modDialog");
const modLoginForm = document.getElementById("modLoginForm");

modBtn.addEventListener("click", async () => {
  if (currentUser) {
    await signOut(auth);
  } else {
    modDialog.showModal();
  }
});
document.getElementById("closeModDialog").addEventListener("click", () => modDialog.close());

modLoginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("modEmail").value.trim();
  const pass = document.getElementById("modPass").value;
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    modDialog.close();
    modLoginForm.reset();
  } catch (err) {
    alert("Error de acceso: " + err.message);
  }
});

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  modBtn.textContent = user ? "Salir (Mod)" : "Moderador";
  renderLists();
});

// Estado local de colecciones
let tareasDocs = [];
let bandaDocs = [];

function subscribeCollection(name, targetSetter) {
  const q = query(collection(db, name), orderBy("createdAt", "desc"));
  onSnapshot(q, (snap) => {
    targetSetter(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    renderLists();
  });
}

subscribeCollection("tareas", (rows) => { tareasDocs = rows; });
subscribeCollection("banda", (rows) => { bandaDocs = rows; });

// Formularios públicos
document.getElementById("tareaForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  await addDoc(collection(db, "tareas"), {
    materia: String(f.get("materia")).trim(),
    entrega: String(f.get("entrega")).trim(),
    titulo: String(f.get("titulo")).trim(),
    detalle: String(f.get("detalle") || "").trim(),
    createdAt: serverTimestamp()
  });
  e.target.reset();
});

document.getElementById("bandaForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  await addDoc(collection(db, "banda"), {
    nombre: String(f.get("nombre")).trim(),
    tema: String(f.get("tema")).trim(),
    contacto: String(f.get("contacto")).trim(),
    nota: String(f.get("nota") || "").trim(),
    createdAt: serverTimestamp()
  });
  e.target.reset();
});

function renderCard(colName, item, lines, editField) {
  const card = document.createElement("article");
  card.className = "card stack";

  const head = document.createElement("div");
  head.className = "item-head";
  const title = document.createElement("strong");
  title.textContent = lines[0];
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = lines[1] || "";
  head.append(title, badge);
  card.appendChild(head);

  lines.slice(2).forEach((txt) => {
    if (!txt) return;
    const p = document.createElement("p");
    p.className = "subtitle";
    p.textContent = txt;
    card.appendChild(p);
  });

  if (currentUser) {
    const controls = document.createElement("div");
    controls.className = "actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn btn-ghost";
    editBtn.textContent = "Editar";
    editBtn.addEventListener("click", async () => {
      const nextVal = prompt("Nuevo valor:", item[editField] || "");
      if (nextVal !== null && nextVal.trim()) {
        await updateDoc(doc(db, colName, item.id), { [editField]: nextVal.trim() });
      }
    });

    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "Borrar";
    delBtn.addEventListener("click", async () => {
      if (confirm("¿Eliminar este registro?")) {
        await deleteDoc(doc(db, colName, item.id));
      }
    });

    controls.append(editBtn, delBtn);
    card.appendChild(controls);
  }
  return card;
}

function renderLists() {
  const tareasEl = document.getElementById("tareasList");
  tareasEl.innerHTML = "";
  tareasDocs.forEach((t) => {
    tareasEl.appendChild(renderCard("tareas", t, [t.titulo, `${t.materia} · ${t.entrega}`, t.detalle], "titulo"));
  });

  const bandaEl = document.getElementById("bandaList");
  bandaEl.innerHTML = "";
  bandaDocs.forEach((b) => {
    bandaEl.appendChild(renderCard("banda", b, [b.nombre, b.tema, `${b.contacto} — ${b.nota || ""}`], "nota"));
  });
}

// Datos estáticos / placeholders
const datosContainer = document.getElementById("datosContainer");
datosContainer.innerHTML = `
  <div class="card stack">
    <h2>Horario y calendario (placeholders)</h2>
    <p class="subtitle">${HUB_DATA.horario.map((h) => `${h.dia}: ${h.bloque} (${h.aula})`).join(" · ")}</p>
    <p class="subtitle">${HUB_DATA.calendario.map((c) => `${c.fecha}: ${c.evento}`).join(" · ")}</p>
    <p class="subtitle">${HUB_DATA.notas}</p>
  </div>
  <div class="card stack">
    <h3>Salvavidas UAEH</h3>
    <div class="actions">
      ${HUB_DATA.salvavidas.map((s) => `<a class="btn btn-ghost" href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`).join("")}
    </div>
  </div>
`;

// Calculadora
const rubrosContainer = document.getElementById("rubrosContainer");
function addRubro(peso = 50, calif = 0) {
  const row = document.createElement("div");
  row.className = "grid-2";
  row.innerHTML = `
    <input type="number" class="peso" min="0" max="100" value="${peso}" placeholder="Peso %" />
    <input type="number" class="calif" min="0" max="10" step="0.1" value="${calif}" placeholder="Calif (0-10)" />
  `;
  rubrosContainer.appendChild(row);
}
addRubro(50, 8.5);
addRubro(50, 9.0);

document.getElementById("addRubroBtn").addEventListener("click", () => addRubro(0, 0));
document.getElementById("calcForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const rows = [...rubrosContainer.querySelectorAll(".grid-2")];
  let totalPeso = 0;
  let suma = 0;
  rows.forEach((r) => {
    const p = Number(r.querySelector(".peso").value) || 0;
    const c = Number(r.querySelector(".calif").value) || 0;
    totalPeso += p;
    suma += p * c;
  });
  const res = totalPeso > 0 ? (suma / totalPeso).toFixed(2) : "0.00";
  document.getElementById("calcResult").textContent = `Promedio ponderado: ${res} (Peso total: ${totalPeso}%)`;
});

// Service Worker
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}