# Tasks 001 — Bosses (Fase 3, rev. entidad independiente + ampliación T7–T12 aprobada 2026-10-05)

> Reglas comunes a todas: Boss = ENTIDAD INDEPENDIENTE (no Carta, sin palo;
> spec.md RF-11/RF-12); encuentro en ZONA UI SEPARADA (barra + sprite fuera de
> la baraja/mano); victoria Boss a 0 = FIN DE PARTIDA. Front: función pura en
> `front/src/game/bosses.js` con patrón `(state, effect, extra) => { state,
> handled, events }` + test en `front/src/game/__tests__/bosses*.test.js`;
> `pnpm test` en verde (incl. `locales`/`keys-used` si toca claves); sin
> `Math.random`/`setTimeout`/`document`/`t()` en `game/` (azar vía `events`);
> JSX sin texto hardcodeado (todo por `t()` es/en); sin reescrituras de golpe
> de `GamePage.jsx` ni `MatchProvider.jsx`; sin tocar `auth`/`throttle`,
> dependencias ni precios `calculateWeaponPrice`/`calculateHealPrice`; sin
> aplicar balance en silencio (6/7/6, vida, escalado, cadencias = parámetros
> con valores solo de ejemplo `PROPUESTA`).

- [ ] **T0-backend — Recurso propio `/bosses`: migración + modelo + Requests + Resource + Controller + routes + seeder `Bosses` (RF-11, RF-12)**
  - Archivos: `back/src/database/migrations/*_create_bosses_table.php` (nueva,
    tabla `bosses`: `codigo`/slug único + nombre, daño base, vida, efectos,
    imagen, `activo`, `translations`; casts `array`/`boolean`),
    `back/src/app/Models/Boss.php` (nuevo, PHPDoc en español, `HasTranslations`
    según patrón Personajes/Carta), `back/src/app/Http/Requests/Bosses/*`
    (nuevos: `codigo` único, numéricos, `translations` es/en),
    `back/src/app/Http/Resources/*BossResource.php` (nuevo: etiqueta + efectos
    traducidos, patrón `CartaResource`), `back/src/app/Http/Controllers/Api/*Boss*Controller.php`
    (nuevo: `index`/`show` + `store`/`update`/`destroy`, sin lógica de encuentro),
    `back/src/routes/api.php` (recurso `/bosses`: `index`/`show` lectura pública
    con `locale` + escritura `auth:sanctum` + `admin`, patrón `/cartas` y
    `/personajes`), `back/src/database/seeders/Bosses.php` (nuevo:
    `updateOrCreate` por `codigo`/slug, NO por `palo`+`valor`; 3 entradas
    PROPUESTA Rey Lich/Drácula/Zombie + `translations` es/en adaptadas no
    literales) + registro en `DatabaseSeeder.php`, sprites en storage público
    (aporta/sube el usuario; ruta pendiente, NO `storage/app/public/personajes`).
  - Criterio de aceptación: `GET /bosses` y `GET /bosses/{boss}` lectura pública
    con `locale`; `POST`/`PUT`/`PATCH`/`DELETE` exigen `auth:sanctum` + `admin`;
    seeder idempotente por `codigo` (re-ejecutable sin duplicar); el Boss nunca
    es fila Carta (no usa `GET /cartas` ni `palo`/`valor`).
  - Test esperado: backend sin comandos automatizados (verificación manual por el
    usuario: `migrate`, `db:seed`, `storage:link`, `GET /bosses` 200 público y
    `POST /bosses` 401/403 sin admin); `git status` limpio de secretos.
  - Bloqueado: campos definitivos (`codigo`, daño base 6/7/6 PROPUESTA, vida
    mínima + escalado, efectos `name`/`value`/`description` es/en, imagen,
    `activo`, casts, paginación/filtros); ruta de sprites (ver spec.md RF-11/RF-12).
  - Aprobaciones necesarias: migración + seeder (constitución 1; AGENTS.md Límites);
    recurso nuevo en `routes/api.php` (constitución 1 y 5); balance si fija
    daño/vida/escalado/efectos (constitución 2); storage/sprites (ruta + subida
    por el usuario).

