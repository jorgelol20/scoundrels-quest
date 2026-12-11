# Tasks 003 — Modo admin de partida (solo-dev)

Leer antes de cada tarea: `specs/003-admin-partida/spec.md` (secciones indicadas) + `specs/003-admin-partida/plan.md`. Vocabulario de la spec; sin migraciones/seeders/dependencias/auth/`routes/api.php` (requieren aprobación previa; no planificados aquí).

- [x] T1 Núcleo puro: fijar ronda con recálculo (RF-1)
  - Archivos: nuevo `front/src/game/adminMatch.js`; nuevo test `front/src/game/__tests__/adminMatch.round.test.js`.
  - Leer spec: RF-1, CL-1, CL-3, RNF-2, RNF-3 (§03-personajes).
  - Criterio de aceptación: fijar ronda válida cambia `ronda` y recalcula baraja/pendientes con el crecimiento de la nueva ronda; ronda inválida (0, negativa, no numérica) se rechaza sin mutar ni romper.
  - Test esperado (`pnpm test`): ronda cambia al valor fijado y pendientes usan crecimiento nuevo; inválida devuelve `handled: false` con estado intacto.

- [x] T2 Puro: aparecer carta y miniboss en destino + LIFO superior firme (RF-2 + RF-6)
  - Archivos: `front/src/game/adminMatch.js`; test `front/src/game/__tests__/adminMatch.spawn.test.js`.
  - Leer spec: RF-2, RF-6, CL-2, RNF-2 (§03-personajes; §09-bosses).
  - Criterio de aceptación: carta (enemigo/arma/curación) o miniboss vigente aparece en mano actual o mazo/siguiente con valores/mecánica vigentes; si el destino es la mano actual, las desplazadas quedan en la parte superior de la baraja en LIFO simple (última desplazada arriba, siguiente en salir); id inexistente/fuera de spec se rechaza sin romper.
  - Test esperado (`pnpm test`): elegido aparece en el destino elegido con su mecánica; desplazadas arriba en LIFO con la última como siguiente; inexistente rechazado sin mutación.

- [x] T3 Puro: aplicar modificador y cambiar personaje firme (RF-3 + RF-7)
  - Archivos: `front/src/game/adminMatch.js`; test `front/src/game/__tests__/adminMatch.mods-character.test.js`.
  - Leer spec: RF-3, RF-7, CL-2, RNF-2 (§05-modificadores, §03-personajes, §04-habilidades).
  - Criterio de aceptación: modificador de los 32 queda activo con sus `efectos` sin pasar por azar; cambio a uno de los 12 personajes cambia `habilidad_id`/`codigo`/`coste_oro`/`usos_por_ronda`, conserva vida/oro/mods/arma, deja usos a tope de inmediato y no reinicia la partida (ronda/mazo/mano siguen su curso).
  - Test esperado (`pnpm test`): modificador activo con efectos; personaje+habilidad cambiados sin reinicio y usos a tope; inexistente rechazado.

- [x] T4 Puro: encuentro Boss + toggle modo 'dios' (RF-4 + RF-5)
  - Archivos: `front/src/game/adminMatch.js`; test `front/src/game/__tests__/adminMatch.boss-nodamage.test.js`.
  - Leer spec: RF-4, RF-5, CL-3, CL-4, RNF-2 (§09-bosses, §06-combate; §04-habilidades/Guardián para la exclusión).
  - Criterio de aceptación: Boss elegido (Rey Lich, Drácula, Zombie putrefacto) arranca su encuentro con vida/daño/cadencia/efectos vigentes sustituyendo/interrumpiendo el previo; con modo 'dios' activado el daño de §06-combate no baja la vida y el robo de vida sigue curando; al desactivar vuelve a aplicar daño; veneno/corrosión del Zombie y efectos excluidos del daño de combate siguen su curso normal.
  - Test esperado (`pnpm test`): encuentro Boss arranca con valores vigentes y previo sustituido; con dios activado la vida no baja pero el robo cura; al desactivar vuelve a bajar.

