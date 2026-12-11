import { describe, it, expect } from 'vitest';
import {
    DEAL_DEFAULTS,
    clusterEnemiesForStrongWeapon,
    effectiveWeaponValue,
    isEnemyCard,
    isHealingCard,
    isLowHealth,
    isWeaponCard,
    leadingEnemyCount,
    planRoomDraw,
    updateEnemyStreak,
} from '../deal.js';

const card = (palo, valor, key) => ({ palo, valor, key: key ?? `${palo}-${valor}` });
const enemy = (valor, key) => card('Pica', valor, key);
const heart = (valor, key) => card('Corazon', valor, key);
const weapon = (valor, key) => card('Diamante', valor, key);
const keys = (cards) => cards.map((c) => c.key).sort();

describe('deal: helpers', () => {
    it('identifica palos de enemigo, arma y curación', () => {
        expect(isEnemyCard(enemy(5))).toBe(true);
        expect(isEnemyCard(card('Trebol', 5))).toBe(true);
        expect(isEnemyCard(card('Miniboss', 5))).toBe(false);
        expect(isWeaponCard(weapon(5))).toBe(true);
        expect(isHealingCard(heart(5))).toBe(true);
        expect(isHealingCard(heart(11))).toBe(false);
        expect(isHealingCard(heart(14))).toBe(false);
        expect(isHealingCard(weapon(5))).toBe(false);
    });

    it('valor efectivo: 11–13 hacen 10 y 14 mantiene 14', () => {
        expect(effectiveWeaponValue(null)).toBe(0);
        expect(effectiveWeaponValue(weapon(7))).toBe(7);
        expect(effectiveWeaponValue(weapon(10))).toBe(10);
        expect(effectiveWeaponValue(weapon(11))).toBe(10);
        expect(effectiveWeaponValue(weapon(13))).toBe(10);
        expect(effectiveWeaponValue(weapon(14))).toBe(14);
    });

    it('vida baja: 5/20 sí, 6/20 no, 0/20 no', () => {
        expect(isLowHealth(5, 20)).toBe(true);
        expect(isLowHealth(6, 20)).toBe(false);
        expect(isLowHealth(0, 20)).toBe(false);
        expect(isLowHealth(5, 0)).toBe(false);
        expect(isLowHealth(5, 21)).toBe(true);
    });

    it('racha: cuenta enemigos iniciales y se corta con no enemigo', () => {
        expect(leadingEnemyCount([enemy(2), enemy(3), heart(4)])).toBe(2);
        expect(leadingEnemyCount([heart(4), enemy(2)])).toBe(0);
        expect(updateEnemyStreak(4, [enemy(2), enemy(3)])).toBe(6);
        expect(updateEnemyStreak(4, [enemy(2), heart(3), enemy(4)])).toBe(1);
    });
});

describe('deal: RF01 curación con vida baja', () => {
    it('sube el corazón más cercano y quita el enemigo de mayor valor', () => {
        const deck = [
            enemy(2, 'e2'),
            heart(5, 'h5'),
            enemy(6, 'e6'),
            enemy(7, 'e7'),
            enemy(8, 'e8'),
            enemy(9, 'e9'),
        ];

        const plan = planRoomDraw({ dungeon: deck, needed: 4, health: 5, maxHealth: 20 });

        expect(plan.cards).toHaveLength(4);
        expect(plan.cards[0]).toMatchObject({ key: 'h5', palo: 'Corazon' });
        expect(plan.cards.map((c) => c.key)).not.toContain('e9');
        expect(plan.dungeon.map((c) => c.key)).toContain('e9');
        // Tras el corazón quedan 3 enemigos seguidos: la racha es 3.
        expect(plan.enemyStreak).toBe(3);
    });

    it('no reordena si el corazón queda fuera de la ventana de 8', () => {
        const deck = [
            heart(5, 'h5'),
            enemy(2, 'e2'),
            enemy(3, 'e3'),
            enemy(4, 'e4'),
            enemy(5, 'e5'),
            enemy(6, 'e6'),
            enemy(7, 'e7'),
            enemy(8, 'e8'),
            enemy(9, 'e9'),
            enemy(10, 'e10'),
            enemy(11, 'e11'),
            enemy(12, 'e12'),
        ];

        const plan = planRoomDraw({ dungeon: deck, needed: 4, health: 3, maxHealth: 20 });

        expect(plan.cards.map((c) => c.key)).toEqual(['e12', 'e11', 'e10', 'e9']);
        expect(plan.dungeon.map((c) => c.key)).toContain('h5');
    });

    it('no reordena si la mano ya tiene una curación válida', () => {
        const deck = [heart(5, 'h5'), enemy(6, 'e6'), enemy(7, 'e7'), enemy(8, 'e8')];
        const room = [heart(4, 'h4')];

        const plan = planRoomDraw({ dungeon: deck, room, needed: 3, health: 4, maxHealth: 20 });

        expect(plan.cards.map((c) => c.key)).toEqual(['e8', 'e7', 'e6']);
        expect(plan.dungeon.map((c) => c.key)).toEqual(['h5']);
    });

    it('no reordena con anticura o sed de zanahorias', () => {
        const deck = [heart(5, 'h5'), enemy(6, 'e6'), enemy(7, 'e7'), enemy(8, 'e8')];

        const plan = planRoomDraw({
            dungeon: deck,
            needed: 3,
            health: 4,
            maxHealth: 20,
            healBlocked: true,
        });

        expect(plan.cards.map((c) => c.key)).toEqual(['e8', 'e7', 'e6']);
        expect(plan.dungeon.map((c) => c.key)).toEqual(['h5']);
    });

    it('no reordena con vida por encima del 25 %', () => {
        const deck = [heart(5, 'h5'), enemy(6, 'e6'), enemy(7, 'e7'), enemy(8, 'e8')];

        const plan = planRoomDraw({ dungeon: deck, needed: 3, health: 6, maxHealth: 20 });

        expect(plan.cards.map((c) => c.key)).toEqual(['e8', 'e7', 'e6']);
        expect(plan.dungeon.map((c) => c.key)).toEqual(['h5']);
    });

    it('no inventa curación si no queda ninguna en el mazo', () => {
        const deck = [enemy(6, 'e6'), enemy(7, 'e7'), enemy(8, 'e8'), weapon(9, 'w9')];

        const plan = planRoomDraw({ dungeon: deck, needed: 4, health: 3, maxHealth: 20 });

        expect(plan.cards.map((c) => c.key)).toEqual(['w9', 'e8', 'e7', 'e6']);
        expect(plan.dungeon).toEqual([]);
    });
});