- [ ] **T1 — Predicado disparo ronda 10 + snapshot sin palo y zona separada con barra (RF-1, RF-2 esqueleto, RF-3)**
  - Archivos: `front/src/game/bosses.js` (`isBossRound`, `BOSS_DEFAULTS`,
    `initBossEncounter` con identidad `codigo`, sin `palo`),
    `front/src/game/__tests__/bosses.test.js`,
    `front/src/components/pages/GamePage.jsx` (adaptador fino: snapshot +
    llamada + `events`; NO crea filas Carta Boss en la mano),
    vista zona separada en `front/src/components/` (barra `bossHp/bossMaxHp` +
    sprite fuera del tapete de 4 cartas) +
    `front/src/locales/{es,en}/game.json`.
  - Criterio de aceptación: `isBossRound(10/20/30)=true`, `9/11=false`;
    `initBossEncounter` fija `bossHp=bossMaxHp=fijo+variable` con la variable
    inyectada por `events` (sin `Math.random` en `game/`); la zona separada
    renderiza barra + sprite sin decidir reglas y sin tocar la baraja/mano;
    claves `t()` nuevas con paridad es/en.
  - Test esperado: predicado múltiplos de 10; init con `fijo+variable`
    inyectada; `handled=false` si no es ronda Boss; `pnpm test` verde
    (incl. `locales`/`keys-used`).
  - Bloqueado: selector de modificadores, `addEnemys`, tienda, composición
    mazo, Guantes/Reina al final de la baraja, huida/Bloqueo (ver spec.md RF-1);
    layout final de la zona separada (ver Dudas abiertas).
  - Aprobaciones necesarias: ninguna nueva en T1 (usa `GET /bosses` de T0;
    vida fija+variable sigue [NECESITA ACLARACIÓN], sin aplicar balance).

- [ ] **T2 — Daño V/2 + fraccionario exacto (RF-4a, RF-4b)**
  - Archivos: `front/src/game/bosses.js` (`applyBossDamage`: `V/2` sobre valor
    de carta enemiga Pica/Trébol; el Boss no tiene palo y no es objetivo
    directo), `__tests__/bosses.test.js`, adaptador en `GamePage.jsx`
    (consume `GET /bosses` de T0 solo como identidad `codigo`, no como Carta).
  - Criterio de aceptación: `10→5` sobre valor de carta; `13→6,5` acumulado
    con precisión exacta en estado puro; redondeo/formato solo en
    vista/adaptador vía `fmtNum`; sin `t()` en `game/`.
  - Test esperado: casos `V` par/impar; acumulación exacta `6,5+6,5=13`;
    `handled=false` si la carta no es Pica/Trébol en encuentro o si no hay
    encuentro activo; `pnpm test` verde.
  - Bloqueado: si el daño usa valor de carta o daño efectivo (crítico,
    3K-5K, plata/acero, herrero, alquimista, vampiro, `userExtraDmg`); oro por
    dañar; regla de visualización 6,5 (ver spec.md RF-4a/RF-4b).
  - Aprobaciones necesarias: balance (constitución 2) si se fijase base de
    cálculo distinta de `V/2` o regla de oro; ninguna en T2 mientras siga
    parametrizado.

- [ ] **T3 — Combate normal reutilizando `calcCombatDamage` (RF-5)**
  - Archivos: `front/src/game/bosses.js` (delegación a `game/combat.js`),
    `__tests__/bosses.test.js`, adaptador en `GamePage.jsx` (aplica
    `finalDmg`/`finalUserDmg`, animaciones/oro/mazo vía `events`; zona separada
    intacta, sin filas Boss en mano).
  - Criterio de aceptación: degradación de armas, MMA I/II/III (1/2/3),
    3K/4K/5K (`pentakill_target_number` 3/4/5 + `pentakill_dmg` 3/4/5),
    robo de vida (tope 3, 10 Vampiro) según COMBATE/ROBO DE VIDA; suelo 0;
    armas 11/12/13-Diamante y Excalibur con degradación normal; sin duplicar
    `calcCombatDamage`; el Boss sin palo NO hereda exenciones de tipo-miniboss.
  - Test esperado: arma nueva/usada/sin arma; MMA; pentakill; lifesteal topes;
    `pnpm test` verde.
  - Bloqueado: el Boss NO es carta y NO tiene palo (ni Pica/Trébol ni Miniboss):
    interacción explícita pendiente con Guardián/Abrojos/Espectro/
    `dmgReduction`/invencibilidad/revive/Salvavidas/Sello Arcano (ver spec.md RF-5).
  - Aprobaciones necesarias: ninguna nueva en T3 salvo que se redefina una
    interacción con efecto de balance (entonces aprobación previa, principio 2).

