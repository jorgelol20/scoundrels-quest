/**
 * Reparto adaptativo de la mano (spec 006).
 *
 * Acota el azar del barajado sin sustituirlo: garantiza una salida cuando la
 * vida está baja, agrupa enemigos si el arma equipada es fuerte y evita
 * sequías largas sin arma. Funciones puras: sin React, DOM ni `Math.random`.
 * El adaptador (`GamePage.fillRoom`) aporta el estado y aplica el plan.
 */

/** Parámetros aprobados en la spec 006. */
export const DEAL_DEFAULTS = Object.freeze({
    /** Vida baja: 25 % de la vida máxima (5/20). */
    lowHealthRatio: 0.25,
    /** Ventana de búsqueda: 8 cartas (2 manos). */
    lookahead: 8,
    /** Enemigos seguidos sin arma para garantizarla. */
    enemyStreakForWeapon: 5,
    /** Valor efectivo mínimo para considerar un arma fuerte. */
    strongWeaponValue: 8,
    /** Cartas que se reordenan al agrupar enemigos. */
    clusterWindow: 8,
});

/** Palo de los enemigos normales (los minibosses usan `Miniboss`). */
export const isEnemyCard = (card) => card?.palo === 'Pica' || card?.palo === 'Trebol';

/** Palo de las armas. */
export const isWeaponCard = (card) => card?.palo === 'Diamante';

/**
 * Curación válida para la garantía de vida baja. Se excluyen 11 (restaura
 * habilidad, no cura) y 14 (ruleta, puede hacer daño).
 *
 * @param {object} card
 * @returns {boolean}
 */
export const isHealingCard = (card) => {
    if (card?.palo !== 'Corazon') return false;
    const value = Number(card?.valor);
    return value !== 11 && value !== 14;
};

/**
 * Valor de daño efectivo del arma: 11–13 hacen 10 de daño; 14 (Excalibur)
 * mantiene su valor.
 *
 * @param {object|null|undefined} weapon
 * @returns {number}
 */
export const effectiveWeaponValue = (weapon) => {
    const value = Number(weapon?.valor);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return value >= 14 ? 14 : Math.min(value, 10);
};

/**
 * ¿La vida está en el umbral de ayuda (≤ 25 % por defecto)?
 *
 * @param {number} health
 * @param {number} maxHealth
 * @param {number} [ratio]
 * @returns {boolean}
 */
export const isLowHealth = (health, maxHealth, ratio = DEAL_DEFAULTS.lowHealthRatio) => {
    const max = Number(maxHealth);
    const hp = Number(health);
    if (!Number.isFinite(max) || !Number.isFinite(hp) || max <= 0 || hp <= 0) return false;
    return hp <= max * ratio;
};

/** Normaliza la racha de enemigos a un entero no negativo. */
const sanitizeStreak = (value) => {
    const streak = Number(value);
    return Number.isFinite(streak) && streak > 0 ? Math.floor(streak) : 0;
};

/**
 * Enemigos consecutivos al principio del reparto (en orden de robo).
 *
 * @param {Array} cards
 * @returns {number}
 */
export const leadingEnemyCount = (cards) => {
    let count = 0;
    for (const card of Array.isArray(cards) ? cards : []) {
        if (!isEnemyCard(card)) break;
        count += 1;
    }
    return count;
};

/**
 * Actualiza la racha de enemigos con las cartas dibujadas en orden de robo.
 * Cualquier carta que no sea enemigo corta la racha.
 *
 * @param {number} streak racha previa
 * @param {Array} cardsInDrawOrder
 * @returns {number}
 */
export const updateEnemyStreak = (streak, cardsInDrawOrder) => {
    let next = sanitizeStreak(streak);
    for (const card of Array.isArray(cardsInDrawOrder) ? cardsInDrawOrder : []) {
        next = isEnemyCard(card) ? next + 1 : 0;
    }
    return next;
};

/**
 * Planifica el reparto de la mano. El mazo guarda la siguiente carta al final
 * del array (mismo orden que `fillRoom`: `slice(-n).reverse()`).
 *
 * Reglas (spec 006 RF01–RF05):
 * - RF01: vida baja + sin curación válida → sube la curación más cercana.
 * - RF03: 5 enemigos seguidos sin arma → sube el arma más cercana.
 * - RF04: si se aplica la curación, no se fuerza además el arma.
 * - RF05: solo intercambia posiciones; nunca duplica ni pierde cartas.
 *
 * @param {object} input
 * @param {Array} input.dungeon mazo completo (siguiente carta al final)
 * @param {Array} [input.room] cartas que ya están en la mano
 * @param {number} input.needed cartas que hay que robar
 * @param {number} input.health vida actual
 * @param {number} input.maxHealth vida máxima
 * @param {object|null} [input.weapon] arma equipada
 * @param {number} [input.enemyStreak] racha de enemigos seguidos
 * @param {boolean} [input.healBlocked] anticura / sed de zanahorias activos
 * @param {number} [input.lookahead] ventana de búsqueda
 * @returns {{cards: Array, dungeon: Array, enemyStreak: number}}
 */