describe('deal: RF03 arma tras 5 enemigos seguidos', () => {
    it('sube el arma más cercana y corta la racha al dibujarla', () => {
        const deck = [
            weapon(7, 'w7'),
            enemy(2, 'e2'),
            enemy(6, 'e6'),
            enemy(7, 'e7'),
            enemy(8, 'e8'),
            enemy(9, 'e9'),
        ];

        const plan = planRoomDraw({
            dungeon: deck,
            needed: 4,
            health: 10,
            maxHealth: 20,
            enemyStreak: 4,
        });

        expect(plan.cards[0]).toMatchObject({ key: 'w7', palo: 'Diamante' });
        expect(plan.cards.map((c) => c.key)).not.toContain('e9');
        expect(plan.dungeon.map((c) => c.key)).toContain('e9');
        // El arma corta la racha y los 3 enemigos siguientes la reinician.
        expect(plan.enemyStreak).toBe(3);
    });

    it('no garantiza arma si ya hay una equipada', () => {
        const deck = [weapon(7, 'w7'), enemy(6, 'e6'), enemy(7, 'e7'), enemy(8, 'e8'), enemy(9, 'e9')];

        const plan = planRoomDraw({
            dungeon: deck,
            needed: 4,
            health: 10,
            maxHealth: 20,
            weapon: weapon(10, 'equipped'),
            enemyStreak: 8,
        });

        expect(plan.cards.map((c) => c.key)).toEqual(['e9', 'e8', 'e7', 'e6']);
        expect(plan.dungeon.map((c) => c.key)).toEqual(['w7']);
        expect(plan.enemyStreak).toBe(0);
    });

    it('no garantiza arma si ya hay una en la mano', () => {
        const deck = [weapon(7, 'w7'), enemy(6, 'e6'), enemy(7, 'e7')];
        const room = [enemy(5, 'e5'), weapon(8, 'w8')];

        const plan = planRoomDraw({
            dungeon: deck,
            room,
            needed: 2,
            health: 10,
            maxHealth: 20,
            enemyStreak: 8,
        });

        expect(plan.cards.map((c) => c.key)).toEqual(['e7', 'e6']);
        expect(plan.dungeon.map((c) => c.key)).toEqual(['w7']);
    });

    it('no garantiza arma si no queda ninguna en el mazo', () => {
        const deck = [enemy(6, 'e6'), enemy(7, 'e7'), heart(8, 'h8'), enemy(9, 'e9')];

        const plan = planRoomDraw({
            dungeon: deck,
            needed: 4,
            health: 10,
            maxHealth: 20,
            enemyStreak: 8,
        });

        expect(plan.cards.map((c) => c.key)).toEqual(['e9', 'h8', 'e7', 'e6']);
        expect(plan.dungeon).toEqual([]);
    });

    it('no garantiza arma si la mano empieza con una carta que corta la racha', () => {
        const deck = [weapon(7, 'w7'), enemy(6, 'e6'), enemy(7, 'e7'), heart(8, 'h8')];

        const plan = planRoomDraw({
            dungeon: deck,
            needed: 4,
            health: 10,
            maxHealth: 20,
            enemyStreak: 8,
        });

        expect(plan.cards.map((c) => c.key)).toEqual(['h8', 'e7', 'e6', 'w7']);
        expect(plan.dungeon).toEqual([]);
    });
});

