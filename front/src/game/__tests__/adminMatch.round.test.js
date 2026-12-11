import { describe, it, expect } from 'vitest';
import {
    enemyPowerWindowForRound,
    enemyDamageForRound,
    isSettableRound,
    buildPendingEnemies,
    setAdminRound,
} from '../adminMatch.js';
import { enemyQuantityForRound } from '../cards.js';

const catalog = [
    { palo: 'Pica', valor: 2 },
    { palo: 'Trebol', valor: 3 },
    { palo: 'Pica', valor: 4 },
    { palo: 'Trebol', valor: 5 },
    { palo: 'Pica', valor: 6 },
    { palo: 'Trebol', valor: 7 },
    { palo: 'Pica', valor: 8 },
    { palo: 'Corazon', valor: 5 },
    { palo: 'Diamante', valor: 6 },
];

describe('isSettableRound', () => {
    it('acepta enteros >= 1', () => {
        expect(isSettableRound(1)).toBe(true);
        expect(isSettableRound(10)).toBe(true);
    });

    it('rechaza 0, negativas y no numéricas (CL-1)', () => {
        expect(isSettableRound(0)).toBe(false);
        expect(isSettableRound(-3)).toBe(false);
        expect(isSettableRound(NaN)).toBe(false);
        expect(isSettableRound('5')).toBe(false);
        expect(isSettableRound(null)).toBe(false);
        expect(isSettableRound(undefined)).toBe(false);
        expect(isSettableRound(2.5)).toBe(false);
        expect(isSettableRound(Infinity)).toBe(false);
    });
});

describe('crecimiento vigente por ronda', () => {
    it('ventana de poder min(10,max(2,r))–min(r+5,14)', () => {
        expect(enemyPowerWindowForRound(1)).toEqual({ minPower: 2, maxPower: 6 });
        expect(enemyPowerWindowForRound(9)).toEqual({ minPower: 9, maxPower: 14 });
        expect(enemyPowerWindowForRound(30)).toEqual({ minPower: 10, maxPower: 14 });
    });

    it('daño sin crecimiento hasta ronda 5 y floor(valor + r/5) después', () => {
        expect(enemyDamageForRound(7, 5)).toBe(7);
        expect(enemyDamageForRound(7, 6)).toBe(Math.floor(7 + 6 / 5));
        expect(enemyDamageForRound(10, 10)).toBe(Math.floor(10 + 10 / 5));
    });
});

