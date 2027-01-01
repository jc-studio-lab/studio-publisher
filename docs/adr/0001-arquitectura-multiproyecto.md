# ADR-0001 · Arquitectura multiproyecto de publicación (estado: PROPUESTA, pendiente de aprobación)

**Contexto.** Varios proyectos (MASI, RutaVigía, dropshipping, canal de YouTube) necesitan publicar contenido de forma autónoma, a costo US$0, con seguridad endurecida y sin mezclar cuentas ni secretos.

**Decisión propuesta.** Un motor compartido sin secretos (`studio-publisher`) + un repo por marca con su calendario, sus textos, sus imágenes y sus secretos en un *Environment* propio. Publica un flujo de GitHub Actions cada 15 min, solo lo aprobado.

**Alternativas.**
1. *Meta Business Suite a mano, por lotes:* cero código y cero riesgo, pero cada imagen la adjunta una persona. Sirve como plan B y se mantiene.
2. *Herramientas de terceros (Buffer, Hootsuite…):* de pago o con límites; meten un proveedor más con acceso a las cuentas. Descartado por costo y superficie.
3. *Un solo repo con todas las marcas:* más simple, pero un fallo o filtración toca todas. Descartado.
Por qué la más simple (1) no basta: no es autónoma; exige presencia humana por cada publicación.

**Consecuencias.** Coste US$0. Retrasos de minutos por el cron de Actions. Los videos en TikTok y YouTube quedan privados hasta pasar la auditoría de cada plataforma (verificar YouTube).
**Aprobación del dueño:** el único «sí» es fusionar el PR que trae `approvals/<mes>.lock.json` (rama protegida). Un *Environment* con revisor obligatorio NO sirve aquí: pediría permiso en cada ejecución del cron.

**Reversión.** Desactivar el flujo o borrar el token; lo programado en Meta Business Suite no se toca.

**Pendiente de verificar.** Si Meta exige revisión de la app para publicar en la propia cuenta; `photo_stories` de Facebook; cuota y auditoría de YouTube.
