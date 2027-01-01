# studio-publisher

Motor compartido, **sin dependencias, sin secretos y sin contenido**. Lo usan los repos de cada marca (`masi-social`, …).

```
node src/cli.mjs check   --root <repo-de-marca>            # guardias + huellas, sin publicar
node src/cli.mjs approve --root <repo-de-marca> 2027-01    # genera approvals/2027-01.lock.json
node src/cli.mjs publish --root <repo-de-marca> --state <published.json> [--dry-run]
npm test
```

Estructura: `src/lib/guards.mjs` (reglas de marca), `approval.mjs` (huella del contenido), `due.mjs` (qué toca publicar), `adapters/meta.mjs` (Facebook + Instagram).
Decisiones: `docs/adr/`. Seguridad: `SECURITY.md`.
