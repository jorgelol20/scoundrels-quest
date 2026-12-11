import { describe, it, expect } from 'vitest';
import { setAdminGold } from '../adminMatch.js';

describe('setAdminGold (solo-dev, fijación exacta con suelo 0)', () => {
    it('fija un valor válido sin tocar el resto del estado', () => {
        const state = { gold: 12, health: 18, rounds: 4, room: [{ key: 'r1' }] };
        const { state: next, handled, events } = setAdminGold(state, { gold: 200 });
        expect(handled).toBe(true);
        expect(next.gold).toBe(200);
        expect(next.health).toBe(18);
        expect(next.rounds).toBe(4);
        expect(next.room).toEqual([{ key: 'r1' }]);
        expect(events[0].type).toBe('adminGoldSet');
        expect(events[0].gold).toBe(200);
        expect(events[0].previousGold).toBe(12);
        expect(events[0].logs).toEqual([{ key: 'logs.adminGoldSet', params: { amount: 200 } }]);
    });

    it('acepta cantidad directa y baja valor para quitar dinero', () => {
        const { state: next, handled } = setAdminGold({ gold: 100 }, 30);
        expect(handled).toBe(true);
        expect(next.gold).toBe(30);
    });

    it('negativos fijan 0: el total nunca queda negativo', () => {
        const { state: next, handled, events } = setAdminGold({ gold: 50 }, { gold: -30 });
        expect(handled).toBe(true);
        expect(next.gold).toBe(0);
        expect(events[0].logs).toEqual([{ key: 'logs.adminGoldSet', params: { amount: 0 } }]);
    });

    it('decimales se truncan a entero', () => {
        const { state: next, handled } = setAdminGold({ gold: 0 }, { gold: 99.9 });
        expect(handled).toBe(true);
        expect(next.gold).toBe(99);
    });

    it('rechaza no-numérico/NaN/Infinity sin mutar', () => {
        for (const bad of ['200', NaN, Infinity, null, undefined, {}]) {
            const state = { gold: 40 };
            const { state: next, handled, events } = setAdminGold(state, { gold: bad });
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(next).toBe(state);
        }
    });

    it('sin estado válido se rechaza sin romper', () => {
        const { handled, events } = setAdminGold(null, { gold: 10 });
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });
});
