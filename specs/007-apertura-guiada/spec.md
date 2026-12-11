# Spec — Apertura guiada de la primera partida

Secciones afectadas: tutorial en partida (spec 006), §01-resumen (flujo de partida)

## Contexto y objetivo

La primera partida (o la siguiente tras pulsar «Reiniciar tutorial») debe empezar con una
apertura medio guiada: dos manos preparadas que enseñan a equipar un arma, atacar, cambiar
de arma y terminar la mano. Las acciones que no correspondan al paso actual se bloquean
hasta completarlo, con un aviso claro. Después de esas dos manos, la partida sigue normal.

Decisiones cerradas con el usuario (2026-12-11):

- Duración: **2 manos**.
- Nivel de guía: **bloquear acciones** hasta completar el paso actual.
- «Reiniciar tutorial» aplica la apertura en la **siguiente partida nueva**, no en la actual.
- La composición del mazo no cambia: solo se reordenan 7 cartas.

## Historias de usuario

- H1: Como jugador nuevo quiero que la primera partida me enseñe los botones básicos sin
  tener que leer el tutorial del menú.
- H2: Como jugador nuevo quiero que el juego me impida hacer algo que todavía no entiendo
  y me indique exactamente qué hacer.
- H3: Como jugador que ya sabe jugar quiero poder reiniciar el tutorial y volver a ver la
  apertura guiada en mi siguiente partida.

## Requisitos funcionales (EARS, verificables)

- RF01 (mazo; §01-resumen): CUANDO empiece una partida nueva con la apertura pendiente,
  EL SISTEMA coloca como primeras 7 cartas robadas:
  - Mano 1: Diamante 5, Pica 3, Trébol 6, Corazón 5.
  - Mano 2: Diamante 7, Pica 6, Corazón 6.
  El resto del mazo conserva su orden aleatorio; no se duplica ni se pierde ninguna carta.
- RF02 (fallback): SI falta alguna de las 7 cartas concretas, EL SISTEMA no activa la
  apertura ni bloquea acciones; la partida empieza normal.
- RF03 (pasos): La apertura avanza por estos pasos:
  1. `equip_5`: solo se puede jugar el Diamante 5.
  2. `attack_3`: solo se puede jugar la Pica 3.
  3. `free_1`: se puede jugar cualquier carta (fin de la mano 1).
  4. `equip_7`: solo se puede jugar el Diamante 7.
  5. `attack_6`: solo se puede jugar la Pica 6.
  6. `free_2`: se puede jugar cualquier carta (fin de la mano 2).
  7. `done`: apertura completada.
- RF04 (bloqueo): MIENTRAS el paso actual sea forzado (`equip_5`, `attack_3`, `equip_7`,
  `attack_6`), EL SISTEMA bloquea jugar cualquier otra carta, huir y usar la habilidad.
  Cada intento muestra el aviso del paso actual.
- RF05 (avance): EL SISTEMA avanza de paso al jugar la carta correcta; en los pasos libres,
  avanza al repartir la mano siguiente.
- RF06 (final): CUANDO se reparte la tercera mano (fin de la mano 2), EL SISTEMA cierra la
  apertura, desbloquea todo y marca la apertura como completada.
- RF07 (persistencia): La apertura pendiente/completada se guarda en `localStorage`
  (`sq_guided_opening_done`). «Reiniciar tutorial» la deja pendiente para la siguiente
  partida nueva.
- RF08 (compatibilidad): Si el jugador ya tenía consejos vistos antes de esta feature y no
  hay marca de apertura, EL SISTEMA no la fuerza; puede activarla reiniciando el tutorial.
- RF09 (consejos): Durante la apertura se muestra el aviso del paso actual; al completarla
  no se repiten los consejos genéricos de mano, arma, enemigo y curación.
- RF10 (sin consejos): SI los consejos están desactivados, EL SISTEMA no activa la apertura
  ni bloquea acciones; la marca queda pendiente por si se reactivan.
- RF11 (foco visual): MIENTRAS el paso actual sea forzado, EL SISTEMA oscurece el resto de
  la pantalla y resalta con borde/brillo la carta que toca jugar. El foco no intercepta
  clics (el bloqueo real lo hace RF04) y desaparece en los pasos libres y al completar.

## Requisitos no funcionales

- Lógica pura en `front/src/game/guidedOpening.js`, sin React, DOM, i18n ni azar.
- Test por función nueva en `front/src/game/__tests__/guidedOpening.test.js`.
- Textos visibles solo vía `t()` con paridad es/en.
- Cambios localizados en `GamePage.jsx`; sin reescrituras.
- Sin dependencias nuevas, migraciones ni cambios de infraestructura.

## Casos límite

- Modificadores que eliminan cartas antes de la primera ronda: si falta una de las 7, no
  hay apertura (RF02).
- Vida baja por modificador al empezar: el reparto adaptativo puede cambiar una carta, pero
  la Pica 3 y el arma siguen en la mano; los pasos siguen siendo válidos.
- El jugador abandona o pierde durante la apertura: la marca sigue pendiente y la apertura
  vuelve a aparecer en la siguiente partida nueva.
- El jugador desactiva los consejos a mitad de la apertura: se desbloquea la partida y la
  apertura queda pendiente.
- El jugador usa la habilidad o huye en un paso libre: permitido.
- Si un modificador ya equipó un arma, se salta `equip_5` y se empieza atacando. Si al
  empezar la mano 2 el arma equipada ya vale ≥7, se salta `equip_7` para no degradarla.

## Fuera de alcance

- Apertura guiada en partidas ya empezadas o continuadas.
- Cambiar la composición del mazo o el balance de cartas.
- Tutorial separado del menú (`/jugar/tutorial`).
- Nuevas dependencias o cambios en el back.

## Criterios de finalización

- RF01–RF10 verificables con test y `pnpm test` en verde.
- `node scripts/check-rules.mjs --base=<ref>` sin ERROR nuevo.
- `MEMORY.md` actualizado.
