/* Formato de números, fechas y teléfonos (es-PY) */
export const formatGs = n => `${n.toLocaleString('es-PY')} Gs`;

export const formatDate = (date = new Date()) =>
  date.toLocaleDateString('es-PY', { day: 'numeric', month: 'long', year: 'numeric' });

export function lastDayOfMonth() {
  const now = new Date();
  return formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
}

/** "595986150575" -> "+595 986 150 575" */
export function formatPhone(digits) {
  const m = String(digits).match(/^(\d{3})(\d{3})(\d{3})(\d{3})$/);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${digits}`;
}
