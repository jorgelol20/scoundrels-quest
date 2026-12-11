import { describe, it, expect } from 'vitest';
import { openAdminShop } from '../adminMatch.js';

describe('openAdminShop (spec 003 T9, RF-10)', () => {
    it('abre la tienda vigente sin tocar el resto del estado', () => {
        const state = {
            shopAvailable: false,
            rounds: 4,
            gold: 12,
            health: 18,
            room: [{ key: 'r1' }],
        };
        const { state: next, handled, events } = openAdminShop(state);
        expect(handled).toBe(true);
        expect(next.shopAvailable).toBe(true);
        expect(next.rounds).toBe(4);
        expect(next.gold).toBe(12);
        expect(next.health).toBe(18);
        expect(next.room).toEqual([{ key: 'r1' }]);
        expect(events).toEqual([{ type: 'adminShopOpened' }]);
    });

    it('no altera precios ni efectos: el evento no lleva valores de tienda', () => {
        const { events } = openAdminShop({ shopAvailable: false });
        expect(JSON.stringify(events)).not.toMatch(/price|precio|calculate/i);
    });

    it('sin estado válido se rechaza sin romper', () => {
        const { handled, events } = openAdminShop(null);
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });
});
