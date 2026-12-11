# Spec 004 — Boss victoria ronda 10

Secciones afectadas: §09-bosses/Victoria, §09-bosses/Vida, §09-bosses/Oro del Boss, §09-bosses/Derrota, §10-salida-derrotas

## Contexto y objetivo

Esta spec redefine la condición de victoria ligada al Boss sin fijar balance: el Boss pasa a ser un enemigo más (duro) y la única vía de victoria es completar la baraja de la ronda 10. Todo valor de calibrado queda bloqueado (requiere aprobación separada de balance). Cambios en `docs/spec/` requieren aprobación del usuario (principio 2).

Decisiones del usuario (fuente de verdad, principio 2):

- El Boss NUNCA dispara victoria ni fin de partida, ni en ronda 10/20/30 ni invocado desde admin antes de tiempo.
- Único trigger de victoria: completar la baraja de la ronda 10 para pasar a ronda 11 (11+ es postgame).
- La vida del Boss se calibra para que completar la baraja implique Boss muerto, SIN fijar valores (E sin definir; ALFA/MARGEN + RATIO_ORO inertes).

## Historias de usuario

- H1: Como jugador quiero que dejar al Boss a 0 solo me dé su oro y la ronda continúe, para seguir jugando la baraja completa.
- H2: Como jugador quiero que la victoria llegue solo al completar la baraja de la ronda 10 (paso a ronda 11), para tener una regla única y predecible.
- H3: Como usuario del panel admin quiero que un Boss invocado antes de tiempo tampoco termine la partida, para tener que completar la ronda entera igualmente.

## Requisitos funcionales (EARS, verificables)

- RF-1 (regla nueva; §09-bosses/Victoria): CUANDO `bossHp` llegue a 0 durante un encuentro de Boss (ronda 10/20/30 o invocado desde admin), EL SISTEMA NO declara victoria NI fin de partida y mantiene activo el flujo de ronda/encuentro hasta completarse.
- RF-2 (regla nueva; §09-bosses/Oro del Boss): CUANDO `bossHp` llegue a 0, EL SISTEMA paga `oroBoss` una sola vez (sin duplicar al recargar), marca al Boss como derrotado (sin más contraataques ni efectos suyos) y CONTINÚA el encuentro/ronda con el resto de la baraja (manos, huidas y tienda/modificadores según flujo normal).
- RF-3 (regla nueva; §10-salida-derrotas): CUANDO se complete la baraja de la ronda 10 para pasar de ronda (paso a ronda 11), EL SISTEMA declara victoria y fin de partida con guardado automático (`POST /partidas`, sin duplicar al recargar). Las rondas 11+ son postgame (fuera de esta victoria).
- RF-4 (calibrado sin valores; §09-bosses/Vida): EL SISTEMA calibra la vida del Boss (`bossMaxHp`) de modo que completar la baraja implique Boss muerto, SIN fijar ningún valor efectivo en esta spec: `E` (= `nEnemigosEncuentro`) queda sin definir y `ALFA`/`MARGEN` + `RATIO_ORO` quedan inertes (sin efecto hasta aprobación separada de balance).
- RF-5 (admin; §09-bosses/Victoria): SI el Boss fue invocado desde admin antes de tiempo, EL SISTEMA aplica RF-1 y RF-2 sin excepción: a 0 solo da `oroBoss` y la ronda debe completarse entera (no hay atajo a victoria ni a siguiente ronda).

### Unchanged explícitos (no cambian en esta spec)

- U1 (§09-bosses/Daño al Boss): el daño al Boss sigue siendo V/2 sobre enemigos Pica/Trébol, acumulación exacta y redondeo según COMBATE.
- U2 (§09-bosses/Contraataque + §09-bosses/Cadencia): contraataque 6/7/6 + escalado y cadencia cada 3 manos (huir cuenta como mano).
- U3 (§09-bosses/Efectos únicos): Plaga/Vampirismo/Corrosión solo durante su encuentro.
- U4 (§09-bosses/Derrota): jugador a 0 durante el encuentro = derrota normal con ronda del encuentro, sin logros, sin duplicar.
- U5 (§09-bosses/Oro del Boss): el oro base de TIENDA por enemigos del encuentro sigue salvo decisión contraria (no se toca `calculateWeaponPrice`/`calculateHealPrice`).