- [ ] **T4 — Contraataque + escalado parametrizados por `codigo` (RF-6, RF-7)**
  - Archivos: `front/src/game/bosses.js` (`calcBossCounterDamage =
    f(dañoBase, ronda, params)`, `dañoBase` leído de la entrada `GET /bosses`
    por `codigo`, parámetro sin valor efectivo), `__tests__/bosses.test.js`
    (parametrizado), adaptador (animación/aplicación vía `events`; textos de la
    zona separada por `t()` es/en).
  - Criterio de aceptación: `dañoBase` por entrada de catálogo (parámetro, sin
    valor efectivo); escalado función pura de `(dañoBase, ronda, params)`;
    textos por `t()` es/en; sin `Math.random` en `game/`.
  - Test esperado: misma base, rondas 10/20/30 con params de ejemplo dan
    resultados distintos y deterministas; params ausentes → sin escalado
    silencioso (devuelve base o `handled=false` según se defina, documentado).
  - Bloqueado: catálogo definitivo (6/7/6 PROPUESTA), cadencia y mitigaciones
    (ver spec.md RF-6/RF-7).
  - Aprobaciones necesarias: balance (constitución 2; AGENTS.md Límites) para
    fijar daños 6/7/6, fórmula de escalado y cadencia; ninguna aplicación en
    silencio en T4.

- [x] **T5 — Efectos 3 Bosses parametrizados por `codigo` (RF-8)**
  - Archivos: `front/src/game/bosses.js` (una pura por efecto + tabla de
    catálogo solo con datos PROPUESTA indexada por `codigo`),
    `__tests__/bosses.test.js`, adaptador (`events` para azar/mazo/DOM),
    `locales/{es,en}/game.json` (descripciones adaptadas no literales, paridad;
    datos de API sin i18n no se traducen según AGENTS.md).
  - Criterio de aceptación: (1) Rey Lich: −2 vida máxima cada 5 manos
    (permanente parametrizada) + huida con recuperación +1 mano; (2) Drácula:
    robo hasta 3 si arma<7 + cada 5 manos derrota enemigo aleatorio (inyectado
    por `events`) y cura su valor; (3) Zombie: +1 veneno cada 5 manos
    (permanente parametrizada) + −2 curación general; efectos solo durante el
    encuentro en la zona separada; `keys-used`/`locales` en verde.
  - Test esperado: un test por efecto con contadores/cadencia inyectados;
    fuera del encuentro `handled=false`.
  - Bloqueado: lista cerrada, números/cadencias definitivos, definición de
    permanente, alcance de −2 curación, origen del enemigo aleatorio
    (ver spec.md RF-8).
  - Aprobaciones necesarias: balance (constitución 2) para lista/números/
    cadencias definitivos; storage si un efecto exigiese sprite nuevo.

- [ ] **T6 — Fin victoria = FIN DE PARTIDA / derrota + `POST /partidas` sin duplicar (RF-9, RF-10)**
  - Archivos: `front/src/game/bosses.js` (predicados `isBossDefeated`,
    `isPlayerDefeated`), adaptador en `GamePage.jsx` (cierre/guardado desde la
    zona separada), vista fin + `locales/{es,en}/game.json`.
  - Criterio de aceptación: `bossHp=0` → FIN DE PARTIDA victoria (no continúa
    ronda, sin tienda/modificadores); `health=0` → derrota normal; guardado
    automático `POST /partidas` (`victoria` true/false) sin duplicar al
    recargar tras el fin; recarga/cierre con personaje → derrota `false` vía
    `fetch keepalive`, sin logros (SCOUNDRELSQUEST.md SALIDA Y DERROTAS);
    rankings sin email; textos por `t()` es/en.
  - Test esperado: predicados de fin puros (incl. ambos a 0 → caso documentado
    como pendiente de orden, ver RF-9); adaptador verificado manual
    (sin comandos automatizados en back); `pnpm test` verde.
  - Bloqueado: orden muerte simultánea; campos `POST /partidas` (rondas,
    logros) si exigiesen cambios → aprobación previa, sin tocar
    `routes/api.php`/`auth` en esta tarea (ver spec.md RF-9/RF-10 y Dudas).
  - Aprobaciones necesarias: cualquier cambio en `POST /partidas` o
    `routes/api.php`/`auth` (constitución 1 y 5); ninguna en T6 si reutiliza el
    guardado normal.

