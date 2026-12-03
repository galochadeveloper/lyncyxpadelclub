import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, getDoc, setDoc, deleteDoc, doc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ⚠️ PEGA AQUÍ TU CONFIGURACIÓN REAL DE FIREBASE:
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

// DATOS POR DEFECTO
const defaultConfig = {
  name: "LYNCYX PADEL CLUB",
  phone: "34600000000",
  address: "Dirección del club, Tu Pueblo",
  instagram: "@lyncyxpadel",
  playtomic: "https://playtomic.io",
  subtitle: "Pistas de última generación, torneos locales, ligas y el mejor ambiente de pádel en tu pueblo.",
  map: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3170.0!2d-5.75!3d37.39!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMzfCsDIzJzI0LjAiTiA1wrA0NScwMC4wIlc!5e0!3m2!1ses!2ses!4v1700000000000"
};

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

async function getClubConfig() {
  if (!isConfigured) return defaultConfig;
  const snap = await getDoc(doc(db, "configuracion", "general"));
  return snap.exists() ? { ...defaultConfig, ...snap.data() } : defaultConfig;
}

// RENDERIZAR WEB PÚBLICA
async function loadPublicContent() {
  const torneosEl = document.getElementById("torneos-container");
  if (!torneosEl) return;

  const cfg = await getClubConfig();
  const cleanPhone = cfg.phone.replace(/\D/g, "");
  const formattedPhone = cleanPhone.startsWith("34") && cleanPhone.length === 11
    ? `+34 ${cleanPhone.slice(2, 5)} ${cleanPhone.slice(5, 8)} ${cleanPhone.slice(8)}`
    : `+${cleanPhone}`;

  document.title = `${cfg.name} | Pistas, Torneos y Escuela`;
  document.getElementById("club-name-nav").textContent = cfg.name;
  document.getElementById("contact-club-name").textContent = cfg.name;
  document.getElementById("footer-club-name").textContent = cfg.name;
  document.getElementById("hero-subtitle").textContent = cfg.subtitle;
  document.getElementById("contact-address").textContent = cfg.address;
  document.getElementById("contact-phone").textContent = formattedPhone;
  document.getElementById("contact-instagram").textContent = cfg.instagram;
  document.getElementById("contact-tel-btn").href = `tel:+${cleanPhone}`;
  if (cfg.map) document.getElementById("contact-map").src = cfg.map;

  document.querySelectorAll(".js-playtomic-link").forEach(a => a.href = cfg.playtomic);
  document.querySelectorAll(".js-whatsapp-link").forEach(a => {
    a.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hola ${cfg.name}, me gustaría reservar una pista`)}`;
  });

  let { torneos, noticias, horarios, galeria } = demoData;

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
      <td><a href="${cfg.playtomic}" target="_blank" class="btn-primary" style="padding:0.4rem 0.8rem; font-size:0.75rem;">Reservar</a></td>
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

  onAuthStateChanged(auth, async (user) => {
    loginSec.style.display = user ? "none" : "block";
    document.getElementById("dashboard-section").style.display = user ? "block" : "none";
    if (user) {
      const cfg = await getClubConfig();
      document.getElementById("cfg-name").value = cfg.name;
      document.getElementById("cfg-phone").value = cfg.phone;
      document.getElementById("cfg-address").value = cfg.address;
      document.getElementById("cfg-instagram").value = cfg.instagram;
      document.getElementById("cfg-playtomic").value = cfg.playtomic;
      document.getElementById("cfg-subtitle").value = cfg.subtitle;
      document.getElementById("cfg-map").value = cfg.map;
      loadAdminList();
    }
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

  // GUARDAR CONFIGURACIÓN GENERAL
  document.getElementById("btn-save-cfg").onclick = async () => {
    await setDoc(doc(db, "configuracion", "general"), {
      name: document.getElementById("cfg-name").value,
      phone: document.getElementById("cfg-phone").value,
      address: document.getElementById("cfg-address").value,
      instagram: document.getElementById("cfg-instagram").value,
      playtomic: document.getElementById("cfg-playtomic").value,
      subtitle: document.getElementById("cfg-subtitle").value,
      map: document.getElementById("cfg-map").value
    });
    alert("¡Datos generales del club actualizados!");
  };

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
