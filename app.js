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

// ⚠️ CLOUDINARY (Tu Cloud Name ya está puesto; pon el nombre de tu Upload Preset Unsigned):
const CLOUDINARY_CLOUD_NAME = "uhaggm83";
const CLOUDINARY_UPLOAD_PRESET = "irefae6o";

async function uploadImageToCloudinary(file) {
  if (!file) return "";
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: "POST",
    body: formData
  });
  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Error subiendo imagen a Cloudinary");
  }
  return data.secure_url;
}

const isConfigured = firebaseConfig.apiKey !== "TU_API_KEY";
let db, auth;

if (isConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}

const defaultConfig = {
  name: "LYNCYX PADEL CLUB",
  phone: "34600000000",
  address: "Dirección del club, Tu Pueblo",
  instagram: "@lyncyxpadel",
  playtomic: "https://playtomic.io",
  subtitle: "Pistas de última generación, torneos locales, ligas y el mejor ambiente de pádel en tu pueblo.",
  heroBg: "fondo.jpg",
  map: "https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3171.292431955884!2d-5.761106524135814!3d37.35925687209309!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMzfCsDIxJzMzLjMiTiA1wrA0NSczMC43Ilc!5e0!3m2!1ses!2ses!4v1796331868281!5m2!1ses!2ses"
};

