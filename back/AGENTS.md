# back/AGENTS.md — Datos, auth y convenciones del back

Normas: principios 5 y 6 de `docs/constitution.md`. Aquí el detalle operativo.

## Estructura
`back/src/`: `app/Http/Controllers/Api/`, `app/Http/Requests/{Cartas,Habilidades,Modificadores,Partidas,Personajes,Usuarios,Logros}/`,
`app/Models/`, `routes/`, `database/{factories,migrations,seeders}/`, `storage/app/{private,public/...}`.
El código es la fuente de verdad de la estructura.

## Datos
- Rankings públicos: `ranking-victorias`, `ranking-rondas`, `ranking-partidas` (sin `email`).
- Contenido del juego (cartas, personajes, habilidades, modificadores, partidas): lectura pública
  en `index/show`; escritura solo con `auth:sanctum` + `admin` (ver `back/src/routes/api.php`).
- `POST /partidas` exige sesión y toma la identidad del token. Salir sin personaje no guarda nada;
  salir con personaje o recargar/cerrar cuenta como derrota (`victoria: false`, vía `fetch keepalive`,
  sin logros). No duplicar el registro al recargar tras el fin.
- Registro/login/OAuth bajo `throttle`.

## Idioma
Identificadores, comentarios y PHPDoc en español (salvo `store`/`update`/`destroy`).
Locale: `app/Http/Middleware/SetLocale.php` (`Accept-Language` que envía `front/src/api/api.js`, o `users.locale`;
responde `Content-Language`).

## Traducciones de contenido
El contenido del juego (personajes, habilidades, logros, cartas, modificadores…) se localiza con las
tablas de traducciones del back, resueltas por el locale de `SetLocale`. Todo contenido nuevo debe
crear sus filas es y en en esas tablas (seeders bilingües), con localización adaptada, no literal.
Para ver la estructura: `grep` de `translation|traduccion` en `app/Models/` y `database/migrations/`.
Seeders y migraciones requieren aprobación previa (principio 1).

## Verificación
Sin comandos automatizados: revisión manual. Preguntar antes de tocar migraciones, seeders,
auth/roles/throttle o `routes/api.php`.
