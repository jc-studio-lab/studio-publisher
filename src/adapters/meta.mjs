// Adaptador Meta (Facebook Page + Instagram profesional) vía Graph API.
// Sin dependencias. Los tokens llegan por variables de entorno (secretos del entorno de la marca); nunca se registran.
const V = process.env.META_API_VERSION || 'v25.0';
const G = `https://graph.facebook.com/${V}`;

async function call(method, path, params, token) {
  const url = new URL(`${G}/${path}`);
  const body = new URLSearchParams({ ...params, access_token: token });
  const res = method === 'GET' ? await fetch(`${url}?${body}`) : await fetch(url, { method, body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(`Meta ${method} ${path}: ${res.status} ${json.error?.code ?? ''} ${json.error?.message ?? ''}`.trim()); // sin token ni cuerpo
  return json;
}

export async function publishInstagram({ igId, token, imageUrl, caption, story, aiGenerated }) {
  const params = { image_url: imageUrl };
  if (story) params.media_type = 'STORIES';
  else { params.caption = caption; if (aiGenerated) params.is_ai_generated = 'true'; }
  const c = await call('POST', `${igId}/media`, params, token);
  for (let i = 0; i < 12; i++) { // espera a que el contenedor esté listo (máx. ~1 min)
    const s = await call('GET', c.id, { fields: 'status_code' }, token);
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`Instagram contenedor ${s.status_code}`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  return (await call('POST', `${igId}/media_publish`, { creation_id: c.id }, token)).id;
}

export async function publishFacebook({ pageId, token, imageUrl, caption, story }) {
  if (story) { // historia de página: foto sin publicar + photo_stories (NO VERIFICADO: probar antes de depender de esto)
    const ph = await call('POST', `${pageId}/photos`, { url: imageUrl, published: 'false' }, token);
    return (await call('POST', `${pageId}/photo_stories`, { photo_id: ph.id }, token)).post_id ?? ph.id;
  }
  return (await call('POST', `${pageId}/photos`, { url: imageUrl, caption }, token)).post_id;
}
