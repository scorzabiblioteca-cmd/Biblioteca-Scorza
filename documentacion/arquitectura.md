# Arquitectura y decisiones

## Datos
- **SQL directo** con `pg` + Zod (sin ORM): `database/schema.sql` es la fuente de verdad. Consultas siempre parametrizadas.
- **CANTIDAD** → tabla `existencias` (libro+ubicación+total); **INDIVIDUAL** → una fila por copia en `ejemplares`.
  Disponibles/prestados se **calculan** (vista `v_stock_libro`), nunca se almacenan.
- Un detalle de préstamo = una unidad. Un índice único parcial impide dos préstamos activos del mismo ejemplar;
  `SELECT … FOR UPDATE` evita carreras.
- `historial_ejemplares`, `movimientos_existencias` y `auditoria` son de solo inserción (trigger `bloquear_modificacion`).
- Estado `DANADO` sin ñ en BD/API; la etiqueta visible es «Dañado».
- El QR no se guarda: se genera desde `codigo_interno`. `qr_generado_en` registra la última generación.
- Zona horaria de negocio `America/Lima`: «vencido» y «por vencer» se calculan con `(now() AT TIME ZONE 'America/Lima')::date`.

## Autenticación y contraseñas
- JWT (12 h, configurable con `JWT_EXPIRES_IN`) firmado con `JWT_SECRET` (HS256); contraseñas con bcrypt (coste 12);
  bloqueo de 15 min tras 5 intentos fallidos. El usuario se revalida contra la BD en cada petición (un usuario
  desactivado pierde acceso de inmediato).
- El mismo token viaja como cookie httpOnly `bs_token` (web) o `Authorization: Bearer` (Android); `getSession` acepta ambas.
- **Recuperación de contraseña**: `forgot-password` genera un código de 6 dígitos, lo guarda **hasheado** en `password_resets`
  (vigencia 15 min, un código activo por usuario) y lo envía por **Gmail API**. `verify-reset-code` valida el código
  (máx. 5 intentos) y emite un *ticket* JWT de 10 min; `reset-password` cambia la clave con ese ticket y desbloquea la cuenta.
  Los tickets llevan `purpose: password_reset` y **no** sirven como sesión.
- El correo se envía con OAuth 2.0 (refresh token) mediante `web/src/lib/mailer.ts`; el `GOOGLE_REFRESH_TOKEN` se obtiene
  con `npm run gmail:auth` y se guarda en `.env.local`.

## Notificaciones
- Tabla `notificaciones` con `clave_unica` y `UNIQUE (usuario_id, clave_unica)` para no duplicar avisos.
- `notificar()` inserta la notificación para todos los usuarios ADMIN/BIBLIOTECARIO activos. Los eventos de préstamo,
  devolución y cambios de inventario generan avisos; además, `GET /api/notificaciones` genera al vuelo los avisos de
  **vencidos** y **por vencer** (próximos 2 días).

## Archivos y exportaciones
- **Cloudinary**: la app pide una firma al servidor y sube directo; el `API_SECRET` nunca sale del servidor.
- **Importación CSV** de libros: detecta cabecera y separador (`,`/`;`/tabulador, admite `sep=`), normaliza ISBN, crea
  editorial/categoría/autor si no existen y reporta errores/advertencias por fila. Límite 5 MB / 1000 filas.
- **Reportes** en JSON, CSV (`;`, BOM para Excel, protección contra inyección de fórmulas) y XLSX con `exceljs`.
- **Catálogo público** `/api/biblioteca`: sin autenticación, solo libros activos con stock; la web lo muestra en `/biblioteca`.

## Validación
- El ISBN se valida (dígito verificador) y se normaliza a ISBN-13. Un ISBN con dígito verificador incorrecto se rechaza.