- [ ] **T7 — Vida: aplicar 60/60/65 + fórmula + seeder `vida_minima` (RF-2, RF-12)**
  - Archivos: `back/src/database/seeders/Bosses.php` (`updateOrCreate` por
    `codigo`: `rey_lich` 60, `dracula` 60, `zombie_putrefacto` 65, dentro del
    margen 60-90) + migración nueva SOLO si la columna `vida_minima` no existe
    (verificar antes; `MEMORY.md` indica `vida_minima` null pendiente);
    `front/src/game/bosses.js` (`initBossEncounter`: `bossMaxHp` desde
    `vida_minima` del `GET /bosses` + fórmula `ceil(ALFA x E x 7 x MARGEN)` con
    variable inyectada por `events`, sin `Math.random` en `game/`);
    `front/src/game/__tests__/bosses*.test.js`; adaptador en `GamePage.jsx`.
  - Criterio de aceptación: cada `codigo` inicia con su mínimo (60/60/65);
    fórmula parametrizada (`ALFA`/`MARGEN`) sin valores efectivos salvo los
    mínimos aprobados; seeder idempotente por `codigo`.
  - Test esperado: init por `codigo` con mínimos 60/60/65; variable inyectada;
    `handled=false` sin encuentro; `pnpm test` verde. Back: verificación manual
    (`db:seed`, `GET /bosses` muestra `vida_minima`).
  - Bloqueado: `ALFA`/`MARGEN` y composición del mazo del encuentro (ver spec.md
    RF-2); rango Mitosis orientativo 89..~95.
  - Aprobaciones necesarias: balance (constitución 2; AGENTS.md Límites) para la
    aplicación efectiva de 60/60/65 + fórmula; migración + seeder (constitución 1)
    si se crea la columna `vida_minima`.

- [ ] **T8 — Escalado del daño en función de los enemigos (RF-7)**
  - Archivos: `front/src/game/bosses.js` (`dañoEfectivo = dañoBase(codigo) +
    g(nEnemigos, vMedio, ronda, params)`; ejemplo NO efectivo `g = floor(kEnemigos
    x nEnemigosEncuentro x vMedio/2 / divisor + porTramo x (ronda/10 - 1))`);
    `__tests__/bosses*.test.js` (parametrizado); adaptador en `GamePage.jsx`
    (animación/aplicación vía `events`).
  - Criterio de aceptación: función pura determinista de
    `(dañoBase, ronda, enemigos, params)`; sin escalado silencioso con params
    ausentes (devuelve base o `handled=false`, documentado); sin hardcodear 6/7/6.
  - Test esperado: misma base en rondas 10/20/30 con params de ejemplo da
    resultados distintos y deterministas; `pnpm test` verde.
  - Bloqueado: fórmula definitiva y qué cuenta como `nEnemigos` (mazo del
    encuentro, mano o histórico 89..95; ver spec.md RF-7 y RF-1).
  - Aprobaciones necesarias: balance (constitución 2; AGENTS.md Límites) para
    fijar fórmula y parámetros; ninguna aplicación en silencio.

- [ ] **T9 — Redondeo floor/ceil + propuesta de texto (RF-4b; sin editar SCOUNDRELSQUEST.md)**
  - Archivos: `front/src/game/bosses.js` (acumulación interna exacta);
    adaptador/vista (daño de enemigos incl. Boss siempre floor; daño del usuario
    incl. daño al Boss siempre ceil; formato con `fmtNum`); propuesta de texto
    SOLO registrada en spec.md Dudas (esta tarea NO edita `SCOUNDRELSQUEST.md`).
  - Criterio de aceptación: `V=13` → interno 6,5, aplicado/mostrado 7 al Boss;
    contraataque 6,5 → aplicado 6; oro derivado (T12) sobre valor redondeado
    aplicado; sin `t()` en `game/`.
  - Test esperado: casos par/impar; acumulación exacta `6,5+6,5=13`;
    redondeo verificado en adaptador/vista; `pnpm test` verde.
  - Bloqueado: aprobación de la regla y de su texto para SCOUNDRELSQUEST.md
    (ver spec.md RF-4b).
  - Aprobaciones necesarias: balance (constitución 2) para la regla efectiva;
    redacción de spec (constitución 2) para incluir el texto en
    SCOUNDRELSQUEST.md (lo propone el usuario, no esta tarea).

