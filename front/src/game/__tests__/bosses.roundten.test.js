import { describe, it, expect } from 'vitest';
import {
    resolveRoundTenVictory,
    ROUND_TEN_VICTORY_ROUND,
} from '../bosses.js';

/**
 * Tests T3 (spec 004, RF-3 §10-salida-derrotas): solo completar la baraja
 * de la ronda 10 (paso efectivo a ronda 11) dispara victoria. Rondas 9/11
 * u otras con baraja completa NO la disparan (11+ es postgame), ronda 10
 * incompleta tampoco, y un Boss invocado desde admin en ronda 4 con
 * baraja completa tampoco (RF-5). Sin azar, DOM ni t(); sin balance.
 */
const empty = { dungeonCount: 0, roomCount: 0 };

describe('T3 spec 004: completar baraja ronda 10 → victoria', () => {
    it('baraja completa en ronda 10 dispara victoria con paso a ronda 11', () => {
        const state = { rounds: 10 };
        const out = resolveRoundTenVictory(state, empty);
        expect(out.handled).toBe(true);
        expect(out.events).toEqual([
            { type: 'roundTenVictory', rounds: 10, nextRound: 11 },
        ]);
        expect(ROUND_TEN_VICTORY_ROUND).toBe(10);
    });

    it.each([9, 11, 20])('baraja completa en ronda %i NO dispara victoria', (rounds) => {
        const out = resolveRoundTenVictory({ rounds }, empty);
        expect(out.handled).toBe(false);
        expect(out.events).toEqual([]);
    });

    it.each([
        ['mazmorra con cartas', { dungeonCount: 3, roomCount: 0 }],
        ['sala con cartas', { dungeonCount: 0, roomCount: 2 }],
        ['ambas con cartas', { dungeonCount: 3, roomCount: 2 }],
    ])('ronda 10 incompleta (%s) NO dispara victoria', (_label, effect) => {
        const out = resolveRoundTenVictory({ rounds: 10 }, effect);
        expect(out.handled).toBe(false);
        expect(out.events).toEqual([]);
    });

    it('boss admin en ronda 4 con baraja completa NO dispara victoria', () => {
        const out = resolveRoundTenVictory(
            { rounds: 4, bossActive: true, bossCodigo: 'rey_lich', bossHp: 0 },
            empty,
        );
        expect(out.handled).toBe(false);
        expect(out.events).toEqual([]);
    });

    it('sin conteos no hay victoria silenciosa', () => {
        const out = resolveRoundTenVictory({ rounds: 10 }, {});
        expect(out.handled).toBe(false);
        expect(out.events).toEqual([]);
    });
});
