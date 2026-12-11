# AGENTS.md — Scoundrel's Quest

`docs/constitution.md` (7 principios) ya está en tu contexto: no la releas. Este archivo es
lo operativo mínimo. Las reglas de `front/` y `back/` están en `front/AGENTS.md` y
`back/AGENTS.md` (se cargan solas al leer archivos de esas carpetas).

## Stack
- Front: React 19 + Vite 8 + pnpm (`front/`). Back: Laravel + Sanctum + MySQL 8 + Caddy/Docker (`back/`).
- Arranque y comandos manuales: `README.md`. Nadie los ejecuta salvo el usuario.

## Consultar la spec (NUNCA leas archivos grandes enteros)
`SCOUNDRELSQUEST.md` es solo el índice; las mecánicas están en `docs/spec/`.
Lee el índice (es corto) y sigue su sección "Cómo consultar". En resumen:
archivos 01 y 06–10 enteros; 02–05 con `grep` + `read` con offset/límite, solo lo que
cite `spec.md`/`tasks.md` (formato `§archivo/entrada`).

## Convenciones
- JSDoc (front) y PHPDoc (back); idiomas por capa: principio 6.
- Ramas `feature/…` o `fix/…` desde `develope` + pull request (ver `README.md`).
- Librerías: usa Context7 solo si la API de una librería no está clara, nunca para código del propio repo.

## Memoria (`MEMORY.md`)
- Léela al empezar una spec o tarea. Máximo ~50 líneas: resume o elimina lo que ya no aporte.
- La actualiza solo el implementer al terminar una tarea: 1–2 líneas cortas (≤200 caracteres cada una) con estado, decisión con su porqué o error a evitar.
  El detalle de la tarea va en `tasks.md` (casilla + nota breve), nunca en `MEMORY.md`. Al superar ~50 líneas, resume antes de añadir.
- Si algo pasa a ser regla permanente, propón moverlo aquí. Nunca guardes claves, tokens ni datos personales.

## Errores (`ERRORS.md`)
Una sola lista; cada entrada lleva la solución dentro:

    ## ERR07-TextoExplicativo
    - Síntoma: …
    - Causa: …
    - Solución: …

- Consúltalo solo si `pnpm test` falla o el error es raro, y antes del segundo intento de corrección:
  `grep` por palabra clave (sin leer el archivo entero).
- Registra solo lo que costó más de un intento o se repite. Número = el último `ERR` + 1
  (`grep` de `^## ERR`). Solo lo escribe el implementer; el resto lo reporta al coordinador.

## Archivos grandes (nunca enteros)
`GamePage.jsx` (~3000 líneas) y `MatchProvider.jsx` son demasiado grandes para leerlos enteros:
haz `grep` del símbolo (función, hook o componente) y `read` con offset/límite alrededor.
Las tareas indican el símbolo a tocar. No releas un archivo tras editarlo salvo que el edit falle.

## Límites
- ⚠️ Pregunta antes: balance (daños, `calculateWeaponPrice`/`calculateHealPrice`, probabilidades de modificadores), dependencias nuevas, migraciones/seeders, auth/roles/throttle o `routes/api.php`.

## Verificación
- Front: `pnpm test`; chrome-devtools solo si la tarea toca UI o flujo jugable.
- Back: sin comandos automatizados (manual).
- Reglas mecánicas (capas, `setTimeout`/`Math.random` nuevos, test por función, secretos, ficheros protegidos):
  `node scripts/check-rules.mjs --base=<ref>` (sin LLM; ERROR = bloqueante, WARN = comprobar). No ejecuta `pnpm test`.
