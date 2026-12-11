# === BOSSES ===

Los Bosses son un desafío periódico diferenciado de los minibosses (sección MINIBOSSES).

Cada 10 rondas (10, 20, 30, etc.) se inicia un encuentro de Boss en lugar del flujo de ronda normal.

Selección de Boss: el Boss de cada encuentro de ronda múltiplo de 10 se sortea de forma aleatoria entre los 4 bosses (Rey Lich, Drácula, Zombie putrefacto, Rey conejo asesino).

El Boss NO es una Carta. Es una entidad independiente de la baraja (excepto por la forma de atacarle: solo se le daña atacando enemigos Pica/Trébol con V/2) y aparece en una zona separada de la UI, con barra de vida propia (bossHp / bossMaxHp) y sprite propio, fuera del tapete de 4 cartas.

Daño al Boss: al resolver un ataque contra una carta de enemigo (Pica/Trébol) de valor V durante el encuentro, el daño base al Boss es V/2 sobre el valor de la carta (ej.: 10 -> 5). La acumulación interna es exacta; la aplicación/visualización redondea hacia arriba (ceil) según la regla de redondeo de COMBATE (ej.: 13 -> 6,5 interno, 7 aplicado/mostrado).

Contraataque del Boss: daño base por Boss 6/7/6/10 (Rey Lich 6, Drácula 7, Zombie putrefacto 6, Rey conejo asesino 10) + escalado f(enemigos, ronda) en función de los enemigos (única vía de dañarle) y de la ronda del encuentro (10/20/30). El daño aplicado del Boss se redondea hacia abajo (floor) según COMBATE.

Cadencia: el Boss contraataca cada 3 manos (mano = cartas en mesa). Huir cuenta como una mano jugada del encuentro.

Efectos únicos (solo durante su encuentro):
- Rey Lich: Plaga de la muerte — cada 5 manos, −2 de vida máxima permanente hasta derrotarlo; al huir, la recuperación tarda una mano más.
- Drácula: Vampirismo — si el arma del jugador es menor que 7, roba hasta 3 de vida; cada 5 manos, un enemigo aleatorio es derrotado y cura a Drácula puntos igual a su valor.
- Zombie putrefacto: Corrosión — cada 5 manos, +1 de veneno permanente; −2 de curación general.
- Rey conejo asesino: Sed de zanahorias — todas las fuentes de curación, restauración de habilidades y reducción de daño están desactivadas excepto las cartas de curación (Corazones con tipo heal). Bloqueados: poción curativa del Alquimista, Drenaje de Vitalidad, 13-Diamante, heal_roulete, progresive_heal, 13-Corazón (dmg_reduction) y 11-Corazón (restore_ability). El personaje Vampiro conserva únicamente su robo de vida de personaje.

Vida del Boss: vida mínima por Boss 60/60/65/65 (Rey Lich 60, Drácula 60, Zombie putrefacto 65, Rey conejo asesino 65) + fórmula de escalado por ronda/enemigos (RF-7). La vida se calibra para que completar la baraja implique Boss muerto, sin valores efectivos: E (= nEnemigosEncuentro) sin definir y ALFA/MARGEN inertes.

Oro del Boss: oro en función de su vida máxima, oroBoss = f(bossMaxHp, params) (ejemplo no efectivo: ceil(bossMaxHp × RATIO_ORO)), pagado una sola vez al dejar al Boss a 0, sin fin de partida. El oro base de TIENDA (5 por enemigo con arma, 10 con Apostador) sigue aplicando a los enemigos Pica/Trébol del encuentro salvo decisión contraria.

Victoria: el Boss NUNCA dispara victoria ni fin de partida. Dejar al Boss a 0 solo paga su oro y el encuentro/ronda continúa hasta completarse (vale para rondas 10/20/30 y para Boss invocado desde admin antes de tiempo).
Derrota: jugador a 0 durante el encuentro = derrota normal con la ronda del encuentro en POST /partidas (victoria: false, sin logros, sin duplicar al recargar).
