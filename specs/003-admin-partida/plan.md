# Plan 003 — Modo admin de partida (solo-dev)

## Enfoque por capas

1. **Capa 1 — `front/src/game/` puro (sin React/DOM/azar/`t()`):** nuevo módulo `game/adminMatch.js` con funciones puras `(state, effect, extra) => { state, handled, events }`. Cubre validación y cálculo de RF-1–RF-7 y RF-10: fijar ronda con recálculo de baraja/pendientes (§03-personajes), colocar carta/miniboss en destino mano/mazo con desplazadas a parte superior en LIFO simple —la última desplazada queda arriba y es la siguiente en salir— como comportamiento firme solo-dev (RF-2/RF-6, §03-personajes, §09-bosses), aplicar modificador de los 32 (§05-modificadores), arrancar encuentro Boss sustituyendo el actual (§09-bosses, §06-combate), toggle modo 'dios' que suprime solo el daño de §06-combate mientras está activado y el robo de vida sigue curando (RF-5, §06-combate), cambio de personaje conservando vida/oro/mods/arma con usos a tope de inmediato (RF-7 firme, §03-personajes, §04-habilidades), apertura manual de tienda sin alterar precios/efectos (RF-10, §07-tienda). Entradas inválidas (CL-1/CL-2) se rechazan devolviendo `handled: false` sin mutar estado. Timers/azar/DOM solo vía `events` (principio 3).
2. **Capa 2 — Adaptador fino (existente, sin reescribir):** extensión mínima del adaptador de partida (`GamePage.jsx` y/o hook de `MatchProvider.jsx` como puntos de inserción, más `useScheduledTimeouts` para timers vigentes). Construye snapshot, invoca capa 1, aplica resultado y ejecuta `events` con funciones ya disponibles. Aquí viven guardado a elección victoria/derrota + `keepalive` de derrota en recarga/cierre (RF-8, reutiliza RF-5 de 002), marca de partida manipulada para el badge (RF-9) y apertura manual de tienda reutilizando el flujo/render vigente sin tocar `calculateWeaponPrice`/`calculateHealPrice` (RF-10). Prohibida reescritura de golpe de `GamePage.jsx`/`MatchProvider.jsx`.
3. **Capa 3 — Vista tonta (solo-dev):** nuevo panel `AdminMatchPanel.jsx` (nombre orientativo) + badge de manipulada. Sin lógica ni texto hardcodeado: todo por `t()` con paridad es/en (RNF-3). Gating: solo render/escucha en `import.meta.env.DEV`; entrada F2 (o Ctrl+Shift+D alternativa) reutilizando RF-2 de 002; fuera de dev no se monta ni responde (RF-9, CL-6). El panel expone RF-1–RF-7 y RF-10 (botón "abrir tienda"). Producción: el bundle no incluye ni ejecuta el modo admin (CL-6, p. ej. guarda tras `if (!import.meta.env.DEV) return null` + exclusión en build si el implementer lo ve viable sin dependencias nuevas).

## Archivos afectados (orientativo, crear solo lo necesario)

- Nuevo: `front/src/game/adminMatch.js` + `front/src/game/__tests__/adminMatch.*.test.js` (uno por grupo o uno único; decisión del implementer).
- Nuevo: `front/src/components/.../AdminMatchPanel.jsx` (ubicación junto al resto de paneles de partida) + claves i18n es/en del panel y badge (incl. botón RF-10).
- Tocados (mínimo): adaptador de partida existente (inserción de llamadas a capa 1 + `events`), `useScheduledTimeouts` solo si un caso CL-3 lo exige, salida/guardado existente para RF-8, listener F2 solo-dev para RF-9, apertura de tienda existente solo como punto de llamada para RF-10 (sin alterar precios/efectos).
- No tocados: `docs/spec/`, back, `auth`/`routes/api.php`, balance (`calculateWeaponPrice`/`calculateHealPrice`, probabilidades, valores Boss/miniboss).

## Orden de implementación

1. T1 núcleo ronda (RF-1 + CL-1) — base pura y tests.
2. T2 spawn carta/miniboss con destino + LIFO superior firme (RF-2 + RF-6 + CL-2) — colocar-en-destino; desplazadas a parte superior de la baraja en LIFO simple, siguiente en salir la última desplazada.
3. T3 modificador + personaje firme (RF-3 + RF-7 + CL-2) — aplicar efectos vigentes / conservar vida-oro-mods-arma + usos a tope de inmediato.
4. T4 Boss + toggle modo 'dios' (RF-4 + RF-5 + CL-3/CL-4) — sustitución de encuentro; supresión solo daño §06-combate, robo de vida sigue curando; veneno/corrosión del Zombie y efectos excluidos del daño de combate (nota Guardián §04-habilidades) siguen su curso.
5. T5 adaptador fino (RF-1–RF-7) — cablea T1–T4 sin reescribir `GamePage`/`MatchProvider`.
6. T6 panel + gating + badge (RF-9, surface de RF-1–RF-7 y RF-10) + i18n paridad.
7. T7 guardado a elección + keepalive (RF-8).
8. T9 apertura manual de tienda (RF-10, §07-tienda) — pura + adaptador + botón en panel; sin alterar precios/efectos.
9. T8 verificación final (`pnpm test`, i18n `locales`/`keys-used`).

## Riesgos y decisiones firmes

- LIFO superior (RF-2/RF-6), RF-7 conserva+usos a tope, RF-5 toggle solo §06-combate con robo que cura, y RF-10 apertura manual sin alterar §07-tienda son decisiones firmes aprobadas; se implementan tal cual, sin comportamiento provisional.
- Si aparece fricción con `MatchProvider.jsx` (azar/mazo aún dentro según MEMORY), no moverlo: resolver vía `events` del adaptador.