describe('deal: RF04 prioridad curación sobre arma', () => {
    it('con vida baja aplica curación y no fuerza también el arma', () => {
        const deck = [
            heart(5, 'h5'),
            weapon(8, 'w8'),
            enemy(6, 'e6'),
            enemy(7, 'e7'),
            enemy(8, 'e8'),
            enemy(9, 'e9'),
        ];

        const plan = planRoomDraw({
            dungeon: deck,
            needed: 4,
            health: 3,
            maxHealth: 20,
            enemyStreak: 4,
        });

        expect(plan.cards[0]).toMatchObject({ key: 'h5', palo: 'Corazon' });
        expect(plan.cards.map((c) => c.key)).not.toContain('w8');
        expect(plan.dungeon.map((c) => c.key)).toEqual(expect.arrayContaining(['w8', 'e9']));
    });
});

describe('deal: RF05 integridad del mazo', () => {
    it('un intercambio no duplica ni pierde cartas', () => {
        const deck = [
            heart(5, 'h5'),
            weapon(8, 'w8'),
            enemy(6, 'e6'),
            enemy(7, 'e7'),
            enemy(8, 'e8'),
            enemy(9, 'e9'),
        ];
        const before = keys(deck);

        const plan = planRoomDraw({ dungeon: deck, needed: 4, health: 3, maxHealth: 20 });
        const after = keys([...plan.cards, ...plan.dungeon]);

        expect(after).toEqual(before);
    });
});

describe('deal: RF02 agrupar enemigos con arma fuerte', () => {
    const mixedDeck = [
        enemy(2, 'e2'),
        heart(3, 'h3'),
        weapon(4, 'w4'),
        enemy(5, 'e5'),
        heart(6, 'h6'),
        enemy(7, 'e7'),
        weapon(8, 'w8'),
        enemy(9, 'e9'),
        heart(10, 'h10'),
    ];

    it('con arma ≥ 8 y vida sana saca los enemigos primero', () => {
        const plan = clusterEnemiesForStrongWeapon(mixedDeck, weapon(10), 20, 20);
        const drawOrder = [...plan].reverse();

        expect(drawOrder.slice(0, 3).every((c) => isEnemyCard(c))).toBe(true);
        expect(drawOrder.slice(3, 8).every((c) => !isEnemyCard(c))).toBe(true);
        // La carta fuera de la ventana conserva su sitio (se roba la última).
        expect(drawOrder.slice(8)).toEqual([{ palo: 'Pica', valor: 2, key: 'e2' }]);
        expect(keys(plan)).toEqual(keys(mixedDeck));
    });

    it('no reordena con arma débil, sin arma o con vida baja', () => {
        expect(clusterEnemiesForStrongWeapon(mixedDeck, weapon(7), 20, 20)).toEqual(mixedDeck);
        expect(clusterEnemiesForStrongWeapon(mixedDeck, null, 20, 20)).toEqual(mixedDeck);
        expect(clusterEnemiesForStrongWeapon(mixedDeck, weapon(10), 5, 20)).toEqual(mixedDeck);
    });

    it('no reordena si hay menos de 2 enemigos en la ventana', () => {
        const deck = [heart(3, 'h3'), weapon(4, 'w4'), enemy(5, 'e5'), heart(6, 'h6')];

        expect(clusterEnemiesForStrongWeapon(deck, weapon(10), 20, 20)).toEqual(deck);
    });

    it('no muta el mazo de entrada', () => {
        const original = [...mixedDeck];
        clusterEnemiesForStrongWeapon(mixedDeck, weapon(11), 20, 20);
        expect(mixedDeck).toEqual(original);
    });

    it('usa la ventana configurada', () => {
        const plan = clusterEnemiesForStrongWeapon(mixedDeck, weapon(10), 20, 20, {
            clusterWindow: 4,
        });
        // Solo se reordena el último tramo de 4: [e7, w8, e9, h10] → [w8, h10, e7, e9].
        expect(plan.slice(-4).map((c) => c.key)).toEqual(['w8', 'h10', 'e7', 'e9']);
    });
});

describe('deal: parámetros aprobados', () => {
    it('mantiene los umbrales de la spec 006', () => {
        expect(DEAL_DEFAULTS).toEqual({
            lowHealthRatio: 0.25,
            lookahead: 8,
            enemyStreakForWeapon: 5,
            strongWeaponValue: 8,
            clusterWindow: 8,
        });
    });
});
