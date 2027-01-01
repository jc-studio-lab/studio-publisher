// Selecciona publicaciones vencidas: ya llegó su hora, dentro de una ventana, y sin estado previo.
export function selectDue(posts, now, state, windowMinutes = 180) {
  const out = [];
  for (const post of posts) {
    if (post.status !== 'approved') continue;
    const t = Date.parse(post.when);
    const ageMin = (now - t) / 60000;
    if (ageMin < 0 || ageMin > windowMinutes) continue;
    const done = state[post.id] ?? {};
    const platforms = post.platforms.filter((p) => !done[p]);
    if (platforms.length) out.push({ post, platforms });
  }
  return out;
}

// Marcas 'pending' = se intentó y no se confirmó. Nunca se reintenta solo: evita publicar dos veces.
export function pendingMarks(state) {
  const found = [];
  for (const [id, byPlatform] of Object.entries(state)) for (const [p, v] of Object.entries(byPlatform)) if (v?.status === 'pending') found.push(`${id}/${p}`);
  return found;
}