const demoData = {
  torneos: [
    {
      title: "Próximamente Nuevos Torneos",
      badge: "LYNCYX PADEL CLUB",
      img: "logo.png",
      desc: "Publicaremos aquí los carteles oficiales y enlaces de inscripción de nuestros próximos campeonatos."
    }
  ],
  noticias: [
    {
      title: "¡Bienvenidos a Lyncyx Padel Club!",
      badge: "Aviso del Club",
      img: "logo.png",
      desc: "Reserva tu pista en Playtomic o escríbenos por WhatsApp para consultar disponibilidad."
    }
  ],
  horarios: [
    { dias: "Lunes a Viernes", apertura: "09:00 – 23:30", manana: "Consultar tarifa", tarde: "Consultar tarifa" },
    { dias: "Sábados, Domingos y Festivos", apertura: "09:00 – 22:00", manana: "Consultar tarifa", tarde: "Consultar tarifa" }
  ],
  galeria: [
    { title: "Lyncyx Padel Club", img: "logo.png" }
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

  const heroEl = document.getElementById("inicio");
  const bgUrl = cfg.heroBg || "fondo.jpg";
  heroEl.style.backgroundImage = `
    radial-gradient(circle at top center, rgba(0, 180, 216, 0.15), transparent 55%),
    radial-gradient(circle at bottom, rgba(198, 255, 0, 0.1), transparent 60%),
    linear-gradient(rgba(8, 10, 15, 0.78), rgba(8, 10, 15, 0.96)),
    url('${bgUrl}')
  `;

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

  const renderSquareCard = (item, defaultBadge, isLime) => `
    <article class="square-card" onclick="openPostModal(this)"
      data-img="${item.img || 'logo.png'}"
      data-badge="${item.badge || defaultBadge}"
      data-title="${(item.title || '').replace(/"/g, '&quot;')}"
      data-desc="${(item.desc || '').replace(/"/g, '&quot;')}">
      <img src="${item.img || 'logo.png'}" alt="${item.title || ''}" />
      <div class="square-overlay">
        <div><span class="badge ${isLime ? 'badge-lime' : ''}">${item.badge || defaultBadge}</span></div>
        <h3>${item.title || ''}</h3>
        <p>${item.desc || ''}</p>
      </div>
    </article>
  `;

  torneosEl.innerHTML = torneos.map(item => renderSquareCard(item, "Torneo", true)).join("");
  document.getElementById("noticias-container").innerHTML = noticias.map(item => renderSquareCard(item, "Noticia", false)).join("");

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
      <img src="${g.img || 'logo.png'}" alt="${g.title || ''}" />
      <div class="gallery-caption">${g.title || ''}</div>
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
      document.getElementById("cfg-hero-bg").value = cfg.heroBg || "fondo.jpg";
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
  document.getElementById("btn-save-cfg").onclick = async (e) => {
    const btn = e.target;
    btn.disabled = true;
    btn.textContent = "Guardando...";
    try {
      const heroInput = document.getElementById("cfg-hero-file");
      const heroFile = heroInput ? heroInput.files[0] : null;
      let heroBgUrl = document.getElementById("cfg-hero-bg").value || "fondo.jpg";

      if (heroFile) {
        heroBgUrl = await uploadImageToCloudinary(heroFile);
      }

      await setDoc(doc(db, "configuracion", "general"), {
        name: document.getElementById("cfg-name").value,
        phone: document.getElementById("cfg-phone").value,
        address: document.getElementById("cfg-address").value,
        instagram: document.getElementById("cfg-instagram").value,
        playtomic: document.getElementById("cfg-playtomic").value,
        subtitle: document.getElementById("cfg-subtitle").value,
        heroBg: heroBgUrl,
        map: document.getElementById("cfg-map").value
      });
      alert("¡Datos generales del club actualizados!");
    } catch (err) {
      alert("Error al guardar: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Guardar Datos del Club";
    }
  };

  // PUBLICAR TORNEO O NOTICIA CON SUBIDA DIRECTA
  document.getElementById("btn-save-post").onclick = async (e) => {
    const btn = e.target;
    btn.disabled = true;
    btn.textContent = "Subiendo foto y publicando...";
    try {
      const colName = document.getElementById("post-type").value;
      const fileInput = document.getElementById("post-file");
      const file = fileInput ? fileInput.files[0] : null;
      const imgUrl = file ? await uploadImageToCloudinary(file) : "logo.png";

      await addDoc(collection(db, colName), {
        title: document.getElementById("post-title").value,
        badge: document.getElementById("post-badge").value,
        img: imgUrl,
        desc: document.getElementById("post-desc").value,
        createdAt: serverTimestamp()
      });

      document.getElementById("post-title").value = "";
      document.getElementById("post-badge").value = "";
      document.getElementById("post-desc").value = "";
      if (fileInput) fileInput.value = "";
      alert("¡Publicado correctamente!");
      loadAdminList();
    } catch (err) {
      alert("Error al publicar: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Publicar en la Web";
    }
  };

  // SUBIR FOTO A GALERÍA DIRECTAMENTE
  document.getElementById("btn-save-gal").onclick = async (e) => {
    const btn = e.target;
    const fileInput = document.getElementById("gal-file");
    const file = fileInput ? fileInput.files[0] : null;
    if (!file) return alert("Selecciona primero una foto de tu dispositivo.");

    btn.disabled = true;
    btn.textContent = "Subiendo foto...";
    try {
      const imgUrl = await uploadImageToCloudinary(file);
      await addDoc(collection(db, "galeria"), {
        title: document.getElementById("gal-title").value || "Lyncyx Padel Club",
        img: imgUrl,
        createdAt: serverTimestamp()
      });
      document.getElementById("gal-title").value = "";
      if (fileInput) fileInput.value = "";
      alert("¡Foto añadida a la galería!");
      loadAdminList();
    } catch (err) {
      alert("Error al subir la foto: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Añadir a Galería";
    }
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

// MODAL PARA VER CARTEL COMPLETO AL HACER CLIC
window.openPostModal = (el) => {
  let modal = document.getElementById("post-lightbox");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "post-lightbox";
    modal.className = "lightbox-modal";
    modal.innerHTML = `
      <div class="lightbox-box">
        <button class="lightbox-close" onclick="document.getElementById('post-lightbox').classList.remove('active')">✕</button>
        <img id="lb-img" src="" alt="" />
        <div class="lightbox-info">
          <span id="lb-badge" class="badge badge-lime"></span>
          <h3 id="lb-title" style="margin: 0.4rem 0;"></h3>
          <p id="lb-desc" style="color: var(--text-muted); font-size: 0.95rem;"></p>
        </div>
      </div>
    `;
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("active"); };
    document.body.appendChild(modal);
  }
  document.getElementById("lb-img").src = el.dataset.img;
  document.getElementById("lb-badge").textContent = el.dataset.badge;
  document.getElementById("lb-title").textContent = el.dataset.title;
  document.getElementById("lb-desc").textContent = el.dataset.desc;
  modal.classList.add("active");
};

loadPublicContent();
initAdmin();
