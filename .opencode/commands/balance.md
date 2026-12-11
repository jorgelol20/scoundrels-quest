---
description: Plantea opciones de balance sin tocar código.
agent: planner
---
Se ha detectado el siguiente desajuste: $ARGUMENTS

Antes de responder lee `MEMORY.md` y el índice `SCOUNDRELSQUEST.md`;
de `docs/spec/` lee solo las secciones afectadas según "Cómo consultar"
(`01` y `06-10` enteros; `02-05` con `grep` + `read` offset/límite).
La constitución y `AGENTS.md` ya están en tu contexto.

`docs/spec/` es fuente de verdad: si una opción la contradice o exige
cambiarla, arguméntalo en 1-2 líneas (por qué merece la pena) y propón
el texto exacto en su formato. `docs/spec/` solo la edita el usuario.

1. Diagnóstico: sitúa el factor desbalanceado en el metajuego
   (curva por ronda, economía/oro, winrate por personaje, sinergias)
   citando `§archivo/entrada`.
2. Opciones graduadas (leve/medio/fuerte), cada una con por qué conciso
   y qué `§` afecta/choca. Cubre según aplique:
   a) afinar números (daños, `calculateWeaponPrice`/`calculateHealPrice`
      en `07-tienda`, probabilidades en `05-modificadores`);
   b) retocar efectos existentes;
   c) nuevo modificador (efecto, condición, probabilidad);
   d) nuevo efecto de enemigo;
   e) rediseño de regla/mecánica base.
3. Dónde: capa front 1 (`front/src/game/` puro), 2 (adaptadores
   `hooks/game/`+`GamePage.jsx`/`MatchProvider.jsx`), 3 (vista
   `components/`) o back (`Controllers/Api/`, `Models/`, seeders) según
   `front/AGENTS.md` y `back/AGENTS.md`. Archivos + qué cambia en cada uno.
   `GamePage.jsx` y `MatchProvider.jsx` nunca enteros: `grep` del símbolo
   + `read` con offset/límite.
4. Casos límite y dudas `[NECESITA ACLARACIÓN]` que debo decidir yo.
   Si toca balance sensible, dependencias, migraciones/seeders o
   auth/roles/throttle/`routes/api.php`: no propongas el cambio directo,
   pide aprobación explícita.
5. Verificación: test mínimo vitest en `front/src/game/__tests__/`;
   `pnpm test` en verde; `chrome-devtools` solo si toca UI/flujo jugable;
   back solo revisión manual. `grep` en `ERRORS.md` antes del segundo
   intento. Context7 solo para API de librería, nunca para código propio.
6. Qué actualizarías en `AGENTS.md` (raíz/`front/`/`back/`) y en
   `MEMORY.md`, y qué entrada `ERRORS.md` dejas propuesta si aplica.

No modifiques ningún archivo hasta que se apruebe el plan y se pase al modo `Build`.