- [ ] **T10 — Derrota por Boss como derrota normal con ronda=10 (RF-10)**
  - Archivos: adaptador en `GamePage.jsx` (vida 0 durante el encuentro →
    `POST /partidas` con `victoria=false` y `ronda=10`, sin logros, sin duplicar
    al recargar; recarga/cierre con personaje vía `fetch keepalive` según
    SALIDA Y DERROTAS); vista + `locales/{es,en}/game.json` si hay texto nuevo.
  - Criterio de aceptación: derrota Boss = muerte normal en ronda intermedia
    (igual que enemigo/miniboss); `rounds`/logros/rankings como en T6;
    textos por `t()` es/en.
  - Test esperado: predicado `isPlayerDefeated` puro ya cubierto en T6;
    adaptador verificado manual (sin comandos automatizados); `pnpm test` verde
    (incl. `locales`/`keys-used` si toca claves).
  - Bloqueado: ronda fija 10 vs ronda real del encuentro (10/20/30) si se
    mantiene periodicidad (ver spec.md RF-10).
  - Aprobaciones necesarias: si exigiese campos nuevos en `POST /partidas` o
    tocase `routes/api.php`/`auth` → aprobación previa (constitución 1 y 5);
    ninguna en T10 si reutiliza el guardado normal.

- [ ] **T11 — Cadencia cada 3 manos + huida cuenta como mano (RF-6)**
  - Archivos: `front/src/game/bosses.js` (cadencia parametrizada
    `CADENCE_COUNTER=3` manos, punto medio del rango pedido 2..4; contador
    `bossHandsPlayed++` por jugada válida Y en `scape`/huida, incl. huida con
    penalización de Lich); `__tests__/bosses*.test.js`; adaptador
    (contador ref; daño aplicado floor según T9; textos por `t()` es/en).
  - Criterio de aceptación: el Boss contraataca cada 3 manos del encuentro;
    huir incrementa el contador igual que una jugada; mitigaciones pendientes
    según RF-6 (sin cambio silencioso).
  - Test esperado: secuencia de manos 1..6 con cadencia 3 → contraataques en
    3 y 6; `scape` incrementa; fuera de encuentro `handled=false`;
    `pnpm test` verde.
  - Bloqueado: confirmación de cadencia (2/3/4) y mitigaciones
    (`dmgReduction`, invencibilidad, Guardián, Espectro; ver spec.md RF-6).
  - Aprobaciones necesarias: balance (constitución 2; AGENTS.md Límites) para
    fijar cadencia 3 efectiva y mitigaciones.

- [ ] **T12 — Oro del Boss en función de su vida máxima (RF-4a, RF-11/12)**
  - Archivos: `front/src/game/bosses.js` (`oroBoss = f(bossMaxHp, params)` pura;
    ejemplo ilustrativo NO efectivo `ceil(bossMaxHp x RATIO_ORO)`);
    adaptador en `GamePage.jsx` (pago al vencer al Boss —victoria = FIN DE
    PARTIDA— vía `events`, mismo flujo de oro existente); back solo si el
    oro/vida viven en tabla `bosses` (campo o `efectos[].value`, ver RF-12).
  - Criterio de aceptación: oro parametrizado sin valores efectivos salvo
    aprobación; oro base de TIENDA (5/enemigo con arma, 10 con Apostador) sigue
    para Pica/Trébol del encuentro salvo decisión contraria; sin tocar
    `calculateWeaponPrice`/`calculateHealPrice`.
  - Test esperado: `f(maxHp, params)` determinista con params de ejemplo;
    momento de pago documentado (al vencer vs por tramo); `pnpm test` verde.
  - Bloqueado: `RATIO_ORO`/forma de `f` y momento de pago; ubicación del campo
    (columna propia vs `efectos[].value`); requiere migración si columna nueva
    (ver spec.md RF-4a/RF-12).
  - Aprobaciones necesarias: balance (constitución 2) para `f`/ratio/momento;
    migración + seeder (constitución 1) si vive en tabla `bosses`.