## Requisitos no funcionales

- Lógica nueva en `front/src/game/` como funciones puras `(state, effect, extra) => (state, handled, events)`; sin azar/DOM/contexto en puro (vía `events`), JSDoc en front según capa, idioma por principio 6; `game/` nunca llama a `t()`.
- Adaptador fino sin reescrituras de golpe de `GamePage.jsx` ni `MatchProvider.jsx`; vista tonta (JSX sin texto hardcodeado, todo por `t()` con paridad es/en).
- Toda función nueva con test en `__tests__/` y `pnpm test` en verde (principio 4).
- Sin dependencias nuevas, migraciones/seeders ni cambios en `routes/api.php`/auth: cualquier necesidad se registra como aprobación previa, no se aplica.

## Casos límite

- Boss a 0 a mitad de baraja: se cobra `oroBoss` una vez y la ronda sigue (sin contraataques del Boss).
- Baraja completa con Boss aún vivo: no debe ocurrir por calibrado (RF-4); si ocurriese, NO hay victoria por Boss (RF-1) y se registra como anomalía.
- Muerte simultánea (Boss y jugador a 0 en la misma resolución): orden pendiente (ver Dudas).
- Recarga/cierre o salida con personaje durante el encuentro: derrota según §10-salida-derrotas (keepalive, sin logros, sin duplicar).
- Boss invocado desde admin en ronda < 10 y ronda completada: no dispara victoria de ronda 10 (RF-5 + RF-3 solo aplica a ronda 10 real).

## Fuera de alcance

- Fijar valores de balance: `E`, `ALFA`/`MARGEN`, `RATIO_ORO`, vida/daño/cadencia efectivos (requieren aprobación separada).
- Migraciones/seeders, columna de oro en `bosses`, sprites, `routes/api.php`, auth/roles/throttle, `calculateWeaponPrice`/`calculateHealPrice`.
- Postgame 11+: reglas propias fuera de esta victoria.
- Boss como personaje jugable `/personaje` (balance, sprite, localización, logros).

## Criterios de finalización

- RF-1…RF-5 verificables con test; ningún valor de balance fijado de forma efectiva.
- `docs/spec/` actualizado solo con aprobación del usuario (T1); front capas 1–2 + tests en verde.
- Conflicto con §09-bosses/Victoria registrado y resuelto vía aprobación, no en silencio.

## Dudas abiertas

- Conflicto idea-spec (compatible solo con aprobación): §09-bosses/Victoria dice hoy «Boss a 0 = FIN DE PARTIDA con victoria»; esta spec propone lo contrario (RF-1). Requiere aprobación previa para editar `docs/spec/` (principio 2). Bloquea T1.
- - [NECESITA ACLARACIÓN] Orden de resolución en muerte simultánea (¿gana la derrota del jugador o se ignora por Boss ya a 0 sin victoria?). Cita §09-bosses/Victoria y §09-bosses/Derrota. Bloquea el test de ese caso.
- - [NECESITA ACLARACIÓN] Definición exacta de «completar la baraja de la ronda 10» (última mano resuelta vs paso efectivo a ronda 11; interacción con huida en la última mano). Cita §10-salida-derrotas. Bloquea RF-3.
- Balance bloqueado (aprobación previa requerida, no se propone ningún número): `E` sin definir; `ALFA`/`MARGEN` + `RATIO_ORO` inertes; vida mínima 60/60/65 y daños 6/7/6 siguen como propuesta pendiente, no efectiva. Cita §09-bosses/Vida. Bloquea RF-4 hasta aprobación separada.
- Si la victoria por completar baraja exigiese campos nuevos en `POST /partidas` o tocase `routes/api.php`/auth, requiere aprobación previa (principios 1 y 5). Cita §10-salida-derrotas.
