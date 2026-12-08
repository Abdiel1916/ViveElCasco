// Estado de demostración: no almacenar contraseñas ni información real.
const $ = (selector) => document.querySelector(selector);
const app = $("#app");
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
function notify(message) {
  $("#toast").textContent = message;
  $("#toast").style.display = "block";
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => ($("#toast").style.display = "none"), 3000);
}
function active() {
  for (const e of state.events) {
    if (e.status === "activo" && (e.endDate || e.date) < today())
      e.status = "finalizado";
  }
  save();
  return state.events.filter((e) => e.status === "activo");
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
  e.views = (e.views || 0) + 1;
  save();
  app.innerHTML = `${link("eventos", "← Volver a eventos", "secondary")}
        <img class="detail-cover" src="${esc(e.image)}" alt="Ilustración de ${esc(e.title)}">
        <h1>${esc(e.title)}</h1><p>${esc(e.category)} · Organiza: <a href="#publico/${e.id}"><u>${esc(e.organizer)}</u></a></p>
        <div class="detail-cols"><section class="panel warm"><h2>Descripción</h2><p>${esc(e.desc)}</p>
        <p>Acceso: ${price(e)} ${e.access === "inscripcion" ? "· Requiere inscripción previa" : ""}</p><p>Contacto: ${esc(e.contact)}</p></section>
        <section class="panel"><h2>Fecha y horario</h2><p>${dateRange(e)} · ${esc(e.time || "Todo el día")}${e.time && e.endTime ? " – " + esc(e.endTime) : ""}</p><h2>Ubicación</h2><p>${esc(e.place)}, Casco Antiguo</p>
        <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place + ", Casco Antiguo Panamá")}" target="_blank" rel="noopener">Cómo llegar ↗</a></section></div>
        <h2>Galería</h2><div class="gallery">${[e.image, ...(e.gallery || [])].map((src) => `<img src="${esc(src)}" alt="Ilustración del evento">`).join("")}</div>
        <div class="actions"><button class="btn" id="share">Compartir</button><button class="btn secondary" id="favorite">♡ Guardar evento</button></div>`;
  $("#share").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      notify("Enlace copiado");
    } catch {
      prompt("Copia el enlace", location.href);
    }
  };
  $("#favorite").onclick = () => addFavorite(e.id);
}
function addFavorite(id) {
  if (!session) {
    pendingFavorite = id;
    go("login");
    return;
  }
  const f = (state.favorites[session.id] ||= []);
  if (!f.includes(id)) f.push(id);
  save();
  notify("Evento guardado");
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
  app.innerHTML = `<section class="auth panel"><h1>${register ? "Crear cuenta" : recover ? "Recuperar contraseña" : "Iniciar sesión"}</h1>
        <p class="notice">Usa únicamente datos ficticios. Esta pantalla simula la autenticación.</p>
        <form id="auth-form" novalidate>
        <p id="auth-error" class="form-error" role="alert"></p>
        ${register ? '<label class="field">Nombre<input name="name" required></label>' : ""}
        <label class="field">Correo electrónico<input name="email" type="email" required></label>
        ${recover ? "" : '<label class="field">Contraseña de demostración<input name="password" required type="password" minlength="6"></label>'}
        ${register ? '<label class="field">Tipo de cuenta<select name="role"><option value="usuario">Usuario</option><option value="organizador">Solicitar rol organizador</option></select></label>' : ""}
        <button class="btn">${recover ? "Simular recuperación" : register ? "Registrarme" : "Entrar"}</button></form>
        <div class="actions"><a href="#registro">Crear cuenta</a><a href="#recuperar">Recuperar contraseña</a><a href="#login">Iniciar sesión</a></div>
        ${mode === "login" ? '<div class="notice"><strong>Accesos de demostración</strong><p>usuario@demo.test<br>organizador@demo.test<br>admin@demo.test</p><p>Contraseña para todos: Demo123!</p></div>' : ""}</section>`;
  $("#auth-form").onsubmit = (e) => {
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

    if (!recover && data.password.length < 6) {
      error.textContent = "La contraseña debe tener al menos 6 caracteres.";
      return;
    }
    if (recover) {
      notify("Simulación: no se envía correo real");
      go("login");
      return;
    }
    if (register) {
      if (data.password !== "Demo123!") {
        error.textContent = "Utiliza Demo123! como contraseña de demostración.";
        return;
      }
      if (
        state.users.some(
          (u) => u.email.toLowerCase() === data.email.trim().toLowerCase(),
        )
      ) {
        error.textContent = "Este correo electrónico ya está registrado.";
        return;
      }
      const u = {
        id: Date.now(),
        name: data.name,
        email: data.email,
        role: "usuario",
      };
      state.users.push(u);
      if (data.role === "organizador")
        state.requests.push({ ...u, status: "pendiente" });
      session = u;
      save();
    } else {
      session = state.users.find(
        (u) =>
          u.email === data.email &&
          data.password === "Demo123!" &&
          !u.suspended,
      );
      if (!session) {
        error.textContent = "Correo electrónico o contraseña incorrectos.";
        return;
      }
    }
    if (pendingFavorite) {
      addFavorite(pendingFavorite);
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
function logout() {
  session = null;
  go("inicio");
  notify("Sesión cerrada");
}
function profile() {
  if (!guard()) return;
  const saved = state.favorites[session.id] || [];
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
  $("#profile-form").onsubmit = (e) => {
    e.preventDefault();
    session.name = new FormData(e.target).get("name");
    save();
    notify("Perfil actualizado");
  };
  app.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        state.favorites[session.id] = saved.filter(
          (id) => id !== +b.dataset.remove,
        );
        save();
        profile();
      }),
  );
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
  const mine = state.events.filter((e) => e.owner === session.email);
  let content = "";
  if (view === "estadisticas")
    content =
      "<h1>Estadísticas</h1>" +
      mine
        .map(
          (e) =>
            `<div class="panel">${esc(e.title)} · Visitas: ${e.views || 0} · Favoritos: ${Object.values(state.favorites).filter((f) => f.includes(e.id)).length}</div>`,
        )
        .join("");
  else if (view === "avisos")
    content =
      "<h1>Notificaciones</h1>" +
      state.notices
        .filter((n) => n.owner === session.email)
        .map((n) => `<p class="panel">${esc(n.text)}</p>`)
        .join("");
  else if (view === "orgperfil")
    content = `<h1>Perfil público</h1><form id="org-profile" class="panel"><label class="field">Nombre comercial<input name="name" required value="${esc(session.name)}"></label><label class="field">Descripción<textarea name="bio">${esc(session.bio)}</textarea></label><button class="btn">Guardar</button></form>`;
  else
    content = `<h1>Panel del organizador</h1><div class="stats">${["activo", "pendiente", "finalizado"].map((s) => `<div class="stat">${s}<strong>${mine.filter((e) => e.status === s).length}</strong></div>`).join("")}</div><div class="actions">${link("crear", "+ Crear evento")}</div><section class="panel scroll"><h2>Mis eventos</h2><table><thead><tr><th>Evento</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${mine.map((e) => `<tr><td>${esc(e.title)}</td><td>${fmt(e.date)}</td><td>${esc(e.status)}</td><td>${link("crear/" + e.id, "Editar", "secondary")} <button class="btn danger" data-cancel="${e.id}">Cancelar</button></td></tr>`).join("")}</tbody></table></section>`;
  app.innerHTML =
    '<div class="layout">' +
    sidebar(orgNav) +
    "<section>" +
    content +
    "</section></div>";
  if ($("#org-profile"))
    $("#org-profile").onsubmit = (e) => {
      e.preventDefault();
      Object.assign(session, Object.fromEntries(new FormData(e.target)));
      save();
      notify("Perfil actualizado");
    };
  app.querySelectorAll("[data-cancel]").forEach(
    (b) =>
      (b.onclick = () => {
        if (confirm("¿Cancelar evento?")) {
          mine.find((e) => e.id === +b.dataset.cancel).status = "cancelado";
          save();
          organizer();
        }
      }),
  );
}
function eventForm(id) {
  if (!guard("organizador")) return;
  const e =
    state.events.find((x) => x.id === +id && x.owner === session.email) || {};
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
  $("#event-form").onsubmit = (ev) => {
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

    // Guardar el evento
    const payload = {
      ...d,
      price: Number(d.price),
      owner: session.email,
      status: "pendiente",
    };

    if (e.id) {
      Object.assign(e, payload);
    } else {
      state.events.push({
        id: Date.now(),
        views: 0,
        ...payload,
      });
    }

    save();
    go("organizador");
    notify("Evento pendiente de aprobación");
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
    content = `<h1>Panel administrativo</h1><p class="notice">Solicitudes pendientes: ${state.events.filter((e) => e.status === "pendiente").length}</p><section class="panel scroll"><h2>Moderación de eventos</h2><table><thead><tr><th>Evento</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${state.events.map((e) => `<tr><td>${esc(e.title)}<p>${esc(e.desc)}</p></td><td>${esc(e.status)}</td><td>${e.status === "pendiente" ? `<button class="btn good" data-mod="${e.id}:activo">Aprobar</button> <button class="btn danger" data-mod="${e.id}:rechazado">Rechazar</button>` : e.status === "activo" ? `<button class="btn danger" data-mod="${e.id}:rechazado">Despublicar</button>` : ""}</td></tr>`).join("")}</tbody></table></section>`;
  else if (view === "solicitudes")
    content =
      "<h1>Solicitudes de organizadores</h1>" +
      state.requests
        .map(
          (r) =>
            `<div class="panel">${esc(r.name)} · ${esc(r.status)} ${r.status === "pendiente" ? `<button class="btn" data-request="${r.id}:aprobado">Aprobar</button> <button class="btn danger" data-request="${r.id}:rechazado">Rechazar</button>` : ""}</div>`,
        )
        .join("");
  else if (view === "usuarios")
    content =
      "<h1>Usuarios y roles</h1>" +
      state.users
        .filter((u) => u.id !== session.id)
        .map(
          (u) =>
            `<div class="panel">${esc(u.name)} · ${esc(u.email)} <select aria-label="Rol" data-role="${u.id}">${options(["usuario", "organizador", "admin"], u.role)}</select> <button class="btn secondary" data-suspend="${u.id}">${u.suspended ? "Activar" : "Suspender"}</button></div>`,
        )
        .join("");
  else if (view === "reportes")
    content = `<h1>Reportes generales</h1><div class="stats"><div class="stat">Usuarios<strong>${state.users.length}</strong></div><div class="stat">Eventos<strong>${state.events.length}</strong></div><div class="stat">Activos<strong>${active().length}</strong></div></div>`;
  else if (view === "adminnoticias")
    content = `<h1>Gestionar noticias</h1><form id="news-form" class="panel"><label class="field">Título<input name="title" required></label><label class="field">Contenido<textarea name="text" required></textarea></label><button class="btn">Publicar</button></form>${state.news.map((n) => `<div class="panel">${esc(n.title)} <button class="btn danger" data-news="${n.id}">Retirar</button></div>`).join("")}`;
  else {
    const key = view === "admincategorias" ? "categories" : "places";
    content = `<h1>${key === "categories" ? "Categorías" : "Ubicaciones"}</h1><form id="catalog-form" class="panel"><label class="field">Nombre<input name="name" required></label><button class="btn">Agregar</button></form>${state[key].map((v, i) => `<div class="panel">${esc(v)} <button class="btn secondary" data-edit="${i}">Editar</button> <button class="btn danger" data-delete="${i}">Eliminar</button></div>`).join("")}`;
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

      const e = state.events.find((evento) => evento.id === Number(id));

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

      e.status = status;

      state.notices.push({
        owner: e.owner,
        title: e.title,
        status: despublicar ? "despublicado" : status,
        text: e.title + ": " + status,
        date: new Date().toISOString(),
        read: false,
      });

      save();
      admin();

      notify("Estado del evento actualizado correctamente.");
    };
  });
  app.querySelectorAll("[data-request]").forEach(
    (b) =>
      (b.onclick = () => {
        const [id, status] = b.dataset.request.split(":");
        const r = state.requests.find((r) => r.id === +id);
        r.status = status;
        const u = state.users.find((u) => u.id === +id);
        if (u && status === "aprobado") u.role = "organizador";
        save();
        admin(view);
      }),
  );
  app.querySelectorAll("[data-role]").forEach(
    (b) =>
      (b.onchange = () => {
        state.users.find((u) => u.id === +b.dataset.role).role = b.value;
        save();
        notify("Rol actualizado");
      }),
  );
  app.querySelectorAll("[data-suspend]").forEach(
    (b) =>
      (b.onclick = () => {
        const u = state.users.find((x) => x.id === +b.dataset.suspend);
        u.suspended = !u.suspended;
        save();
        admin(view);
      }),
  );
  if ($("#news-form"))
    $("#news-form").onsubmit = (e) => {
      e.preventDefault();
      state.news.push({
        id: Date.now(),
        ...Object.fromEntries(new FormData(e.target)),
      });
      save();
      admin(view);
    };
  app.querySelectorAll("[data-news]").forEach(
    (b) =>
      (b.onclick = () => {
        state.news = state.news.filter((n) => n.id !== +b.dataset.news);
        save();
        admin(view);
      }),
  );
  const key = view === "admincategorias" ? "categories" : "places",
    field = key === "categories" ? "category" : "place";
  if ($("#catalog-form"))
    $("#catalog-form").onsubmit = (e) => {
      e.preventDefault();
      const name = new FormData(e.target).get("name").trim();
      if (name && !state[key].includes(name)) state[key].push(name);
      save();
      admin(view);
    };
  app.querySelectorAll("[data-edit]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = +b.dataset.edit,
          old = state[key][i],
          name = prompt("Nuevo nombre", old)?.trim();
        if (name && !state[key].includes(name)) {
          state[key][i] = name;
          state.events.forEach((e) => {
            if (e[field] === old) e[field] = name;
          });
          save();
          admin(view);
        }
      }),
  );
  app.querySelectorAll("[data-delete]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = +b.dataset.delete;
        if (state.events.some((e) => e[field] === state[key][i])) {
          notify("No se puede eliminar: existen eventos asociados");
          return;
        }
        state[key].splice(i, 1);
        save();
        admin(view);
      }),
  );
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
window.addEventListener("hashchange", route);
route();

// Permite saltar directamente al contenido principal
const skipLink = document.querySelector(".skip-link");

skipLink.addEventListener("click", function (event) {
  event.preventDefault();

  const contenido = document.getElementById("app");

  contenido.focus();
  contenido.scrollIntoView();
});
