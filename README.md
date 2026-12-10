# BiblioScorza — Sistema de Gestión de Biblioteca Escolar

Panel web (Next.js) + app Android (Java) sobre **una sola API** y **una sola base Neon PostgreSQL**. Portadas en Cloudinary y recuperación de contraseña por correo (Gmail API).

```
Android (Java, Retrofit) ──Bearer──▶ ┐
                                     ├─▶ Next.js /api (REST + JWT) ──▶ Neon PostgreSQL
Next.js Web ───────cookie httpOnly─▶ ┘
Android / Web ──(firma del servidor)──▶ Cloudinary  (en la BD solo se guarda la URL)
Web API ──Gmail API──▶ correo de la biblioteca  (código de recuperación de contraseña)
```

## Carpetas
| Carpeta | Contenido |
|---|---|
| `database/` | `schema.sql`, `seeds/`, `migrations/` |
| `web/` | Panel Next.js + API (Route Handlers), scripts de BD y Gmail |
| `android/app/` | App *Scanner* (Java + XML): escaneo, préstamos, inventario |
| `android/webapp/` | APK contenedor que abre el panel web conservando la sesión |
| `documentacion/` | Instalación, API, arquitectura y permisos |

## Funcionalidades implementadas
- **Sesión y roles**: login con JWT (cookie httpOnly en web, `Bearer` en Android), roles ADMIN/BIBLIOTECARIO, bloqueo 15 min tras 5 intentos, recuperación de contraseña por código de 6 dígitos enviado por Gmail.
- **Catálogo**: libros por CANTIDAD (stock) e INDIVIDUAL (una fila por copia), ISBN con autocompletado (Google Books), portada en Cloudinary, edición/archivado e **importación CSV** (hasta 5 MB / 1000 filas).
- **Inventario**: ejemplares con códigos únicos `LIB-/ESP-`, QR (PNG/SVG), historial por ejemplar y por libro.
- **Circulación**: préstamos a alumnos y profesores, devoluciones (simple o múltiple), límite de préstamos por alumno, préstamos activos y más prestados.
- **Personas**: alta y edición de alumnos y profesores en la web; consulta en Android.
- **Reportes**: 14 reportes con filtros y exportación **JSON, CSV y XLSX**.
- **Panel**: dashboard con indicadores y gráficos, más **notificaciones** de préstamos vencidos y por vencer.
- **Público**: catálogo de consulta `/biblioteca` (sin login) y páginas de condiciones y privacidad.
- **Auditoría**: registro de solo inserción de las operaciones.

## App Android
- `android/app` (Scanner): login, notificaciones, escaneo de ISBN/QR, préstamo y devolución, consulta de ejemplares, alta/edición de libros y subida de portada.
- `android/webapp`: abre el panel web dentro de la app y conserva la sesión del sitio.
- La URL de la API se configura en `android/app/build.gradle` (`API_BASE_URL`). Por defecto apunta a producción; en *debug* se permite HTTP para usar el servidor local (`10.0.2.2` en el emulador).

## Pendiente (siguientes fases)
Refresh tokens, exportación PDF, CRUD de autores/editoriales/categorías desde la web (hoy son de solo lectura), importación CSV de alumnos y devolución por ISBN para libros por cantidad en Android.

Instalación paso a paso: `documentacion/instalacion.md` · API: `documentacion/api.md` · Decisiones: `documentacion/arquitectura.md` · Permisos: `documentacion/permisos.md`.
