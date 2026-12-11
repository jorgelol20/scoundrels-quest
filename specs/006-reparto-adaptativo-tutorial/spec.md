# Spec — Reparto adaptativo, tutorial en partida y ajustes superpuestos

Secciones afectadas: §01-resumen, §02-cartas (reparto), §10-salida-derrotas (salida a ajustes)

## Contexto y objetivo

El barajado actual es uniforme (`lodash/shuffle`). La crítica recibida señala que el azar sin
restricciones produce manos injugables (4 enemigos altos sin arma ni curación) y que el
tutorial del menú no se lee. Esta spec acota el reparto sin quitar variedad, añade avisos
contextuales en partida y permite abrir Ajustes sin abandonar la partida.

Decisiones cerradas con el usuario (2026-12-11):

- Vida baja = ≤ 25 % de la vida máxima (5/20).
- Ventana de búsqueda del reparto = 8 cartas (2 manos).
- Arma garantizada tras 5 enemigos seguidos sin arma equipada.
- Arma fuerte = valor efectivo ≥ 8.
- El reordenamiento por arma fuerte solo aplica con vida > 25 %.
- Tutorial: coach marks de primera partida (B) + tips just-in-time tipo Zelda (C),
  reactivables desde Ajustes.
- Ajustes en partida: modal superpuesto, nunca navegando fuera de `/jugar`.

## Historias de usuario

- H1: Como jugador quiero que el reparto me dé una salida cuando estoy a punto de morir,
  sin que el juego deje de ser un reto.
- H2: Como jugador con un arma fuerte quiero que los enemigos lleguen agrupados para
  aprovechar la ventaja.
- H3: Como jugador sin arma quiero que, tras una racha larga de enemigos, aparezca un arma
  si todavía queda alguna en el mazo.
- H4: Como jugador nuevo quiero que el juego me explique las mecánicas mientras juego,
  no en un tutorial aparte que no voy a leer.
- H5: Como jugador quiero poder volver a ver los consejos si los desactivo o los olvido.
- H6: Como jugador quiero abrir Ajustes en mitad de la partida sin que cuente como derrota.

## Requisitos funcionales (EARS, verificables)

- RF01 (vida baja; §02-cartas): CUANDO la vida sea ≤ 25 % de la vida máxima y la mano no
  contenga una carta de curación válida, EL SISTEMA sustituye la carta de mayor valor de la
  mano por la curación más cercana dentro de las próximas 8 cartas del mazo. Si no hay
  curación en la ventana, no se altera el reparto. Curación válida: Corazón distinto de
  11 (restaura habilidad) y 14 (ruleta). Si `anticura` o `sed_zanahorias` están activos, no
  se aplica la garantía.
- RF02 (arma fuerte; §02-cartas): CUANDO el arma equipada tenga valor efectivo ≥ 8 y la vida
  sea > 25 %, EL SISTEMA agrupa a los enemigos de las próximas 8 cartas al principio del
  reparto (orden de robo), conservando el orden relativo dentro de enemigos y no enemigos.
  Con arma débil, sin arma o con vida baja no se reordena.
- RF03 (arma asegurada; §02-cartas): CUANDO no haya arma equipada ni en la mano y se acumulen
  5 enemigos seguidos, EL SISTEMA sustituye la carta de mayor valor de la mano por el arma
  más cercana dentro de las próximas 8 cartas. Si no queda ninguna arma en el mazo, no se
  altera el reparto. Un arma dibujada reinicia la racha.
- RF04 (prioridad; §02-cartas): SI en la misma mano coinciden RF01 y RF03, EL SISTEMA aplica
  primero la curación y no fuerza también el arma.
- RF05 (integridad; §02-cartas): Las sustituciones de RF01/RF03 son intercambios: ninguna
  carta se duplica ni se pierde, y el mazo conserva el resto de cartas.
- RF06 (coach marks; tutorial): EL SISTEMA muestra avisos contextuales no bloqueantes la
  primera vez que se cumple cada hito: primera mano, primera arma, primer enemigo, primera
  curación, primera huida disponible, primera habilidad disponible, primera tienda, primer
  miniboss, primer jefe y primer modificador.
- RF07 (tips just-in-time; tutorial): EL SISTEMA muestra un aviso breve al aparecer por
  primera vez un miniboss, un jefe o una selección de modificador, sin bloquear la acción.
- RF08 (reactivación; tutorial): EL SISTEMA permite desactivar los avisos y reiniciar el
  tutorial desde Ajustes (página y modal de partida). Al reiniciar se borran las marcas
  vistas; al reactivar, los avisos vuelven a mostrarse.
- RF09 (ajustes en partida; §10-salida-derrotas): CUANDO se pulse la tuerca del footer en
  `/jugar`, EL SISTEMA abre un modal de Ajustes sin desmontar `GamePage` y sin registrar
  derrota. Fuera de `/jugar`, la tuerca navega a `/ajustes`.
- RF10 (persistencia local; tutorial): Las marcas de avisos vistos y el interruptor se
  guardan en `localStorage` (`sq_tips_seen`, `sq_tips_enabled`). Sin datos personales.

## Requisitos no funcionales

- Lógica pura en `front/src/game/` (`deal.js`, `tips.js`), sin `Math.random`, DOM ni `t()`.
  Azar solo en el adaptador (`shuffle` inyectado).
- Tests unitarios por regla nueva en `front/src/game/__tests__/`.
- Textos visibles solo vía `t()` con paridad es/en.
- Cambios localizados: no reescribir `GamePage.jsx` ni `MatchProvider.jsx`.
- Sin dependencias nuevas, migraciones ni cambios de infraestructura.

## Casos límite

- Vida 0: no se aplica RF01 (la partida ya terminó).
- Mano con curación pero bloqueada por `anticura`/`sed_zanahorias`: sí se aplica RF01
  (la carta válida se considera no disponible).
- Sin armas restantes por haberlas gastado/descartado: RF03 no hace nada.
- Arma 14 (Excalibur) cuenta como fuerte; 11–13 cuentan como 10 de daño efectivo.
- Modo admin: las mismas reglas, sin alterar el guardado.

## Fuera de alcance

- Cambiar la composición del mazo, los valores de enemigos, armas o curaciones.
- Rebalancear `calculateWeaponPrice` / `calculateHealPrice` o probabilidades de modificadores.
- Backend, migraciones, seeders o nuevas rutas.
- Sustituir el tutorial existente de `/jugar/tutorial`.

## Criterios de finalización

- RF01–RF10 verificables con test (`deal.test.js`, `tips.test.js`) y `pnpm test` en verde.
- `node scripts/check-rules.mjs --base=<ref>` sin ERROR nuevo.
- `MEMORY.md` actualizado al terminar.
