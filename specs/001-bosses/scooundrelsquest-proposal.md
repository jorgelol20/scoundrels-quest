# Propuesta SCOUNDRELSQUEST.md — BOSSES + redondeo COMBATE (PROPUESTA pendiente aprobación principio 2 — NO editar SCOUNDRELSQUEST.md)

> Estado: PROPUESTA. Todo lo aquí redactado está pendiente de aprobación previa (principio 2 balance; principios 1/5 para persistencia). No se ha tocado SCOUNDRELSQUEST.md.

## Propuesta 1) Nueva sección === BOSSES === (texto exacto propuesto para insertar tras MINIBOSSES y antes de SALIDA Y DERROTAS)

```md
# === BOSSES ===

> PROPUESTA pendiente de aprobación (principio 2). Los Bosses son un desafío periódico diferenciado de los minibosses (sección MINIBOSSES).

Cada 10 rondas (10, 20, 30, etc.) se inicia un encuentro de Boss en lugar del flujo de ronda normal.

El Boss NO es una Carta. Es una entidad independiente de la baraja (excepto por la forma de atacarle: solo se le daña atacando enemigos Pica/Trébol con V/2) y aparece en una zona separada de la UI, con barra de vida propia (bossHp / bossMaxHp) y sprite propio, fuera del tapete de 4 cartas.

Daño al Boss: al resolver un ataque contra una carta de enemigo (Pica/Trébol) de valor V durante el encuentro, el daño base al Boss es V/2 sobre el valor de la carta (ej.: 10 -> 5). La acumulación interna es exacta; la aplicación/visualización redondea hacia arriba (ceil) según la regla de redondeo de COMBATE (ej.: 13 -> 6,5 interno, 7 aplicado/mostrado).

Contraataque del Boss: daño base por Boss 6/7/6 (Rey Lich 6, Drácula 7, Zombie putrefacto 6) + escalado f(enemigos, ronda) en función de los enemigos (única vía de dañarle) y de la ronda del encuentro (10/20/30). El daño aplicado del Boss se redondea hacia abajo (floor) según COMBATE.

Cadencia: el Boss contraataca cada 3 manos (mano = cartas en mesa). Huir cuenta como una mano jugada del encuentro.

Efectos únicos (solo durante su encuentro):
- Rey Lich: Plaga de la muerte — cada 5 manos, −2 de vida máxima permanente hasta derrotarlo; al huir, la recuperación tarda una mano más.
- Drácula: Vampirismo — si el arma del jugador es menor que 7, roba hasta 3 de vida; cada 5 manos, un enemigo aleatorio es derrotado y cura a Drácula puntos igual a su valor.
- Zombie putrefacto: Corrosión — cada 5 manos, +1 de veneno permanente; −2 de curación general.

Vida del Boss: vida mínima por Boss 60/60/65 (Rey Lich 60, Drácula 60, Zombie putrefacto 65) + fórmula de escalado por ronda/enemigos (RF-7).

Oro del Boss: oro en función de su vida máxima, oroBoss = f(bossMaxHp, params) (ejemplo no efectivo: ceil(bossMaxHp × RATIO_ORO)), pagado al vencer al Boss. El oro base de TIENDA (5 por enemigo con arma, 10 con Apostador) sigue aplicando a los enemigos Pica/Trébol del encuentro salvo decisión contraria.

Victoria: Boss a 0 = FIN DE PARTIDA con victoria (no se continúa a la siguiente ronda, sin tienda ni modificadores posteriores).
Derrota: jugador a 0 durante el encuentro = derrota normal con ronda = 10 en POST /partidas (victoria: false, sin logros, sin duplicar al recargar).
```

## Propuesta 2) Añadido regla de redondeo en COMBATE (texto exacto propuesto para añadir al final de COMBATE)

```md
Regla de redondeo: todo daño infligido POR enemigos (incluidos Bosses) se redondea siempre hacia abajo (floor) y todo daño infligido POR el usuario (incluido el daño al Boss) se redondea siempre hacia arriba (ceil); la acumulación interna es exacta y el redondeo aplica en la aplicación y visualización.
```

