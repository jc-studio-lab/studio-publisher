// Guardias de marca: reglas que se revisan ANTES de aprobar y ANTES de publicar.
// Las reglas viven en brand.json de cada marca; el motor solo las aplica.

const IMAGE_EXT = /\.(jpe?g)$/i; // la API de Instagram acepta solo JPEG para imágenes

export function checkPost(post, brand, caption) {
  const errors = [];
  const platforms = post.platforms ?? [];
  if (!post.id || !/^[a-z0-9][a-z0-9-]{2,80}$/.test(post.id)) errors.push('id inválido (minúsculas, números y guiones)');
  if (Number.isNaN(Date.parse(post.when ?? ''))) errors.push('when inválido (usa ISO 8601 con zona, ej. 2027-01-02T10:00:00-05:00)');
  if (!platforms.length) errors.push('sin plataformas');
  for (const p of platforms) if (!brand.platforms?.includes(p)) errors.push(`plataforma no permitida para esta marca: ${p}`);
  if (!post.image || !IMAGE_EXT.test(post.image)) errors.push('la imagen debe ser JPEG (.jpg/.jpeg)');
  if (post.image && (post.image.includes('..') || post.image.startsWith('/'))) errors.push('ruta de imagen no permitida');
  if (typeof caption !== 'string' || !caption.trim()) errors.push('texto vacío');

  const rules = brand.rules ?? {};
  const text = caption ?? '';
  if (rules.maxCaptionLength && text.length > rules.maxCaptionLength) errors.push(`texto de ${text.length} caracteres (máx. ${rules.maxCaptionLength})`);
  if (rules.maxHashtags && (text.match(/#\p{L}[\p{L}\p{N}_]*/gu) ?? []).length > rules.maxHashtags) errors.push(`más de ${rules.maxHashtags} hashtags`);
  for (const rule of rules.forbidden ?? []) {
    if (rule.platforms && !rule.platforms.some((p) => platforms.includes(p))) continue;
    if (new RegExp(rule.pattern, 'iu').test(text)) errors.push(`regla de marca: ${rule.reason}`);
  }
  for (const req of rules.required ?? []) {
    if (req.whenTag && !(post.tags ?? []).includes(req.whenTag)) continue;
    if (!new RegExp(req.pattern, 'iu').test(text)) errors.push(`falta: ${req.reason}`);
  }
  return errors;
}
