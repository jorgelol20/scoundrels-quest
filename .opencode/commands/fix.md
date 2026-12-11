---
description: Encontrar la causa de un error y su solución.
agent: planner
---
Se requiere encontrar el siguiente error y el cómo corregirlo: $ARGUMENTS

Antes de responder lee `MEMORY.md` (estado actual del proyecto) y el índice `SCOUNDRELSQUEST.md`;
de `docs/spec/` lee solo las secciones afectadas (nunca los archivos grandes enteros).
La constitución y `AGENTS.md` ya están en tu contexto.

## Diagnóstico (sin modificar nada)

1. Localiza la capa según síntoma y contexto: front capa 1 (`front/src/game/` puro), capa 2 (adaptadores `hooks/game/` + `GamePage.jsx`/`MatchProvider.jsx`), capa 3 (vista `components/`), o back (`Controllers/Api/`, `Models/`, `routes/`, seeders). Respeta `front/AGENTS.md` y `back/AGENTS.md`.
2. Pide primero al usuario lo mínimo para replicar: logs de consola, pasos exactos, ruta/acción y si es solo-dev o también producción/Docker. Si hace falta, consulta tú los logs de los contenedores Docker (solo lectura).
3. Aísla/replica: test mínimo vitest en `front/src/game/__tests__/`; `chrome-devtools` solo si toca UI o flujo jugable (`front/AGENTS.md`); back solo revisión manual, sin comandos automatizados (`back/AGENTS.md`). Context7 solo si la API de una librería no está clara, nunca para código del repo.
4. Formula hipótesis ordenadas de superficial → subyacente. Antes del segundo intento de hipótesis, `grep` en `ERRORS.md` por palabra clave (sin leerlo entero).
5. Salida: causa raíz (+ subyacente si la hay), archivos sospechosos con líneas, plan de corrección propuesto sin aplicarlo, y qué necesitas del usuario para avanzar. Si la corrección tocaría balance, dependencias, migraciones/seeders o auth/roles/throttle/`routes/api.php`, no propongas el cambio: pide aprobación explícita.
6. Qué actualizarías en `AGENTS.md` (raíz, `front/` o `back/`) y en `MEMORY.md`, y qué entrada nueva de `ERRORS.md` dejas propuesta con el texto exacto en su formato (`## ERRnn-Texto` + Síntoma/Causa/Solución, número = último `ERR` + 1).

No modifiques ningún archivo hasta que se apruebe el plan y se pase al modo `Build` (igual que `/feature`, sin SDD). En `Build` aplicas el parche aprobado y redactas la entrada en `ERRORS.md` (solo si costó más de un intento o se repite).



