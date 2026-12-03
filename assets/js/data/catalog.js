/* ==========================================================================
   ATTX Detailing — Catálogo de servicios
   --------------------------------------------------------------------------
   Este es el ÚNICO lugar donde se editan precios, planes, extras, tarifas
   de traslado, contactos y consejos. La interfaz se genera a partir de
   estos datos, así que no hace falta tocar el HTML para actualizarlos.
   Precios en guaraníes (Gs), sin puntos.
   ========================================================================== */

export const catalog = {
  brand: {
    name: 'ATTX Detailing',
    // Punto de partida para calcular la distancia de traslado
    origin: { lat: -25.352944, lng: -57.471172 },
  },

  vehicles: {
    auto:      { label: 'Auto',          icon: 'car' },
    camioneta: { label: 'SUV/Camioneta', icon: 'truck' },
  },

  plans: {
    express: {
      tagline: 'Mantenimiento rápido',
      bestFor: 'Ideal para mantener un auto que ya está en buen estado.',
      name: 'Plan Express / Mant.',
      shortName: 'Plan Express',
      icon: 'zap',
      emoji: '⚡',
      badge: null,
      time: '2-3 horas',
      prices: { auto: 90000, camioneta: 130000 },
      benefits: [
        { label: 'Exterior', items: [
          'Pre-Lavado desincrustante',
          'Lavado de contacto con shampoo neutro',
          'Limpieza de cubiertas y llantas',
          'Revitalizador de cubiertas (Abrillantador)',
        ] },
        { label: 'Interior', items: ['Aspirado y limpieza (Nivel 1)'] },
      ],
    },
    detallado: {
      tagline: 'Equilibrio ideal',
      bestFor: 'Limpieza completa con protección y revitalización de plásticos.',
      name: 'Plan Detallado',
      shortName: 'Plan Detallado',
      icon: 'sparkles',
      emoji: '✨',
      badge: 'Recomendado',
      time: '3-4 horas',
      prices: { auto: 200000, camioneta: 250000 },
      benefits: [
        { label: 'Exterior', items: [
          'Pre-Lavado desincrustante',
          'Lavado de contacto con shampoo neutro',
          'Limpieza de cubiertas y llantas',
          'Revitalizador de cubiertas (Abrillantador)',
          'Detallado en caja de ruedas',
          'Recubrimiento hidrorreactivo en chapería y parabrisas frontal',
          'Revitalización de plásticos externos',
        ] },
        { label: 'Interior', items: [
          'Revitalización de plásticos internos',
          'Aspirado y limpieza (Nivel 2)',
        ] },
      ],
    },
    premium: {
      tagline: 'Protección máxima',
      bestFor: 'Renovación total con recubrimiento de silicio por hasta 12 meses.',
      name: 'Plan Premium+',
      shortName: 'Plan Premium+',
      icon: 'crown',
      emoji: '👑',
      badge: 'Plan Full',
      time: '5-6 horas',
      prices: { auto: 380000, camioneta: 460000 },
      benefits: [
        { label: 'Exterior', items: [
          'Pre-Lavado desincrustante',
          'Lavado de contacto con shampoo neutro',
          'Limpieza de cubiertas y llantas',
          'Revitalizador de cubiertas (Abrillantador)',
          'Detallado en caja de ruedas',
          'Recubrimiento hidrorreactivo en chapería y parabrisas frontal',
          'Revitalización de plásticos externos',
          'Remoción de contaminación por lluvia ácida en parabrisas frontal',
          'Remoción de capa asfáltica',
          'Recubrimiento a base de silicio (protección 12 meses)',
        ] },
        { label: 'Interior', items: [
          'Revitalización de plásticos internos',
          'Aspirado y limpieza profunda (Nivel 3)',
        ] },
      ],
    },
    interior: {
      tagline: 'Solo interior',
      bestFor: 'Renueva el interior completo: tapizados, techo y vidrios.',
      name: 'Interior Premium',
      shortName: 'Interior Premium',
      icon: 'droplets',
      emoji: '🫧',
      badge: 'Full Interior',
      time: '3-4 horas',
      prices: { auto: 380000, camioneta: 460000 },
      benefits: [
        { label: 'Interior completo', items: [
          'Limpieza, sanitización y desinfección de asientos (sin desmontaje) con aspirado integral, incluye tapizado de puertas y piso',
          'Limpieza de contacto y sanitización completa del techo interior',
          'Revitalización de plásticos internos',
          'Aspirado y limpieza profunda (Nivel 3)',
          'Limpieza de vidrios interiores',
          'Aromatización del interior',
        ] },
      ],
    },
  },

  // Sin plan elegido al abrir: la barra de total aparece recién cuando la persona elige uno
  defaultPlan: null,
  // Plan que se muestra centrado en el carrusel cuando todavía no hay ninguno elegido
  featuredPlan: 'detallado',

  extraGroups: [
    { id: 'exterior', label: 'Protección exterior', icon: 'shield' },
    { id: 'interior', label: 'Interior y acabados', icon: 'armchair' },
  ],

  extras: [
    {
      id: 'retrovisores',
      group: 'exterior',
      name: 'Remoción de lluvia ácida en retrovisores laterales',
      shortName: 'Lluvia ácida en retrovisores',
      description: 'Eliminación de residuos corrosivos y manchas adheridas.',
      prices: { auto: 50000, camioneta: 50000 },
    },
    {
      id: 'ventanillas',
      group: 'exterior',
      name: 'Remoción de lluvia ácida en ventanillas',
      shortName: 'Lluvia ácida en ventanillas',
      description: 'Eliminación de contaminación e impurezas incrustadas en el vidrio.',
      unitPrice: 30000,       // precio por ventanilla
      maxQty: 20,
    },
    {
      id: 'tapizados',
      group: 'interior',
      name: 'Limpieza integral de tapizados',
      shortName: 'Limpieza y desinfección de tapizados',
      description: 'Limpieza, sanitización y desinfección de asientos (sin desmonte) con aspirado integral. Incluye tapizado de puertas y alfombra inferior.',
      badge: 'Nuevo',
      prices: { auto: 200000, camioneta: 250000 },
      includedIn: ['interior'],
    },
    {
      id: 'techo',
      group: 'interior',
      name: 'Limpieza de techo',
      shortName: 'Limpieza de techo interior',
      description: 'Limpieza de contacto y sanitización completa del techo interior.',
      prices: { auto: 100000, camioneta: 100000 },
      includedIn: ['interior'],
    },
  ],

  // Tarifas de traslado por distancia (km en línea recta desde `origin`).
  // Más allá del último tramo se muestra "Consultar".
  transferTiers: [
    { maxKm: 1,  price: 0 },
    { maxKm: 3,  price: 10000 },
    { maxKm: 5,  price: 15000 },
    { maxKm: 7,  price: 20000 },
    { maxKm: 10, price: 25000 },
    { maxKm: 15, price: 35000 },
    { maxKm: 20, price: 50000 },
    { maxKm: 25, price: 65000 },
  ],

  contacts: [
    { label: 'WhatsApp · Tomás',   href: 'https://wa.me/595986150575',            icon: 'message-circle', whatsapp: '595986150575' },
    { label: 'WhatsApp · Mathias', href: 'https://wa.me/595983236082',            icon: 'message-circle', whatsapp: '595983236082' },
    { label: 'Instagram',          href: 'https://instagram.com/attx_detailing', icon: 'instagram' },
  ],
};
