# API (resumen)

Respuesta OK: `{ "success": true, "data": …, "message": "…" }` · Error: `{ "success": false, "message": "…", "code": "…", "errors": {…} }`

Autenticación: `Authorization: Bearer <token>` (Android) o cookie `bs_token` (web). Roles: ADMIN (todo) y BIBLIOTECARIO.
Las rutas marcadas **públicas** no requieren sesión. Listados paginados usan `?page` y `?pageSize` y devuelven `{ items, page, pageSize, total }`.

## Sesión y contraseña
| Método | Ruta | Descripción |
|---|---|---|
| POST | /api/auth/login | `{username, password}` → `{token, user}`; crea cookie en web |
| POST | /api/auth/logout | Cierra sesión (borra cookie) |
| GET | /api/auth/me | Datos de la sesión actual |
| POST | /api/auth/forgot-password | **público** · `{username}` → envía código de 6 dígitos por Gmail (no revela si el usuario existe) |
| POST | /api/auth/verify-reset-code | **público** · `{username, codigo}` → `{ticket}` (10 min, máx. 5 intentos) |
| POST | /api/auth/reset-password | **público** · `{ticket, password}` → cambia la contraseña y desbloquea la cuenta |

## Catálogo de libros
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | /api/libros | Listar (`q, tipoControl, disponibilidad, categoriaId, editorialId, nivelEducativo, grado, anio, ubicacionId, estado, page, pageSize`) / crear. `disponibilidad=sin_disponibles` busca inventario sin unidades |
| GET/PUT/PATCH | /api/libros/:id | Detalle / editar / archivar `{archivado:true}` |
| GET | /api/libros/isbn/:isbn | Buscar por ISBN (10 o 13; 404 si no existe) |
| GET | /api/libros/:id/historial | Historial de préstamos/devoluciones del libro |
| POST | /api/libros/:id/ejemplares | Agregar N ejemplares (INDIVIDUAL) o sumar stock (CANTIDAD) |
| POST | /api/libros/importar-csv | Importación masiva (`multipart/form-data`, campo `file`); devuelve `{total, importados, duplicados, errores, advertencias}` |
| GET | /api/biblioteca | **público** · catálogo de consulta (`q, page, pageSize`); solo activos con stock |

## Catálogos auxiliares
| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/autores | Listado de autores |
| GET | /api/categorias | Listado de categorías |
| GET | /api/editoriales | Listado de editoriales |
| GET/POST | /api/ubicaciones | Listar / crear ubicaciones |

## Inventario
| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/ejemplares | Listar ejemplares |
| GET | /api/ejemplares/:id · /codigo/:codigo | Detalle por id o código |
| GET | /api/ejemplares/:id/historial | Historial del ejemplar |
| PATCH | /api/ejemplares/:id | Estado / condición / ubicación (audita) |
| GET/POST | /api/ejemplares/:id/qr | PNG (`?formato=svg`, `?descargar=1`) / regenerar |

## Personas
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | /api/alumnos | Listar (`q, estado, page, pageSize`; busca por nombre, código, DNI o ID) / crear |
| PUT | /api/alumnos/:id | Editar alumno (el detalle se obtiene por `q` con el ID) |
| GET | /api/alumnos/dni/:dni · /codigo/:codigo | Búsqueda por DNI o código |
| GET/POST | /api/profesores | Listar (`q, estado, page, pageSize`) / crear |
| PUT | /api/profesores/:id | Editar profesor |

## Circulación
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | /api/prestamos | Listar / crear (ítems por `codigoEjemplar` o `libroId`+`cantidad`) |
| GET | /api/prestamos/:id | Detalle del préstamo |
| GET | /api/prestamos/activo | Préstamos activos (`q, incluirInactivos`) |
| GET | /api/prestamos/activo/ejemplar/:codigo | Préstamo activo de un ejemplar |
| GET | /api/prestamos/activo/libro/:libroId | Préstamos activos de un libro (CANTIDAD) |
| GET | /api/prestamos/mas-prestados | Top de más prestados (`dias=7\|30\|90`) |
| GET | /api/devoluciones | Historial de devoluciones (`q, resultado, desde, hasta`) |
| POST | /api/devoluciones | `{codigoEjemplar \| prestamoDetalleId \| prestamoDetalleIds, resultado: BUENO\|DETERIORADO\|DANADO\|PERDIDO}` |

## Panel, reportes e imágenes
| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/dashboard/resumen | Indicadores, serie de préstamos y actividad (`dias=7\|30\|90`) |
| GET | /api/reportes/:tipo | Reporte (`?formato=json\|csv\|xlsx`); ver tipos y filtros abajo |
| GET | /api/notificaciones | Notificaciones del usuario (`page, pageSize`; incluye `noLeidas`) |
| PATCH | /api/notificaciones/:id | Marcar leída / no leída `{leida}` |
| POST | /api/notificaciones/leer-todas | Marcar todas como leídas |
| POST | /api/imagenes/firma | Firma para subir directo a Cloudinary |

### Reportes
Tipos: `inventario`, `disponibles`, `prestados`, `vencidos`, `danados`, `perdidos`, `mas-prestados`, `nunca-prestados`,
`por-categoria`, `por-grado`, `por-editorial`, `por-ubicacion`, `movimientos`, `prestamos-alumno`.

Filtros comunes: `buscar`, `categoria`, `editorial`, `ubicacion`, `seccion`, `grado`, `tipoControl`, `nivel`,
`disponibilidad`, `anioDesde`, `anioHasta`. Rango de fechas (`desde`, `hasta`) en `movimientos`, `prestamos-alumno`,
`prestados` y `vencidos`.

Códigos HTTP: 200, 201, 400 (validación), 401, 403, 404, 409 (duplicado/estado inválido), 500.
