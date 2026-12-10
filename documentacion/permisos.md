# Permisos

| Recurso | ADMIN | BIBLIOTECARIO | Público |
|---|---|---|---|
| Libros, ejemplares, alumnos, profesores, préstamos, devoluciones, reportes, dashboard, notificaciones, importación CSV | ✔ | ✔ | ✘ |
| Catálogos (autores, categorías, editoriales, ubicaciones) | ✔ | ✔ (lectura; alta de ubicaciones) | ✘ |
| Catálogo de consulta `/api/biblioteca` | ✔ | ✔ | ✔ |
| Recuperación de contraseña (`forgot-password`, `verify-reset-code`, `reset-password`) | ✔ | ✔ | ✔ |
| Usuarios, auditoría, configuración (siguientes fases) | ✔ | ✘ | ✘ |

`withAuth([...roles], handler)` protege cada endpoint; ADMIN siempre pasa. `publicRoute` marca las rutas sin sesión
(login, recuperación de contraseña y catálogo público). Para añadir PROFESOR/ALUMNO basta crear rutas con su rol.
