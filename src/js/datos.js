// Datos ficticios del prototipo original. Las fechas se adaptan a la demostración.
function dateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-CA");
}

const cats = [
  "Cultural",
  "Gastronómico",
  "Histórico",
  "Musical",
  "Artístico",
  "Religioso",
  "Turístico",
];

const initial = [
  {
    id: 1,
    title: "Festival Cultural del Casco",
    category: "Cultural",
    date: "2026-11-06",
    time: "17:00",
    place: "Plaza de la Independencia",
    price: 0,
    organizer: "Colectivo Casco Vivo",
    contact: "cultura@ejemplo.test",
    desc: "Música, talleres y exposiciones para celebrar el patrimonio cultural del Casco Antiguo.",
    image: "assets/evento-1.svg",
    status: "activo",
    owner: "demo",
  },
  {
    id: 2,
    title: "Ruta histórica por San Felipe",
    category: "Histórico",
    date: "2026-11-08",
    time: "09:00",
    place: "Plaza de Francia",
    price: 10,
    organizer: "Guías del Casco",
    contact: "guias@ejemplo.test",
    desc: "Recorrido guiado por calles, plazas y edificios históricos de San Felipe.",
    image: "assets/evento-2.svg",
    status: "activo",
    owner: "demo",
  },
  {
    id: 3,
    title: "Jazz bajo las estrellas",
    category: "Musical",
    date: "2026-11-12",
    time: "19:30",
    place: "Plaza Herrera",
    price: 15,
    organizer: "Comercio A",
    contact: "jazz@ejemplo.test",
    desc: "Noche de jazz en vivo con artistas locales en el corazón del Casco.",
    image: "assets/evento-3.svg",
    status: "activo",
    owner: "demo",
  },
  {
    id: 4,
    title: "Feria gastronómica del Casco",
    category: "Gastronómico",
    date: "2026-11-14",
    time: "12:00",
    place: "Plaza Bolívar",
    price: 0,
    organizer: "Grupo B",
    contact: "feria@ejemplo.test",
    desc: "Sabores panameños, emprendimientos locales y experiencias culinarias.",
    image: "assets/evento-4.svg",
    status: "activo",
    owner: "demo",
  },
  {
    id: 5,
    title: "Exposición de arte contemporáneo",
    category: "Artístico",
    date: "2026-11-15",
    time: "11:00",
    place: "Casa Góngora",
    price: 0,
    organizer: "Galería Urbana",
    contact: "arte@ejemplo.test",
    desc: "Exposición de pintura, fotografía y artes visuales.",
    image: "assets/evento-5.svg",
    status: "activo",
    owner: "demo",
  },
  {
    id: 6,
    title: "Concierto por aprobar",
    category: "Musical",
    date: "2026-11-20",
    time: "18:00",
    place: "Plaza Herrera",
    price: 0,
    organizer: "Comercio A",
    contact: "demo@ejemplo.test",
    desc: "Propuesta de concierto pendiente de aprobación.",
    image: "assets/evento-6.svg",
    status: "pendiente",
    owner: "organizador@demo.test",
  },
  {
    id: 7,
    title: "Feria cultural por aprobar",
    category: "Cultural",
    date: "2026-11-21",
    time: "10:00",
    place: "Plaza Bolívar",
    price: 0,
    organizer: "Grupo B",
    contact: "demo@ejemplo.test",
    desc: "Solicitud de feria cultural pendiente de revisión.",
    image: "assets/evento-7.svg",
    status: "pendiente",
    owner: "organizador@demo.test",
  },
];
initial.forEach((event, index) => {
  event.date = dateAfter(index + 2);
  event.endDate = event.date;
  event.endTime = "23:00";
  event.access = event.price ? "pagado" : "libre";
  event.views = 0;
});