describe('setAdminRound', () => {
    it('fija la ronda y acumula los conjuntos r=2..N con el valor de cada ronda (RF-1)', () => {
        const state = { rounds: 1, room: [{ palo: 'Pica', valor: 3 }], pendingEnemies: [], gold: 42 };
        const { state: next, handled, events } = setAdminRound(
            state,
            { round: 4 },
            { enemyCatalog: catalog },
        );
        expect(handled).toBe(true);
        expect(next.rounds).toBe(4);
        expect(next.gold).toBe(42);
        // r=2..4: 7 + 9 + 5 = 21 (la ronda 1 no añade en el flujo normal)
        const expected = enemyQuantityForRound(2) + enemyQuantityForRound(3) + enemyQuantityForRound(4);
        expect(next.pendingEnemies).toHaveLength(expected);
        // La mano se vacía sin ir a descartes (simula cambio de ronda real)
        expect(next.room).toEqual([]);
        // Cada conjunto lleva el daño referencial de SU ronda
        const byRound = events[0].addedByRound;
        expect(byRound).toEqual([
            { round: 2, quantity: enemyQuantityForRound(2) },
            { round: 3, quantity: enemyQuantityForRound(3) },
            { round: 4, quantity: enemyQuantityForRound(4) },
        ]);
        let offset = 0;
        for (const { round, quantity } of byRound) {
            const { minPower, maxPower } = enemyPowerWindowForRound(round);
            for (const card of next.pendingEnemies.slice(offset, offset + quantity)) {
                expect(['Pica', 'Trebol']).toContain(card.palo);
                // El valor crecido parte de la ventana de su propia ronda
                expect(card.valor).toBeGreaterThanOrEqual(enemyDamageForRound(minPower, round));
                expect(card.valor).toBeLessThanOrEqual(enemyDamageForRound(maxPower, round));
            }
            offset += quantity;
        }
        expect(events).toHaveLength(1);
        expect(events[0].type).toBe('adminRoundSet');
        expect(events[0].round).toBe(4);
        expect(events[0].quantity).toBe(expected);
        expect(events[0].pendingEnemies).toEqual(next.pendingEnemies);
    });

    it('ronda 1 no acumula nada (parte de la base) y vacía la mano', () => {
        const { state: next, handled, events } = setAdminRound(
            { rounds: 5, room: [{ palo: 'Pica', valor: 3 }] },
            { round: 1 },
            { enemyCatalog: catalog },
        );
        expect(handled).toBe(true);
        expect(next.pendingEnemies).toEqual([]);
        expect(next.room).toEqual([]);
        expect(events[0].quantity).toBe(0);
    });

    it('rechaza ronda inválida sin mutar (CL-1)', () => {
        for (const round of [0, -2, NaN, 'x', null, undefined, 1.5]) {
            const state = { rounds: 4, pendingEnemies: [{ palo: 'Pica', valor: 5 }] };
            const before = structuredClone(state);
            const result = setAdminRound(state, { round }, { enemyCatalog: catalog });
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
            expect(result.state).toEqual(before);
            expect(result.events).toEqual([]);
        }
    });

    it('conserva encuentro Boss y resto del estado (CL-3)', () => {
        const state = {
            rounds: 9,
            bossActive: true,
            bossCodigo: 'dracula',
            bossHp: 60,
            pendingEnemies: [],
        };
        const { state: next, handled } = setAdminRound(
            state,
            { round: 10 },
            { enemyCatalog: catalog },
        );
        expect(handled).toBe(true);
        expect(next.rounds).toBe(10);
        expect(next.bossActive).toBe(true);
        expect(next.bossCodigo).toBe('dracula');
        expect(next.bossHp).toBe(60);
    });

    it('buildPendingEnemies es determinista y asigna claves', () => {
        let n = 0;
        const uidFn = () => `k-${++n}`;
        const first = buildPendingEnemies(catalog, 2, uidFn);
        n = 0;
        const second = buildPendingEnemies(catalog, 2, uidFn);
        expect(first).toEqual(second);
        expect(first).toHaveLength(enemyQuantityForRound(2));
        for (const card of first) {
            expect(card.key).toMatch(/^k-/);
        }
    });

    it('pendientes equivalen a inserción natural: x/y de entrada y sin efecto por defecto', () => {
        const pending = buildPendingEnemies(catalog, 6, () => 'k-x');
        expect(pending.length).toBeGreaterThan(0);
        for (const card of pending) {
            expect(card.x).toBe(200);
            expect(card.y).toBe(0);
            expect(card.especial).toBe(false);
            expect(card.efectos).toBeNull();
            expect(typeof card.key).toBe('string');
        }
    });

    it('el adaptador inyecta el efecto especial sin cambiar el valor crecido', () => {
        const resolveEnemyEffect = (index, base, round) => ({
            especial: true,
            efectos: { name: 'poison', value: 3 },
        });
        const pending = buildPendingEnemies(catalog, 6, () => 'k-y', resolveEnemyEffect);
        expect(pending.length).toBeGreaterThan(0);
        for (const card of pending) {
            expect(card.especial).toBe(true);
            expect(card.efectos).toEqual({ name: 'poison', value: 3 });
            expect(card.x).toBe(200);
            expect(Number.isFinite(Number(card.valor))).toBe(true);
        }
    });

    it('setAdminRound propaga el resolver del adaptador a los pendientes', () => {
        const seenRounds = new Set();
        const { state: next, handled } = setAdminRound(
            { rounds: 1 },
            { round: 4 },
            {
                enemyCatalog: catalog,
                uidFn: () => 'k-z',
                resolveEnemyEffect: (index, base, round) => {
                    seenRounds.add(round);
                    return { especial: true, efectos: { name: 'seal', value: true } };
                },
            },
        );
        expect(handled).toBe(true);
        expect(next.pendingEnemies.length).toBeGreaterThan(0);
        for (const card of next.pendingEnemies) {
            expect(card.especial).toBe(true);
            expect(card.efectos).toEqual({ name: 'seal', value: true });
        }
        // El resolver ve cada ronda del acumulado con su referencia propia
        expect([...seenRounds].sort((a, b) => a - b)).toEqual([2, 3, 4]);
    });
});
