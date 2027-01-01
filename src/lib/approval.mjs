// La aprobación queda atada al CONTENIDO: huella de cada publicación (campos + texto + bytes de la imagen).
// Si alguien cambia algo después de aprobar, la huella no coincide y no se publica.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, sha256File } from './hash.mjs';

export function loadCaption(root, post) {
  if (post.caption_file) return readFileSync(join(root, post.caption_file), 'utf8').trim();
  return (post.caption ?? '').trim();
}

export function fingerprint(root, post) {
  const caption = loadCaption(root, post);
  const core = {
    id: post.id, when: post.when, platforms: [...post.platforms].sort(),
    story: !!post.story, ai_generated: !!post.ai_generated,
    caption_sha256: sha256(caption), image: post.image, image_sha256: sha256File(join(root, post.image)),
  };
  return sha256(JSON.stringify(core));
}

export function buildLock(root, calendar) {
  const posts = {};
  for (const post of calendar.posts) if (post.status === 'approved') posts[post.id] = fingerprint(root, post);
  return { brand: calendar.brand, posts };
}

export function verifyPost(root, post, lock) {
  const expected = lock?.posts?.[post.id];
  if (!expected) return 'no está en el archivo de aprobación';
  return fingerprint(root, post) === expected ? null : 'el contenido cambió después de aprobarse';
}
