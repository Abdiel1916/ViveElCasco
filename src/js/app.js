// Estado de demostración: no almacenar contraseñas ni información real.
const $ = (selector) => document.querySelector(selector);
const app = $("#app");
let eventosAPI = [];

async function cargarEventos() {
  try {
    const respuesta = await fetch("api/eventos.php", { cache: "no-store" });

    if (!respuesta.ok) {
      throw new Error("No se pudieron cargar los eventos");
    }

    const datos = await respuesta.json();

    eventosAPI = datos.map((evento) => ({
      ...evento,
      id: Number(evento.id),
      price: Number(evento.price),
      views: Number(evento.views),
    }));

    console.log("Eventos cargados desde MariaDB:", eventosAPI);
  } catch (error) {
    console.error("Error al cargar los eventos:", error);
    notify("No se pudo conectar con el servidor");
  }
}
let eventosGestion = [];

async function cargarEventosGestion() {
  eventosGestion = [];

  if (!session || !["admin", "organizador"].includes(session.role)) {
    return;
  }

  try {
    const respuesta = await fetch("api/gestion_eventos.php", {
      credentials: "same-origin",
      cache: "no-store",
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(datos.error);
    }

    eventosGestion = datos.map((evento) => ({
      ...evento,
      id: Number(evento.id),
      price: Number(evento.price),
      views: Number(evento.views),
    }));
  } catch (error) {
    console.error(error);
    notify("No se pudieron cargar los eventos de gestión.");
  }
}
async function gestionarEvento(datos) {
  const respuesta = await fetch("api/gestion_eventos.php", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(datos),
  });

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(resultado.error || "Error al gestionar el evento.");
  }

  return resultado;
}
let cuenta = { favorites: [], notifications: [], stats: [] };

async function cuentaAPI(datos) {
  const respuesta = await fetch("api/cuenta.php", {
    credentials: "same-origin", cache: "no-store",
    ...(datos ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) } : {})
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || "Error al consultar la cuenta.");
  return resultado;
}
async function cargarCuenta() {
  cuenta = { favorites: [], notifications: [], stats: [] };
  if (!session) return;
  try {
    cuenta = await cuentaAPI();
    session = { ...session, ...cuenta.user, id: Number(cuenta.user.id) };
  } catch (error) { notify(error.message, "error"); }
}

let catalogos = { categories: [], places: [], news: [] };
let administracion = { users: [], requests: [], reports: {} };
async function adminAPI(datos, publico = false) {
  const r = await fetch("api/administracion.php" + (publico ? "?publico=1" : ""), {
    credentials: "same-origin", cache: "no-store",
    ...(datos ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) } : {})
  });
  const resultado = await r.json();
  if (!r.ok) throw new Error(resultado.error || "Error administrativo.");
  return resultado;
}
async function cargarCatalogos() {
  try {
    catalogos = await adminAPI(null, true);
    state.categories = catalogos.categories.map(x => x.name);
    state.places = catalogos.places.map(x => x.name);
    state.news = catalogos.news;
  } catch (error) { notify(error.message, "error"); }
}
async function cargarAdministracion() {
  if (session?.role !== "admin") return;
  try { administracion = await adminAPI(); }
  catch (error) { notify(error.message, "error"); }
}
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
const go = (route) => {
  location.hash = route;
};
const fmt = (date) => new Date(date + "T12:00:00").toLocaleDateString("es-PA");
const today = () => dateAfter(0);
const demoUsers = [
  {
    id: 1,
    name: "Usuario de prueba",
    email: "usuario@demo.test",
    role: "usuario",
  },
  {
    id: 2,
    name: "Organizador de prueba",
    email: "organizador@demo.test",
    role: "organizador",
  },
  { id: 3, name: "Administrador", email: "admin@demo.test", role: "admin" },
  {
    id: 4,
    name: "Comercio de ejemplo",
    email: "comercio@demo.test",
    role: "usuario",
  },
];
let state = {
  events: initial,
  users: demoUsers,
  categories: [...cats],
  places: [...new Set(initial.map((e) => e.place))],
  favorites: {},
  news: [
    {
      id: 1,
      title: "Bienvenidos a Vive el Casco",
      text: "Explora las actividades culturales de la zona histórica. Información ilustrativa para el proyecto.",
    },
  ],
  notices: [],
  requests: [
    {
      id: 4,
      name: "Comercio de ejemplo",
      email: "comercio@demo.test",
      status: "pendiente",
    },
  ],
};
try {
  const stored = JSON.parse(localStorage.getItem("vive_casco_prototipo_v1"));
  if (stored) state = stored;
} catch {}
let session = null,
  pendingFavorite = null,
  month = new Date(),
  weekMode = false;
