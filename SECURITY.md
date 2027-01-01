# Seguridad · studio-publisher

- Este repo es público y **no contiene secretos, contenido ni datos personales**. Nunca se suben tokens, ni siquiera de prueba.
- Los tokens viven solo en *Environments* de cada repo de marca (`<marca>-prod`), con permisos mínimos.
- El flujo no usa acciones de terceros (solo `git` y `node` del ejecutor) para reducir la cadena de suministro.
- Cada marca fija la versión exacta del motor con `PUBLISHER_REF` (un commit), nunca una rama.
- Una publicación solo sale si: está `approved`, pasa las guardias de marca y su huella coincide con `approvals/<mes>.lock.json`.
- Ante un intento sin confirmar (`pending`) el motor se detiene: se revisa a mano antes de seguir (evita duplicados).
- Pausa general: variable `PAUSE=true` en el repo de la marca.
- Reportar vulnerabilidades: escribir al dueño del repo por canal privado (no abrir un issue público con detalles).