## Trazabilidad con specs/001-bosses/spec.md

- Vida 60/60/65 → RF-2 / RF-8 / RF-11 / RF-12.
- V/2 + oro f(max) → RF-4a.
- floor/ceil (interna exacta) → RF-4b + añadido COMBATE.
- Cadencia 3 + huida = mano → RF-6.
- Escalado enemigos → RF-7.
- Fin/derrota ronda 10 → RF-9 / RF-10.
- Entidad independiente (no Carta, zona UI separada, barra propia, recurso GET /bosses + seeder Bosses) → RF-11 / RF-12 + RF-1 / RF-3.

---

# TEXTO LISTO PARA COPIAR

```md
# === BOSSES ===

> PROPUESTA pendiente de aprobación (principio 2). Los Bosses son un desafío periódico diferenciado de los minibosses (sección MINIBOSSES).

Cada 10 rondas (10, 20, 30, etc.) se inicia un encuentro de Boss en lugar del flujo de ronda normal.

El Boss NO es una Carta. Es una entidad independiente de la baraja (excepto por la forma de atacarle: solo se le daña atacando enemigos Pica/Trébol con V/2) y aparece en una zona separada de la UI, con barra de vida propia (bossHp / bossMaxHp) y sprite propio, fuera del tapete de 4 cartas.

Daño al Boss: al resolver un ataque contra una carta de enemigo (Pica/Trébol) de valor V durante el encuentro, el daño base al Boss es V/2 sobre el valor de la carta (ej.: 10 -> 5). La acumulación interna es exacta; la aplicación/visualización redondea hacia arriba (ceil) según la regla de redondeo de COMBATE (ej.: 13 -> 6,5 interno, 7 aplicado/mostrado).

Contraataque del Boss: daño base por Boss 6/7/6 (Rey Lich 6, Drácula 7, Zombie putrefacto 6) + escalado f(enemigos, ronda) en función de los enemigos (única vía de dañarle) y de la ronda del encuentro (10/20/30). El daño aplicado del Boss se redondea hacia abajo (floor) según COMBATE.

Cadencia: el Boss contraataca cada 3 manos (mano = cartas en mesa). Huir cuenta como una mano jugada del encuentro.

Efectos únicos (solo durante su encuentro):
- Rey Lich: Plaga de la muerte — cada 5 manos, −2 de vida máxima permanente hasta derrotarlo; al huir, la recuperación tarda una mano más.
- Drácula: Vampirismo — si el arma del jugador es menor que 7, roba hasta 3 de vida; cada 5 manos, un enemigo aleatorio es derrotado y cura a Drácula puntos igual a su valor.
- Zombie putrefacto: Corrosión — cada 5 manos, +1 de veneno permanente; −2 de curación general.

Vida del Boss: vida mínima por Boss 60/60/65 (Rey Lich 60, Drácula 60, Zombie putrefacto 65) + fórmula de escalado por ronda/enemigos (RF-7).

Oro del Boss: oro en función de su vida máxima, oroBoss = f(bossMaxHp, params) (ejemplo no efectivo: ceil(bossMaxHp × RATIO_ORO)), pagado al vencer al Boss. El oro base de TIENDA (5 por enemigo con arma, 10 con Apostador) sigue aplicando a los enemigos Pica/Trébol del encuentro salvo decisión contraria.

Victoria: Boss a 0 = FIN DE PARTIDA con victoria (no se continúa a la siguiente ronda, sin tienda ni modificadores posteriores).
Derrota: jugador a 0 durante el encuentro = derrota normal con ronda = 10 en POST /partidas (victoria: false, sin logros, sin duplicar al recargar).
```

```md
Regla de redondeo: todo daño infligido POR enemigos (incluidos Bosses) se redondea siempre hacia abajo (floor) y todo daño infligido POR el usuario (incluido el daño al Boss) se redondea siempre hacia arriba (ceil); la acumulación interna es exacta y el redondeo aplica en la aplicación y visualización.
```