- [x] T5 Adaptador fino: cablear T1–T4 sin reescribir (RF-1–RF-7)
  - Archivos: adaptador de partida existente (inserciones mínimas en `GamePage.jsx` y/o hook de `MatchProvider.jsx`); reutiliza `useScheduledTimeouts`; sin reescritura de golpe.
  - Leer spec: RF-1–RF-7, CL-3, RNF-3, RNF-4 + `plan.md` capa 2.
  - Criterio de aceptación: cada acción del panel construye snapshot, aplica capa 1 y ejecuta `events` con funciones existentes; timers solo por mecanismo vigente; a mitad de Boss/mano con timers la partida sigue jugable.
  - Test esperado (`pnpm test`): tests de adaptador/hook (o de integración ligera si ya existe el patrón) en verde; sin cambios de balance.

- [x] T6 Vista tonta + gating F2 + badge + i18n (RF-9, surface de RF-1–RF-7 y RF-10)
  - Archivos: nuevo `AdminMatchPanel.jsx` (+ badge y botón "abrir tienda"); claves i18n es/en; listener F2 / Ctrl+Shift+D tras `import.meta.env.DEV`.
  - Leer spec: RF-9, RF-1–RF-7 y RF-10 (solo surface), RNF-3, CL-6 + RF-2/RF-7 de `specs/002-admin-dev/spec.md` (§07-tienda para el botón).
  - Criterio de aceptación: fuera de dev el panel no se monta ni responde a F2/Ctrl+Shift+D; en dev F2 lo abre y la primera acción muestra el badge hasta reiniciar; el panel expone RF-1–RF-7 y el botón de abrir tienda (RF-10); cero texto hardcodeado en JSX (todo por `t()`, paridad es/en).
  - Test esperado (`pnpm test`): test de render/gating (dev abre, prod no responde) + `locales`/`keys-used` en verde.

- [x] T7 Guardado a elección + keepalive derrota (RF-8)
  - Archivos: salida/guardado existente (inserción mínima) + test asociado.
  - Leer spec: RF-8, CL-5 + RF-5 de `specs/002-admin-dev/spec.md`.
  - Criterio de aceptación: si se usó el modo admin, salir ofrece guardar como victoria o derrota y respeta la elección; recarga/cierre registra derrota (`victoria: false` por `fetch keepalive`, sin logros, sin duplicar).
  - Test esperado (`pnpm test`): guardado manual respeta elección; `keepalive` de recarga/cierre siempre derrota.

- [x] T9 Puro + adaptador: abrir tienda manualmente sin alterar (RF-10)
  - Archivos: `front/src/game/adminMatch.js` (efecto abrir-tienda si hace falta) + inserción mínima en adaptador/punto de apertura de tienda existente + botón en `AdminMatchPanel.jsx`; test `front/src/game/__tests__/adminMatch.shop.test.js` (o extensión del existente).
  - Leer spec: RF-10, RNF-2, RNF-3 (§07-tienda).
  - Criterio de aceptación: en dev, la acción abre la tienda vigente con sus precios (`calculateWeaponPrice`/`calculateHealPrice`, precio de modificadores) y efectos sin alterarlos; no cambia reglas ni balance; fuera de dev no disponible (gating de RF-9).
  - Test esperado (`pnpm test`): la tienda se abre a petición en dev con precios/efectos vigentes intactos.

- [x] T8 Verificación final
  - Archivos: ninguno nuevo; ejecuta `pnpm test` (front).
  - Leer spec: Criterios de finalización + RNF-1–RNF-4.
  - Criterio de aceptación: `pnpm test` verde (incl. i18n paridad), sin reescrituras de `GamePage`/`MatchProvider`, sin dependencias/migraciones/auth/`routes/api.php`.
  - Test esperado: `pnpm test` verde completo.
