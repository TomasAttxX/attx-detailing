/* Formato de números y fechas (es-PY) */
export const formatGs = n => `${n.toLocaleString('es-PY')} Gs`;

export function lastDayOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toLocaleDateString('es-PY', { day: 'numeric', month: 'long', year: 'numeric' });
}
