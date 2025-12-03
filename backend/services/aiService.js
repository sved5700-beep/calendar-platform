export async function generateEventDescription(title) {
  const t = (title || '').trim();
  if (!t) {
    return 'Автоматичний опис події. Згенеровано ШІ.';
  }
  return `Автоматичний опис події: ${t}. Згенеровано ШІ.`;
}