export const planRoomDraw = (input = {}) => {
    const {
        dungeon,
        room = [],
        needed = 0,
        health,
        maxHealth,
        weapon = null,
        enemyStreak = 0,
        healBlocked = false,
        lookahead = DEAL_DEFAULTS.lookahead,
    } = input;

    const deck = Array.isArray(dungeon) ? [...dungeon] : [];
    const count = Math.max(0, Math.min(Math.floor(Number(needed) || 0), deck.length));
    if (count === 0) {
        return { cards: [], dungeon: deck, enemyStreak: sanitizeStreak(enemyStreak) };
    }

    const tailStart = deck.length - count;
    const hand = Array.isArray(room) ? room : [];
    const currentDraw = () => deck.slice(tailStart);
    const currentHand = () => [...hand, ...currentDraw()];
    const inHand = (predicate) => currentHand().some(predicate);

    /** Índice de la carta más cercana al robo fuera del lote actual. */
    const findNearest = (predicate) => {
        const from = tailStart - 1;
        const to = Math.max(0, deck.length - Math.max(0, lookahead));
        for (let i = from; i >= to; i -= 1) {
            if (predicate(deck[i])) return i;
        }
        return -1;
    };

    /** Sustituye el enemigo de mayor valor del lote por la carta indicada. */
    const replaceHighestEnemy = (replacementIndex) => {
        let bestIndex = -1;
        let bestValue = -Infinity;
        for (let i = tailStart; i < deck.length; i += 1) {
            if (!isEnemyCard(deck[i])) continue;
            const value = Number(deck[i]?.valor) || 0;
            if (value > bestValue) {
                bestValue = value;
                bestIndex = i;
            }
        }
        if (bestIndex < 0 || replacementIndex < 0 || replacementIndex === bestIndex) return false;
        [deck[bestIndex], deck[replacementIndex]] = [deck[replacementIndex], deck[bestIndex]];
        return true;
    };

    let applied = false;

    // RF01: vida baja → curación asegurada.
    if (isLowHealth(health, maxHealth) && !healBlocked && !inHand(isHealingCard)) {
        const heartIndex = findNearest(isHealingCard);
        if (heartIndex >= 0) {
            applied = replaceHighestEnemy(heartIndex);
        }
    }

    // RF03: racha de enemigos sin arma → arma asegurada (RF04: si ya se
    // aplicó la curación, no se fuerza también el arma en esta mano).
    if (!applied && !weapon && !inHand(isWeaponCard)) {
        const drawnInDrawOrder = currentDraw().reverse();
        const leading = leadingEnemyCount(drawnInDrawOrder);
        const streak = sanitizeStreak(enemyStreak);
        if (leading > 0 && streak + leading >= DEAL_DEFAULTS.enemyStreakForWeapon) {
            const weaponIndex = findNearest(isWeaponCard);
            if (weaponIndex >= 0) {
                applied = replaceHighestEnemy(weaponIndex);
            }
        }
    }

    const cards = currentDraw().reverse();
    const nextStreak = weapon ? 0 : updateEnemyStreak(enemyStreak, cards);

    return {
        cards,
        dungeon: deck.slice(0, tailStart),
        enemyStreak: nextStreak,
    };
};

/**
 * Agrupa enemigos al principio del próximo reparto cuando el arma es fuerte
 * y la vida está por encima del umbral (RF02). Sin arma, con arma débil o
 * con vida baja devuelve el mazo intacto.
 *
 * @param {Array} dungeon
 * @param {object|null} weapon
 * @param {number} health
 * @param {number} maxHealth
 * @param {{strongWeaponValue?: number, clusterWindow?: number}} [options]
 * @returns {Array}
 */
export const clusterEnemiesForStrongWeapon = (dungeon, weapon, health, maxHealth, options = {}) => {
    const deck = Array.isArray(dungeon) ? [...dungeon] : [];
    const strongValue = options.strongWeaponValue ?? DEAL_DEFAULTS.strongWeaponValue;
    const windowSize = options.clusterWindow ?? DEAL_DEFAULTS.clusterWindow;

    if (!weapon || effectiveWeaponValue(weapon) < strongValue) return deck;
    if (isLowHealth(health, maxHealth)) return deck;

    const size = Math.min(windowSize, deck.length);
    if (size < 2) return deck;

    const start = deck.length - size;
    const tail = deck.slice(start);
    const enemies = tail.filter(isEnemyCard);
    if (enemies.length < 2) return deck;

    const nonEnemies = tail.filter((card) => !isEnemyCard(card));

    // El orden de robo es el inverso del array: los enemigos van al final
    // del tramo para que salgan primero.
    return [...deck.slice(0, start), ...nonEnemies, ...enemies];
};
