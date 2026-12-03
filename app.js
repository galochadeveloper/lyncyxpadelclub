import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ⚠️ PEGA AQUÍ LA CONFIGURACIÓN DE TU PROYECTO FIREBASE:
const firebaseConfig = {
  apiKey: "AIzaSyBVSSxJsD8AU6IkyrA72LiO2YCXqXcW2jI",
  authDomain: "lyncyx-padel.firebaseapp.com",
  projectId: "lyncyx-padel",
  storageBucket: "lyncyx-padel.firebasestorage.app",
  messagingSenderId: "762745811589",
  appId: "1:762745811589:web:77bf7d76c28f48745b2fec",
  measurementId: "G-36SFGLX8S5"
};

const isConfigured = firebaseConfig.apiKey !== "TU_API_KEY";
let db, auth;

if (isConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}

// DATOS DE EJEMPLO (Se muestran mientras conectas Firebase)
const demoData = {
  torneos: [
    {
      title: "Torneo Inauguración Lyncyx",
      badge: "Próximo Fin de Semana · Cat. A/B/C",
      img: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=800&q=80",
      desc: "Welcome pack, premios en material deportivo y trofeos para campeones y subcampeones. ¡Inscríbete por WhatsApp!"
    }
  ],
  noticias: [
    {
      title: "¡Ya disponibles las reservas en Playtomic!",
      badge: "Aviso del Club",
      img: "https://images.unsplash.com/photo-1626224583764-f87db24ac419?auto=format&fit=crop&w=800&q=80",
      desc: "Reserva tu pista en segundos desde la app de Playtomic o escríbenos directamente por WhatsApp."
    }
  ],
  horarios: [
    { dias: "Lunes a Viernes", apertura: "09:00 – 23:30", manana: "12€ / 1h30", tarde: "16€ / 1h30" },
    { dias: "Sábados, Domingos y Festivos", apertura: "09:00 – 22:00", manana: "14€ / 1h30", tarde: "14€ / 1h30" }
  ],
  galeria: [
    { title: "Pistas centrales Lyncyx", img: "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=800&q=80" },
    { title: "Ambiente nocturno", img: "https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80" }
  ]
};

// RENDERIZAR WEB PÚBLICA
async function loadPublicContent() {
  const torneosEl = document.getElementById("torneos-container");
  if (!torneosEl) return; // Estamos en admin.html

  let torneos = demoData.torneos;
  let noticias = demoData.noticias;
  let horarios = demoData.horarios;
  let galeria = demoData.galeria;

  if (isConfigured) {
    const fetchCol = async (name) => {
      const snap = await getDocs(query(collection(db, name), orderBy("createdAt", "desc")));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    };
    const [t, n, h, g] = await Promise.all([
      fetchCol("torneos"), fetchCol("noticias"), fetchCol("horarios"), fetchCol("galeria")
    ]);
    if (t.length) torneos = t;
    if (n.length) noticias = n;
    if (h.length) horarios = h;
    if (g.length) galeria = g;
  }

  torneosEl.innerHTML = torneos.map(item => `
    <article class="card">
      <img src="${item.img || 'logo.png'}" alt="${item.title}" class="card-img" />
      <div class="card-body">
        <span class="badge badge-lime">${item.badge || 'Torneo'}</span>
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
      </div>
    </article>
  `).join("");

  document.getElementById("noticias-container").innerHTML = noticias.map(item => `
    <article class="card">
      <img src="${item.img || 'logo.png'}" alt="${item.title}" class="card-img" />
      <div class="card-body">
        <span class="badge">${item.badge || 'Noticia'}</span>
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
      </div>
    </article>
  `).join("");

  document.getElementById("horarios-container").innerHTML = horarios.map(h => `
    <tr>
      <td><strong>${h.dias}</strong></td>
      <td>${h.apertura}</td>
      <td>${h.manana}</td>
      <td>${h.tarde}</td>
      <td><a href="https://playtomic.io" target="_blank" class="btn-primary" style="padding:0.4rem 0.8rem; font-size:0.75rem;">Reservar</a></td>
    </tr>
  `).join("");

  document.getElementById("galeria-container").innerHTML = galeria.map(g => `
    <div class="gallery-item">
      <img src="${g.img}" alt="${g.title}" />
      <div class="gallery-caption">${g.title}</div>
    </div>
  `).join("");
}

// LÓGICA PANEL ADMIN
function initAdmin() {
  const loginSec = document.getElementById("login-section");
  if (!loginSec) return;

  if (!isConfigured) {
    document.getElementById("login-error").textContent = "Falta pegar tu configuración de Firebase en app.js.";
    return;
  }

  onAuthStateChanged(auth, (user) => {
    loginSec.style.display = user ? "none" : "block";
    document.getElementById("dashboard-section").style.display = user ? "block" : "none";
    if (user) loadAdminList();
  });

  document.getElementById("btn-login").onclick = async () => {
    const email = document.getElementById("admin-email").value;
    const pass = document.getElementById("admin-pass").value;
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (e) {
      document.getElementById("login-error").textContent = "Usuario o contraseña incorrectos.";
    }
  };

  document.getElementById("btn-logout").onclick = () => signOut(auth);

  document.getElementById("btn-save-post").onclick = async () => {
    const colName = document.getElementById("post-type").value;
    await addDoc(collection(db, colName), {
      title: document.getElementById("post-title").value,
      badge: document.getElementById("post-badge").value,
      img: document.getElementById("post-img").value,
      desc: document.getElementById("post-desc").value,
      createdAt: serverTimestamp()
    });
    alert("¡Publicado correctamente!");
    loadAdminList();
  };

  document.getElementById("btn-save-gal").onclick = async () => {
    await addDoc(collection(db, "galeria"), {
      title: document.getElementById("gal-title").value,
      img: document.getElementById("gal-img").value,
      createdAt: serverTimestamp()
    });
    alert("¡Foto añadida a la galería!");
    loadAdminList();
  };

  document.getElementById("btn-save-hor").onclick = async () => {
    await addDoc(collection(db, "horarios"), {
      dias: document.getElementById("hor-dias").value,
      apertura: document.getElementById("hor-apertura").value,
      manana: document.getElementById("hor-manana").value,
      tarde: document.getElementById("hor-tarde").value,
      createdAt: serverTimestamp()
    });
    alert("¡Horario guardado!");
    loadAdminList();
  };
}

async function loadAdminList() {
  const listEl = document.getElementById("admin-items-list");
  listEl.innerHTML = "Cargando...";
  const cols = ["torneos", "noticias", "galeria", "horarios"];
  let html = "";

  for (const colName of cols) {
    const snap = await getDocs(collection(db, colName));
    snap.forEach(d => {
      const data = d.data();
      html += `
        <div class="item-row">
          <span><strong>[${colName.toUpperCase()}]</strong> ${data.title || data.dias}</span>
          <button class="btn-del" data-col="${colName}" data-id="${d.id}">Borrar</button>
        </div>
      `;
    });
  }
  listEl.innerHTML = html || "<p style='color:var(--text-muted)'>Aún no hay elementos guardados en Firebase.</p>";

  document.querySelectorAll(".btn-del").forEach(btn => {
    btn.onclick = async () => {
      await deleteDoc(doc(db, btn.dataset.col, btn.dataset.id));
      loadAdminList();
    };
  });
}

loadPublicContent();
initAdmin();
