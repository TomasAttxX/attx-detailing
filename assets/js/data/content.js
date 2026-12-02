/* ==========================================================================
   ATTX Detailing — Contenido de la página (textos editables)
   Pasos, preguntas frecuentes, asistente de planes y consejos.
   Los precios y planes están en catalog.js.
   ========================================================================== */
import { catalog } from './catalog.js';
import { formatGs } from '../core/format.js';

/* "Cómo funciona" */
export const steps = [
  { icon: 'car',           title: 'Elegí tu vehículo', text: 'Auto o SUV/camioneta: el precio se ajusta al tamaño.' },
  { icon: 'sparkles',      title: 'Elegí tu plan',     text: 'Compará los planes o dejá que el asistente te recomiende uno.' },
  { icon: 'map-pin',       title: 'Calculá el traslado', text: 'Con tu ubicación o dirección, vemos el costo de ir hasta vos.' },
  { icon: 'message-circle', title: 'Enviá tu presupuesto', text: 'Mandanos el detalle por WhatsApp y coordinamos el turno.' },
];

/* Preguntas frecuentes (los datos numéricos salen del catálogo) */
export const faq = [
  {
    q: '¿Cuánto tarda cada servicio?',
    a: () => 'El tiempo depende del plan: ' + Object.values(catalog.plans).map(p => `${p.shortName} ${p.time}`).join(', ') + '.',
  },
  {
    q: '¿El precio del cotizador es final?',
    a: () => 'Es un presupuesto estimado. Puede variar según el estado real del vehículo, y lo confirmamos con vos por WhatsApp antes de empezar.',
  },
  {
    q: '¿Hasta cuándo es válido el presupuesto?',
    a: () => 'Cada presupuesto indica su fecha de validez: hasta el último día del mes en que lo generás.',
  },
  {
    q: '¿Cómo se calcula el traslado?',
    a: () => {
      const tiers = catalog.transferTiers;
      const last = tiers[tiers.length - 1];
      return `Medimos la distancia en línea recta desde nuestro punto de partida hasta tu ubicación. Hasta ${tiers[0].maxKm} km no tiene costo, y va de ${formatGs(tiers[1].price)} a ${formatGs(last.price)} hasta ${last.maxKm} km. Pasados los ${last.maxKm} km, consultanos el precio.`;
    },
  },
  {
    q: '¿Qué diferencia hay entre Auto y SUV/Camioneta?',
    a: () => 'El tamaño del vehículo cambia el tiempo y los productos que usamos, por eso algunos planes y extras tienen precio distinto para cada uno.',
  },
  {
    q: '¿Qué incluye el Plan Interior Premium?',
    a: () => 'Es un servicio exclusivo del interior: limpieza y sanitización de asientos y tapizados, techo interior, vidrios interiores y aromatización. Por eso los extras de tapizados y techo ya vienen incluidos.',
  },
  {
    q: '¿Puedo agregar extras a cualquier plan?',
    a: () => 'Sí, a los planes Detallado y Premium+. El Plan Express es de mantenimiento rápido y no admite extras; el Interior Premium ya incluye los suyos.',
  },
  {
    q: '¿Qué es la lluvia ácida y por qué la removemos?',
    a: () => 'Son residuos y manchas minerales que quedan adheridos a vidrios y chapería con la lluvia y el polvo. Con el tiempo se incrustan y opacan la superficie, por eso ofrecemos su remoción como extra.',
  },
  {
    q: '¿Cómo reservo mi turno?',
    a: () => 'Armá tu presupuesto en el cotizador y tocá “Enviar por WhatsApp”. Nos llega el detalle completo y coordinamos el día y el horario.',
  },
];

/* Asistente "¿Qué plan me conviene?" */
export const advisor = {
  questions: [
    {
      id: 'zone',
      title: '¿Qué querés limpiar?',
      options: [
        { value: 'both',     icon: 'car',      label: 'Interior y exterior', hint: 'Una renovación completa del vehículo.' },
        { value: 'interior', icon: 'armchair', label: 'Solo el interior',    hint: 'Asientos, techo, plásticos y vidrios.' },
      ],
    },
    {
      id: 'goal',
      title: '¿Qué estás buscando?',
      showIf: answers => answers.zone === 'both',
      options: [
        { value: 'maintain', icon: 'zap',      label: 'Mantener lo que ya está bien', hint: 'Mi vehículo se detalló hace poco.' },
        { value: 'renew',    icon: 'sparkles', label: 'Renovarlo',                    hint: 'Hace tiempo que no recibe un buen detallado.' },
        { value: 'protect',  icon: 'crown',    label: 'Máxima protección',            hint: 'Quiero el mejor resultado y que dure.' },
      ],
    },
  ],
  recommend: answers => {
    if (answers.zone === 'interior') return { plan: 'interior', reason: 'Es el plan pensado para renovar solo el interior, con tapizados y techo incluidos.' };
    return {
      maintain: { plan: 'express',   reason: 'Es el mantenimiento ideal para un vehículo que ya está en buen estado.' },
      renew:    { plan: 'detallado', reason: 'Combina limpieza completa, protección y revitalización de plásticos.' },
      protect:  { plan: 'premium',   reason: 'Suma recubrimiento de silicio con hasta 12 meses de protección y limpieza profunda.' },
    }[answers.goal];
  },
};

/* Consejos de cuidado */
export const tips = [
    { icon: 'sun',          tone: 'amber',  title: 'Protegé tu vehículo del sol',          text: 'Recomendamos estacionar en sombra o garaje para preservar el brillo, la pintura y la durabilidad de tus recubrimientos.' },
    { icon: 'droplet',      tone: 'sky',    title: 'Lavado regular',                       text: 'Lavá tu vehículo cada 2 semanas para mantener la protección y el brillo impecable.' },
    { icon: 'flask-conical',tone: 'green',  title: 'Productos que marcan la diferencia',   text: 'Usá únicamente shampoo pH neutro y productos compatibles con los tratamientos de ATTX Detailing para asegurar resultados duraderos.' },
    { icon: 'sparkles',     tone: 'gold',   title: 'Mantenimiento profesional',            text: 'Un detallado profesional cada 2 o 3 meses garantiza máxima protección, estética y conservación de los recubrimientos.' },
    { icon: 'zap',          tone: 'slate',  title: 'Plan Express: mantenimiento eficiente', text: 'Ideal para mantenimiento quincenal: lavado completo + aspirado rápido. Perfecto para mantener el resultado de un detallado anterior sin gastar de más.' },
    { icon: 'star',         tone: 'blue',   title: 'Plan Detallado: nuestro estándar',     text: 'El equilibrio perfecto entre protección y estética. Incluye recubrimiento hidrorrepelente y revitalización de plásticos; el más elegido por nuestros clientes.' },
    { icon: 'crown',        tone: 'gold',   title: 'Plan Premium+: nivel ATTX',            text: 'Protección avanzada con recubrimiento a base de silicio (hasta 12 meses). Incluye remoción de lluvia ácida y limpieza profunda nivel 3. El máximo estándar.' },
    { icon: 'target',       tone: 'green',  title: 'Recomendación de la casa',             text: 'Una combinación completa para interior y exterior, ideal si tu vehículo necesita una renovación total.' },
  ];