function save() {
  try {
    localStorage.setItem("vive_casco_prototipo_v1", JSON.stringify(state));
  } catch {}
}
function notify(message, type = "info") {
  const toast = $("#toast");
  toast.dataset.type = type;
  toast.textContent = (type === "error" ? "⚠ " : type === "success" ? "✓ " : "ℹ ") + message;
  toast.style.display = "block";
  toast.classList.remove("toast-show");
  void toast.offsetWidth;
  toast.classList.add("toast-show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => (toast.style.display = "none"), 4500);
}
function statusBadge(status) {
  return `<span class="status-badge" data-status="${esc(status)}">${esc(status)}</span>`;
}
function updateFavoriteButton(button, id, animate = false) {
  const saved = Boolean(session && cuenta.favorites.includes(id));
  button.setAttribute("aria-pressed", String(saved));
  button.classList.toggle("is-favorite", saved);
  button.innerHTML = `<span class="favorite-heart" aria-hidden="true">${saved ? "♥" : "♡"}</span> ${saved ? "Guardado · Quitar" : "Guardar evento"}`;
  if (animate) {
    button.classList.remove("favorite-pop");
    void button.offsetWidth;
    button.classList.add("favorite-pop");
  }
}
function active() {
  return eventosAPI.filter((evento) => evento.status === "activo");
}
const options = (values, selected = "") =>
  values
    .map(
      (v) => `<option ${v === selected ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
const price = (e) =>
  e.price ? "$" + Number(e.price).toFixed(2) : "Entrada libre";
const dateRange = (e) =>
  fmt(e.date) +
  (e.endDate && e.endDate !== e.date ? " – " + fmt(e.endDate) : "");
const link = (url, label, extra = "") =>
  `<a class="btn ${extra}" href="#${url}">${label}</a>`;
function card(e) {
  return `<article class="card">
        <img src="${esc(e.image)}" alt="Ilustración del evento">
        <div class="body"><h3>${esc(e.title)}</h3>
        <p>${dateRange(e)} · ${esc(e.category)}</p>
        <p>📍 ${esc(e.place)}</p><p class="tag">${price(e)}</p>
        <p>${link("detalle/" + e.id, "Ver detalles")}</p></div>
    </article>`;
}
function cards(events) {
  return `<div class="cards">${events.map(card).join("") || "<p>No hay eventos disponibles.</p>"}</div>`;
}
function home() {
  app.innerHTML = `<section class="hero"><h1>Descubre qué hacer en el Casco Antiguo</h1>
        <p>Cultura, música, gastronomía y experiencias en un solo lugar.</p>
        <form id="search-home" class="searchbar">
            <input name="q" placeholder="Buscar evento..." aria-label="Buscar evento">
            <input name="date" type="date" aria-label="Fecha">
            <select name="category" aria-label="Categoría"><option value="">Todas las categorías</option>${options(state.categories)}</select>
            <button>Buscar</button>
        </form></section>
        <h2>Eventos destacados</h2>${cards(active().slice(0, 3))}
        <div class="actions">${link("eventos", "Explorar todos los eventos")}${link("calendario", "Ver calendario", "secondary")}${link("mapa", "Ver mapa", "secondary")}</div>
        <h2>Explora por categoría</h2>${categoryLinks()}
        <h2>Próximos eventos</h2>${cards(active().slice(3))}`;
  $("#search-home").onsubmit = (e) => {
    e.preventDefault();
    go("eventos?" + new URLSearchParams(new FormData(e.target)));
  };
}
function categoryLinks() {
  return (
    '<div class="actions">' +
    state.categories
      .map((c) =>
        link("eventos?category=" + encodeURIComponent(c), esc(c), "secondary"),
      )
      .join("") +
    "</div>"
  );
}
function explore() {
  const query = new URLSearchParams(location.hash.split("?")[1] || "");
  app.innerHTML = `<h1>Explorar eventos</h1>
        <label class="field">Buscar por nombre<input id="search" value="${esc(query.get("q"))}"></label>
        <div class="filters">
            <label class="field">Categoría<select id="category"><option value="">Todas</option>${options(state.categories, query.get("category"))}</select></label>
            <label class="field">Fecha<input id="date" type="date" value="${esc(query.get("date"))}"></label>
            <label class="field">Ubicación<select id="place"><option value="">Todas</option>${options(state.places)}</select></label>
            <label class="field">Acceso<select id="access"><option value="">Todos</option><option value="libre">Gratis</option><option value="pagado">De pago</option><option value="inscripcion">Inscripción previa</option></select></label>
        </div><div class="toolbar"><strong id="count"></strong><label>Ordenar <select id="sort"><option value="date">Fecha</option><option value="name">Nombre</option></select></label><button class="btn secondary" id="clear">Limpiar filtros</button></div>
        <div id="results"></div>`;
  function filter() {
    const term = $("#search").value.toLowerCase();
    const date = $("#date").value;
    const list = active().filter(
      (e) =>
        e.title.toLowerCase().includes(term) &&
        (!$("#category").value || e.category === $("#category").value) &&
        (!date || (e.date <= date && (e.endDate || e.date) >= date)) &&
        (!$("#place").value || e.place === $("#place").value) &&
        (!$("#access").value || e.access === $("#access").value),
    );
    list.sort((a, b) =>
      $("#sort").value === "name"
        ? a.title.localeCompare(b.title)
        : a.date.localeCompare(b.date),
    );
    $("#count").textContent = "Resultados (" + list.length + ")";
    $("#results").innerHTML = cards(list);
  }
  ["search", "category", "date", "place", "access", "sort"].forEach((id) =>
    $("#" + id).addEventListener("input", filter),
  );
  $("#clear").onclick = () => {
    ["search", "category", "date", "place", "access"].forEach(
      (id) => ($("#" + id).value = ""),
    );
    filter();
  };
  filter();
}
function detail(id) {
  const e = active().find((e) => e.id === Number(id));
  if (!e) {
    app.innerHTML = "<h1>Evento no disponible</h1>" + link("eventos", "Volver");
    return;
  }
  cuentaAPI({ action: "view", id: e.id }).catch(console.error);
  app.innerHTML = `${link("eventos", "← Volver a eventos", "secondary")}
        <img class="detail-cover" src="${esc(e.image)}" alt="Ilustración de ${esc(e.title)}">
        <h1>${esc(e.title)}</h1><p>${esc(e.category)} · Organiza: <a href="#publico/${e.id}"><u>${esc(e.organizer)}</u></a></p>
        <div class="detail-cols"><section class="panel warm"><h2>Descripción</h2><p>${esc(e.desc)}</p>
        <p>Acceso: ${price(e)} ${e.access === "inscripcion" ? "· Requiere inscripción previa" : ""}</p><p>Contacto: ${esc(e.contact)}</p></section>
        <section class="panel"><h2>Fecha y horario</h2><p>${dateRange(e)} · ${esc(e.time || "Todo el día")}${e.time && e.endTime ? " – " + esc(e.endTime) : ""}</p><h2>Ubicación</h2><p>${esc(e.place)}, Casco Antiguo</p>
        <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place + ", Casco Antiguo Panamá")}" target="_blank" rel="noopener">Cómo llegar ↗</a></section></div>
        <h2>Galería</h2><div class="gallery">${[e.image, ...(e.gallery || [])].map((src) => `<img src="${esc(src)}" alt="Ilustración del evento">`).join("")}</div>
        <div class="actions"><button class="btn" id="share">Compartir</button><button class="btn secondary" id="favorite" aria-pressed="false">♡ Guardar evento</button></div>`;
  $("#share").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      notify("Enlace copiado", "success");
    } catch {
      prompt("Copia el enlace", location.href);
    }
  };
  const favoriteButton = $("#favorite");
  updateFavoriteButton(favoriteButton, e.id);
  favoriteButton.onclick = async () => {
    if (!session) { await addFavorite(e.id); return; }
    favoriteButton.disabled = true;
    favoriteButton.setAttribute("aria-busy", "true");
    try {
      const saved = cuenta.favorites.includes(e.id);
      await cuentaAPI({ action: saved ? "favorite_remove" : "favorite_add", id: e.id });
      cuenta.favorites = saved ? cuenta.favorites.filter(id => id !== e.id) : [...cuenta.favorites, e.id];
      updateFavoriteButton(favoriteButton, e.id, true);
      notify(saved ? "Evento eliminado de favoritos." : "Evento agregado a favoritos.", "success");
    } catch (error) { notify(error.message, "error"); }
    finally { favoriteButton.disabled = false; favoriteButton.removeAttribute("aria-busy"); }
  };
}
async function addFavorite(id) {
  if (!session) {
    pendingFavorite = id;
    go("login");
    return;
  }
  try {
    await cuentaAPI({ action: "favorite_add", id });
    await cargarCuenta();
    notify("Evento guardado", "success");
  } catch (error) { notify(error.message, "error"); }
}
function profilePublic(id) {
  const e = active().find((e) => e.id === Number(id));
  if (!e) return go("eventos");
  app.innerHTML = `<h1>${esc(e.organizer)}</h1><p>Perfil público del organizador</p><p>${esc(e.contact)}</p><h2>Eventos activos</h2>${cards(active().filter((x) => x.organizer === e.organizer))}`;
}
function calendar() {
  const year = month.getFullYear(),
    m = month.getMonth(),
    first = new Date(year, m, 1);
  const days = new Date(year, m + 1, 0).getDate(),
    offset = (first.getDay() + 6) % 7;
  const dates = Array.from(
    { length: days },
    (_, i) =>
      `${year}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`,
  );
  const shown = weekMode
    ? dates.slice(
        Math.floor((month.getDate() - 1) / 7) * 7,
        Math.floor((month.getDate() - 1) / 7) * 7 + 7,
      )
    : dates;
  const onDate = (d) =>
    active().filter((e) => e.date <= d && (e.endDate || e.date) >= d);
  app.innerHTML = `<div class="toolbar"><h1>Calendario de eventos</h1><button class="btn secondary" id="prev"
        aria-label="Periodo anterior">←</button><strong>${month.toLocaleDateString("es-PA", { month: "long", year: "numeric" })}</strong><button class="btn secondary" id="next"
        aria-label="Periodo siguiente">→</button><button class="btn" id="week">${weekMode ? "Ver mes" : "Ver semana"}</button></div>
        <div class="calendar">${weekMode ? "" : Array(offset).fill("<span></span>").join("")}${shown.map((d) => `<button class="day ${onDate(d).length ? "has" : ""}" data-date="${d}">${Number(d.slice(-2))}<small>${onDate(d).length || ""}</small></button>`).join("")}</div><section class="panel" id="daily"><h2>Eventos del periodo</h2>${cards(active().filter((e) => shown.some((d) => e.date <= d && (e.endDate || e.date) >= d)))}</section>`;
  $("#week").onclick = () => {
    weekMode = !weekMode;
    calendar();
  };
  function shift(n) {
    if (weekMode) month.setDate(month.getDate() + n * 7);
    else month = new Date(year, m + n, 1);
    calendar();
  }
  $("#prev").onclick = () => shift(-1);
  $("#next").onclick = () => shift(1);
  app
    .querySelectorAll("[data-date]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          ($("#daily").innerHTML =
            "<h2>Eventos del " +
            fmt(b.dataset.date) +
            "</h2>" +
            cards(onDate(b.dataset.date)))),
    );
}

function mapPage() {
  const list = active();

  app.innerHTML = `
        <h1>Mapa de eventos</h1>

        <p>
            Explora los eventos y actividades disponibles
            en el Casco Antiguo de Panamá.
        </p>

        <div class="mapcols">
            <iframe
                title="Mapa del Casco Antiguo"
                loading="lazy"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-79.540%2C8.947%2C-79.525%2C8.958&layer=mapnik&marker=8.952%2C-79.532">
            </iframe>

            <section class="panel" id="map-list">
                <h2>Eventos y ubicaciones</h2>

                ${list
                  .map(
                    (e) => `
                    <div class="maprow">
                        <h3>${esc(e.title)}</h3>
                        <p>📍 ${esc(e.place)}</p>
                        <p>${fmt(e.date)}</p>

                        <a class="btn secondary"
                           href="#detalle/${e.id}">
                            Ver evento
                        </a>
                    </div>
                `,
                  )
                  .join("")}

            </section>
        </div>

        <p class="muted">
            Fuente cartográfica: OpenStreetMap.
        </p>
    `;
}
function news() {
  app.innerHTML =
    "<h1>Noticias y contenido institucional</h1>" +
    state.news
      .map(
        (n) =>
          `<article class="panel"><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p></article>`,
      )
      .join("");
}
function auth(mode) {
  const register = mode === "registro",
    recover = mode === "recuperar";
  app.innerHTML = `<section class="auth panel auth-card">
    <div class="auth-emblem" aria-hidden="true">VC</div>
    <header class="auth-header">
      <p class="auth-eyebrow">VIVE EL CASCO</p>
      <h1>${register ? "Crear cuenta" : recover ? "Recuperar contraseña" : "Bienvenido de nuevo"}</h1>
      <p>${register ? "Únete y descubre lo que sucede en el Casco Antiguo." : recover ? "Introduce tu correo para simular la recuperación." : "Inicia sesión para explorar, guardar y disfrutar tus eventos favoritos."}</p>
    </header>
    <form id="auth-form" novalidate>
      <p id="auth-error" class="form-error" role="alert"></p>
      ${register ? '<label class="field">Nombre<input name="name" autocomplete="name" placeholder="Tu nombre" required></label>' : ""}
      <label class="field">Correo electrónico<input name="email" type="email" autocomplete="email" placeholder="nombre@correo.com" required></label>
      ${recover ? "" : `<div class="field"><label for="auth-password">Contraseña</label><div class="auth-password"><input id="auth-password" name="password" required type="password" minlength="8" autocomplete="${register ? "new-password" : "current-password"}" placeholder="Introduce tu contraseña"><button type="button" id="toggle-password" aria-pressed="false" class="auth-toggle">Mostrar</button></div></div>`}
      ${register ? '<label class="field">Tipo de cuenta<select name="role"><option value="usuario">Usuario</option><option value="organizador">Solicitar rol organizador</option></select></label>' : ""}
      ${!register && !recover ? '<a class="auth-recover" href="#recuperar">¿Olvidaste tu contraseña?</a>' : ""}
      <button class="btn auth-submit" type="submit">${recover ? "Simular recuperación" : register ? "Crear mi cuenta" : "Iniciar sesión"}</button>
    </form>
    <div class="auth-bottom">${register || recover ? '¿Ya tienes cuenta? <a href="#login">Iniciar sesión</a>' : '¿Todavía no tienes cuenta? <a href="#registro">Crear cuenta</a>'}</div>
  </section>`;
  const toggle = $("#toggle-password");
  if (toggle) toggle.onclick = () => {
    const input = $("#auth-password");
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    toggle.textContent = visible ? "Ocultar" : "Mostrar";
    toggle.setAttribute("aria-pressed", String(visible));
  };
  $("#auth-form").onsubmit = async (e) => {
    e.preventDefault();

    const data = Object.fromEntries(new FormData(e.target));
    const error = $("#auth-error");

    error.textContent = "";

    if (register && !data.name.trim()) {
      error.textContent = "Por favor, introduce tu nombre.";
      return;
    }

    if (!data.email.trim()) {
      error.textContent = "Por favor, introduce tu correo electrónico.";
      return;
    }

    if (!e.target.elements.email.validity.valid) {
      error.textContent = "Introduce un correo electrónico válido.";
      return;
    }

    if (!recover && !data.password.trim()) {
      error.textContent = "Por favor, introduce tu contraseña.";
      return;
    }

    if (!recover && data.password.length < 8) {
      error.textContent = "La contraseña debe tener al menos 8 caracteres.";
      return;
    }
    if (recover) {
      notify("Simulación: no se envía correo real");
      go("login");
      return;
    }
    try {
      const respuesta = await fetch("api/auth.php", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: register ? "register" : "login",
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role,
        }),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        error.textContent = resultado.error;
        return;
      }
      session = resultado.user;
      session.id = Number(session.id);
      await cargarEventosGestion();
      await cargarCuenta();
      await cargarAdministracion();
    } catch (err) {
      console.error(err);
      error.textContent = "No se pudo conectar con el servidor.";
      return;
    }
    if (pendingFavorite) {
      await addFavorite(pendingFavorite);
      pendingFavorite = null;
    }
    go(
      session.role === "admin"
        ? "admin"
        : session.role === "organizador"
          ? "organizador"
          : "perfil",
    );
  };
}
function guard(role) {
  if (!session) {
    go("login");
    return false;
  }
  if (role && session.role !== role) {
    go("perfil");
    return false;
  }
  return true;
}
async function logout() {
  try {
    const respuesta = await fetch("api/auth.php", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "logout",
      }),
    });

    if (!respuesta.ok) {
      throw new Error("No se pudo cerrar la sesión.");
    }

    session = null;
    eventosGestion = [];
    cuenta = { favorites: [], notifications: [], stats: [] };

    go("inicio");
    notify("Sesión cerrada correctamente", "success");
  } catch (error) {
    console.error(error);
    notify("No se pudo cerrar la sesión");
  }
}
function profile() {
  if (!guard()) return;
  const saved = cuenta.favorites;
  app.innerHTML = `<h1>Mi perfil</h1><form class="panel formgrid" id="profile-form"><label class="field">Nombre<input name="name" value="${esc(session.name)}" required></label><label class="field">Correo<input name="email" type="email" value="${esc(session.email)}" readonly></label><button class="btn">Guardar perfil</button></form>
        <p>Rol: ${esc(session.role)}</p><div class="actions">${session.role === "admin" ? link("admin", "Panel administrativo") : session.role === "organizador" ? link("organizador", "Panel organizador") : ""}<button class="btn secondary" id="logout">Cerrar sesión</button></div>
        <h2>Favoritos</h2>${
          active()
            .filter((e) => saved.includes(e.id))
            .map(
              (e) =>
                `<div class="panel">${card(e)}<button class="btn secondary" data-remove="${e.id}">Quitar favorito</button></div>`,
            )
            .join("") || "<p>No has guardado eventos.</p>"
        }`;
  $("#logout").onclick = logout;
  $("#profile-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await cuentaAPI({ action: "profile", name: new FormData(e.target).get("name") });
      await cargarCuenta();
      profile();
      notify("Perfil actualizado", "success");
    } catch (error) { notify(error.message, "error"); }
  };
  app.querySelectorAll("[data-remove]").forEach((b) => {
    b.onclick = async () => {
      try {
        await cuentaAPI({ action: "favorite_remove", id: Number(b.dataset.remove) });
        await cargarCuenta();
        profile();
        notify("Favorito eliminado", "success");
      } catch (error) { notify(error.message, "error"); }
    };
  });
}
function sidebar(items) {
  return (
    '<aside class="side">' +
    items.map(([url, title]) => `<a href="#${url}">${title}</a>`).join("") +
    "</aside>"
  );
}
const orgNav = [
  ["organizador", "Resumen / Mis eventos"],
  ["crear", "Crear evento"],
  ["orgperfil", "Perfil público"],
  ["estadisticas", "Estadísticas"],
  ["avisos", "Notificaciones"],
  ["perfil", "Mi cuenta"],
];
function organizer(view = "organizador") {
  if (!guard("organizador")) return;
  const mine = eventosGestion.filter((e) => e.owner === session.email);
  let content = "";
  if (view === "estadisticas")
    content =
      "<h1>Estadísticas</h1>" +
      mine
        .map(
          (e) =>
            `<div class="panel">${esc(e.title)} · Visitas: ${Number(cuenta.stats.find((x) => Number(x.id) === e.id)?.visitas || 0)} · Favoritos: ${Number(cuenta.stats.find((x) => Number(x.id) === e.id)?.favoritos || 0)}</div>`,
        )
        .join("");
  else if (view === "avisos")
    content =
      "<h1>Notificaciones</h1>" +
      (cuenta.notifications.map((n) => `<div class="panel"><h2>${esc(n.titulo)}</h2><p>${esc(n.mensaje)}</p><p>Estado: ${esc(n.estado)} · ${esc(n.creado_en)}</p></div>`).join("") || "<p>No hay notificaciones.</p>");
  else if (view === "orgperfil")
    content = `<h1>Perfil público</h1><form id="org-profile" class="panel"><label class="field">Nombre comercial<input name="name" required value="${esc(session.name)}"></label><label class="field">Descripción<textarea name="bio">${esc(session.bio)}</textarea></label><button class="btn">Guardar</button></form>`;
  else
    content = `<h1>Panel del organizador</h1><div class="stats">${["activo", "pendiente", "finalizado"].map((s) => `<div class="stat">${s}<strong>${mine.filter((e) => e.status === s).length}</strong></div>`).join("")}</div><div class="actions">${link("crear", "+ Crear evento")}</div><section class="panel scroll"><h2>Mis eventos</h2><table><thead><tr><th>Evento</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${mine.map((e) => `<tr><td>${esc(e.title)}</td><td>${fmt(e.date)}</td><td>${statusBadge(e.status)}</td><td>${link("crear/" + e.id, "Editar", "secondary")} <button class="btn danger" data-cancel="${e.id}">Cancelar</button></td></tr>`).join("")}</tbody></table></section>`;
  app.innerHTML =
    '<div class="layout">' +
    sidebar(orgNav) +
    "<section>" +
    content +
    "</section></div>";
  if ($("#org-profile"))
    $("#org-profile").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await cuentaAPI({ action: "profile", ...Object.fromEntries(new FormData(e.target)) });
        await cargarCuenta();
        organizer("orgperfil");
        notify("Perfil actualizado", "success");
      } catch (error) { notify(error.message, "error"); }
    };
  app.querySelectorAll("[data-cancel]").forEach((b) => {
    b.onclick = async () => {

        const confirmado = await confirmarAccion(
            "Cancelar evento",
            "¿Deseas cancelar este evento?",
            "Cancelar evento"
        );

        if (!confirmado) return;

        try {
            await gestionarEvento({
                action: "cancel",
                id: Number(b.dataset.cancel)
            });

            await cargarEventosGestion();
            await cargarEventos();

            organizer();

            notify("Evento cancelado correctamente.", "success");

        } catch (error) {
            notify(error.message, "error");
        }
    };
  });
}
function eventForm(id) {
  if (!guard("organizador")) return;
  const e =
    eventosGestion.find((x) => x.id === +id && x.owner === session.email) || {};
  app.innerHTML = `<h1>${e.id ? "Editar" : "Crear"} evento</h1><p class="notice">El evento se enviará a revisión administrativa.</p>
    <form id="event-form" class="panel formgrid" novalidate>
    <p id="event-error" class="form-error wide" role="alert"></p>
        <label class="field wide">Título<input name="title" required value="${esc(e.title)}"></label>
        <label class="field wide">Descripción<textarea name="desc" required>${esc(e.desc)}</textarea></label>
        <label class="field">Categoría<select name="category">${options(state.categories, e.category)}</select></label>
        <label class="field">Organizador<input name="organizer" value="${esc(e.organizer || session.name)}" required></label>
        <label class="field">Fecha inicial<input name="date" type="date" required value="${esc(e.date || today())}"></label>
        <label class="field">Fecha final<input name="endDate" type="date" required value="${esc(e.endDate || today())}"></label>
        <label class="field">Hora inicial<input name="time" type="time" value="${esc(e.time)}"></label>
        <label class="field">Hora final<input name="endTime" type="time" value="${esc(e.endTime)}"></label>
        <label class="field">Modalidad<select name="access">${options(["libre", "pagado", "inscripcion"], e.access)}</select></label>
        <label class="field">Precio USD<input name="price" type="number" min="0" step=".01" value="${e.price || 0}"></label>
        <label class="field">Ubicación<select name="place">${options(state.places, e.place)}</select></label>
        <label class="field">Contacto<input name="contact" type="email" required value="${esc(e.contact || session.email)}"></label>
        <label class="field">Latitud<input name="lat" type="number" step="any" min="-90" max="90" value="${esc(e.lat)}"></label>
        <label class="field">Longitud<input name="lng" type="number" step="any" min="-180" max="180" value="${esc(e.lng)}"></label>
        <label class="field wide">Ilustración de muestra<select name="image">${options(
          Array.from(
            { length: 7 },
            (_, i) => "assets/evento-" + (i + 1) + ".svg",
          ),
          e.image,
        )}</select></label>
        <button class="btn">Enviar a revisión</button>${link("organizador", "Volver", "secondary")}</form>`;
  $("#event-form").onsubmit = async (ev) => {
    ev.preventDefault();

    const d = Object.fromEntries(new FormData(ev.target));
    const error = $("#event-error");

    error.textContent = "";

    function mostrarError(mensaje, campo) {
      error.textContent = mensaje;
      error.scrollIntoView({
        block: "nearest",
      });

      if (campo) {
        ev.target.elements[campo].focus();
      }
    }

    // Validar campos obligatorios
    if (!d.title.trim()) {
      mostrarError("Introduce el título del evento.", "title");
      return;
    }

    if (!d.desc.trim()) {
      mostrarError("Introduce una descripción del evento.", "desc");
      return;
    }

    if (!d.organizer.trim()) {
      mostrarError("Introduce el nombre del organizador.", "organizer");
      return;
    }

    if (!d.date) {
      mostrarError("Selecciona la fecha inicial.", "date");
      return;
    }

    if (!d.endDate) {
      mostrarError("Selecciona la fecha final.", "endDate");
      return;
    }

    // Validar fechas
    if (d.endDate < d.date) {
      mostrarError(
        "La fecha final no puede ser anterior a la fecha inicial.",
        "endDate",
      );
      return;
    }

    // Validar horarios
    if (d.date === d.endDate && d.time && d.endTime && d.endTime < d.time) {
      mostrarError(
        "La hora final no puede ser anterior a la hora inicial.",
        "endTime",
      );
      return;
    }

    // Validar precio
    if (!ev.target.elements.price.validity.valid) {
      mostrarError(
        "Introduce un precio válido, mayor o igual a 0 y con máximo dos decimales.",
        "price",
      );
      return;
    }

    // Validar correo electrónico
    if (!d.contact.trim()) {
      mostrarError("Introduce un correo de contacto.", "contact");
      return;
    }

    if (!ev.target.elements.contact.validity.valid) {
      mostrarError("Introduce un correo electrónico válido.", "contact");
      return;
    }

    // Validar coordenadas geográficas
    if (!ev.target.elements.lat.validity.valid) {
      mostrarError("La latitud debe ser un número entre -90 y 90.", "lat");
      return;
    }

    if (!ev.target.elements.lng.validity.valid) {
      mostrarError("La longitud debe ser un número entre -180 y 180.", "lng");
      return;
    }

    // Guardar el evento en MariaDB
try {
    await gestionarEvento({
        ...d,
        action: "save",
        id: e.id || 0,
        price: Number(d.price)
    });

    await cargarEventosGestion();
    await cargarEventos();

    go("organizador");
    notify("Evento enviado a revisión administrativa.", "success");

} catch (err) {
    mostrarError(err.message);
}
  };
}
const adminNav = [
  ["admin", "Moderación"],
  ["solicitudes", "Solicitudes"],
  ["usuarios", "Usuarios y roles"],
  ["admincategorias", "Categorías"],
  ["ubicaciones", "Ubicaciones"],
  ["adminnoticias", "Noticias"],
  ["reportes", "Reportes"],
  ["perfil", "Mi cuenta"],
];
function confirmarAccion(titulo, mensaje, boton) {
  const dialog = $("#confirm-dialog");

  $("#dialog-title").textContent = titulo;
  $("#dialog-message").textContent = mensaje;
  $("#dialog-confirm").textContent = boton;

  dialog.returnValue = "cancelar";

  return new Promise((resolve) => {
    dialog.addEventListener(
      "close",
      () => {
        resolve(dialog.returnValue === "confirmar");
      },
      { once: true },
    );

    dialog.showModal();
  });
}
function admin(view = "admin") {
  if (!guard("admin")) return;
  let content = "";
  if (view === "admin")
    content = `<h1>Panel administrativo</h1><p class="notice">Solicitudes pendientes: ${eventosGestion.filter((e) => e.status === "pendiente").length}</p><section class="panel scroll"><h2>Moderación de eventos</h2><table><thead><tr><th>Evento</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${eventosGestion.map((e) => `<tr><td>${esc(e.title)}<p>${esc(e.desc)}</p></td><td>${statusBadge(e.status)}</td><td>${e.status === "pendiente" ? `<button class="btn good" data-mod="${e.id}:activo">Aprobar</button> <button class="btn danger" data-mod="${e.id}:rechazado">Rechazar</button>` : e.status === "activo" ? `<button class="btn danger" data-mod="${e.id}:rechazado">Despublicar</button>` : ""}</td></tr>`).join("")}</tbody></table></section>`;
  else if (view === "solicitudes")
    content =
      "<h1>Solicitudes de organizadores</h1>" +
      administracion.requests
        .map(
          (r) =>
            `<div class="panel">${esc(r.name)} · ${statusBadge(r.status)} ${r.status === "pendiente" ? `<button class="btn" data-request="${r.id}:aprobado">Aprobar</button> <button class="btn danger" data-request="${r.id}:rechazado">Rechazar</button>` : ""}</div>`,
        )
        .join("");
  else if (view === "usuarios")
    content =
      "<h1>Usuarios y roles</h1>" +
      administracion.users
        .filter((u) => Number(u.id) !== session.id)
        .map(
          (u) =>
            `<div class="panel">${esc(u.name)} · ${esc(u.email)} <select aria-label="Rol" data-role="${u.id}">${options(["usuario", "organizador", "admin"], u.role)}</select> <button class="btn secondary" data-suspend="${u.id}">${Number(u.suspended) ? "Activar" : "Suspender"}</button></div>`,
        )
        .join("");
  else if (view === "reportes")
    content = `<h1>Reportes generales</h1><div class="stats"><div class="stat">Usuarios<strong>${administracion.reports.users ?? 0}</strong></div><div class="stat">Eventos<strong>${administracion.reports.events ?? 0}</strong></div><div class="stat">Activos<strong>${administracion.reports.active ?? 0}</strong></div></div>`;
  else if (view === "adminnoticias")
    content = `<h1>Gestionar noticias</h1><form id="news-form" class="panel"><label class="field">Título<input name="title" required></label><label class="field">Contenido<textarea name="text" required></textarea></label><button class="btn">Publicar</button></form>${state.news.map((n) => `<div class="panel">${esc(n.title)} <button class="btn danger" data-news="${n.id}">Retirar</button></div>`).join("")}`;
  else {
    const key = view === "admincategorias" ? "categories" : "places";
    content = `<h1>${key === "categories" ? "Categorías" : "Ubicaciones"}</h1><form id="catalog-form" class="panel"><label class="field">Nombre<input name="name" required></label><button class="btn">Agregar</button></form>${catalogos[key].map(v => `<div class="panel">${esc(v.name)} <button class="btn secondary" data-edit="${v.id}">Editar</button> <button class="btn danger" data-delete="${v.id}">Eliminar</button></div>`).join("")}`;
  }
  app.innerHTML =
    '<div class="layout">' +
    sidebar(adminNav) +
    "<section>" +
    content +
    "</section></div>";
  app.querySelectorAll("[data-mod]").forEach((b) => {
    b.onclick = async () => {
      const [id, status] = b.dataset.mod.split(":");

      const e = eventosGestion.find((evento) => evento.id === Number(id));

      if (!e) return;

      const aprobar = status === "activo";
      const despublicar = e.status === "activo";

      const accion = aprobar
        ? "Aprobar"
        : despublicar
          ? "Despublicar"
          : "Rechazar";

      const mensaje = aprobar
        ? `¿Deseas aprobar el evento "${e.title}"? Estará disponible públicamente y se notificará al organizador.`
        : `¿Deseas ${accion.toLowerCase()} el evento "${e.title}"? Se notificará al organizador.`;

      const confirmado = await confirmarAccion(
        accion + " evento",
        mensaje,
        accion + " evento",
      );

      if (!confirmado) return;

      try {
    await gestionarEvento({
        action: "moderate",
        id: Number(id),
        status: status
    });

    await cargarEventosGestion();
    await cargarEventos();

    admin();

    notify("Estado del evento actualizado correctamente.", "success");

} catch (error) {
    notify(error.message, "error");
}
    };
  });
  async function actualizar(datos) {
    if (actualizar.busy) return;
    actualizar.busy = true;
    const controls = [...app.querySelectorAll("button, select, input, textarea")].filter(x => !x.disabled);
    controls.forEach(x => x.disabled = true);
    app.setAttribute("aria-busy", "true");
    try {
      await adminAPI(datos);
      await cargarCatalogos();
      await cargarAdministracion();
      await cargarEventosGestion();
      await cargarEventos();
      admin(view);
      const mensajes = {request:"Solicitud actualizada.",role:"Rol actualizado.",suspend:"Estado de la cuenta actualizado.",catalog_add:"Registro agregado.",catalog_edit:"Registro actualizado.",catalog_delete:"Registro eliminado.",news_add:"Noticia publicada.",news_delete:"Noticia retirada."};
      notify(mensajes[datos.action] || "Cambios guardados correctamente.", "success");
    } catch (error) {
      notify(error.message, "error");
      admin(view);
    } finally {
      actualizar.busy = false;
      controls.forEach(x => x.disabled = false);
      app.removeAttribute("aria-busy");
    }
  }
  app.querySelectorAll("[data-request]").forEach(b => {
    b.onclick = async () => {
      const [id,status] = b.dataset.request.split(":");
      await actualizar({ action:"request", id:Number(id), status });
    };
  });
  app.querySelectorAll("[data-role]").forEach(b => {
    b.onchange = () => actualizar({ action:"role", id:Number(b.dataset.role), role:b.value });
  });
  app.querySelectorAll("[data-suspend]").forEach(b => {
    b.onclick = () => actualizar({ action:"suspend", id:Number(b.dataset.suspend) });
  });
  if ($("#news-form")) $("#news-form").onsubmit = async e => {
    e.preventDefault();
    await actualizar({ action:"news_add", ...Object.fromEntries(new FormData(e.target)) });
  };
  app.querySelectorAll("[data-news]").forEach(b => {
    b.onclick = async () => {
      if (await confirmarAccion("Retirar noticia","¿Deseas retirar esta noticia?","Retirar")) {
        await actualizar({ action:"news_delete", id:Number(b.dataset.news) });
      }
    };
  });
  const key = view === "admincategorias" ? "categories" : "places";
  if ($("#catalog-form")) $("#catalog-form").onsubmit = async e => {
    e.preventDefault();
    await actualizar({ action:"catalog_add", key, name:new FormData(e.target).get("name") });
  };
  app.querySelectorAll("[data-edit]").forEach(b => {
    b.onclick = async () => {
      const id = Number(b.dataset.edit);
      const item = catalogos[key].find(x => Number(x.id) === id);
      const name = prompt("Nuevo nombre", item?.name)?.trim();
      if (name) await actualizar({ action:"catalog_edit", key, id, name });
    };
  });
  app.querySelectorAll("[data-delete]").forEach(b => {
    b.onclick = async () => {
      if (await confirmarAccion("Eliminar registro","¿Deseas eliminar este registro?","Eliminar")) {
        await actualizar({ action:"catalog_delete", key, id:Number(b.dataset.delete) });
      }
    };
  });
}
function route() {
  const [path, id] = (location.hash.slice(1) || "inicio")
    .split("?")[0]
    .split("/");
  $("#account").textContent = session ? "Mi cuenta" : "Entrar";
  $("#account").href = session ? "#perfil" : "#login";
  $("#nav").classList.remove("open");
  $("#mobile").setAttribute("aria-expanded", "false");
  document.querySelectorAll("nav a").forEach((a) => {
    const isActive = a.hash === "#" + path;

    a.classList.toggle("on", isActive);

    if (isActive) {
      a.setAttribute("aria-current", "page");
    } else {
      a.removeAttribute("aria-current");
    }
  });
  switch (path) {
    case "inicio":
      home();
      break;
    case "eventos":
      explore();
      break;
    case "categorias":
      app.innerHTML = "<h1>Categorías</h1>" + categoryLinks();
      break;
    case "detalle":
      detail(id);
      break;
    case "publico":
      profilePublic(id);
      break;
    case "calendario":
      calendar();
      break;
    case "mapa":
      mapPage();
      break;
    case "noticias":
      news();
      break;
    case "login":
    case "registro":
    case "recuperar":
      auth(path);
      break;
    case "perfil":
      profile();
      break;
    case "organizador":
    case "orgperfil":
    case "estadisticas":
    case "avisos":
      organizer(path);
      break;
    case "crear":
      eventForm(id);
      break;
    case "admin":
    case "solicitudes":
    case "usuarios":
    case "admincategorias":
    case "ubicaciones":
    case "adminnoticias":
    case "reportes":
      admin(path);
      break;
    default:
      home();
  }
  app.classList.remove("page-enter");
  void app.offsetWidth;
  app.classList.add("page-enter");
  const heading = app.querySelector("h1");

  document.title = heading
    ? heading.textContent + " | Vive el Casco"
    : "Vive el Casco";
  window.scrollTo(0, 0);
}
$("#mobile").onclick = () => {
  const open = $("#nav").classList.toggle("open");
  $("#mobile").setAttribute("aria-expanded", String(open));
};
window.addEventListener("hashchange", async () => {
  const hash = location.hash;
  if (session && ["#perfil", "#avisos", "#estadisticas", "#orgperfil"].includes(hash)) {
    await cargarCuenta();
  }
  if (session?.role === "admin" && ["#admin","#solicitudes","#usuarios","#reportes","#admincategorias","#ubicaciones","#adminnoticias"].includes(hash)) await cargarAdministracion();
  if (location.hash === hash) route();
});
async function iniciarAplicacion() {
  await cargarEventos();
  await cargarCatalogos();

  try {
    const respuesta = await fetch("api/auth.php", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!respuesta.ok) {
      throw new Error("Error al consultar la sesión");
    }

    const datos = await respuesta.json();

    session = datos.user;

    if (session) {
      session.id = Number(session.id);
    }
  } catch (error) {
    console.error(error);
    session = null;
  }
  await cargarEventosGestion();
  await cargarCuenta();
  await cargarAdministracion();
  route();
}
iniciarAplicacion();
// Permite saltar directamente al contenido principal
const skipLink = document.querySelector(".skip-link");

skipLink.addEventListener("click", function (event) {
  event.preventDefault();

  const contenido = document.getElementById("app");

  contenido.focus();
  contenido.scrollIntoView();
});
