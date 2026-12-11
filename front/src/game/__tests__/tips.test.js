import { describe, it, expect } from 'vitest';
import { GAME_TIP_ORDER, pickGameTip } from '../tips.js';

const enemy = (valor = 5, key = `e${valor}`) => ({ palo: 'Pica', valor, key });
const heart = (valor = 5, key = `h${valor}`) => ({ palo: 'Corazon', valor, key });
const weapon = (valor = 5, key = `w${valor}`) => ({ palo: 'Diamante', valor, key });

describe('tips: prioridad y marcas vistas', () => {
    it('el primer aviso es la primera mano', () => {
        expect(pickGameTip({ rounds: 1, room: [enemy(), enemy(6), enemy(7), heart()] })).toBe('hand');
    });

    it('no repite avisos vistos', () => {
        const state = { rounds: 1, room: [weapon(), enemy()], seen: ['hand'] };
        expect(pickGameTip(state)).toBe('weapon');
        expect(pickGameTip({ ...state, seen: ['hand', 'weapon'] })).toBe('enemy');
    });

    it('acepta `seen` como Set', () => {
        const state = { rounds: 1, room: [weapon()], seen: new Set(['hand']) };
        expect(pickGameTip(state)).toBe('weapon');
    });

    it('el aviso de jefe manda sobre el de enemigo', () => {
        expect(pickGameTip({ rounds: 5, room: [enemy()], bossActive: true })).toBe('boss');
    });

    it('el aviso de miniboss manda sobre tienda y mano', () => {
        expect(pickGameTip({
            rounds: 5,
            room: [enemy()],
            minibossActive: true,
            shopAvailable: true,
        })).toBe('miniboss');
    });

    it('el aviso de modificador manda sobre tienda', () => {
        expect(pickGameTip({ selectModifier: true, shopAvailable: true })).toBe('modifier');
    });

    it('la tienda manda sobre la primera mano', () => {
        expect(pickGameTip({ rounds: 1, room: [enemy()], shopAvailable: true })).toBe('shop');
    });

    it('arma solo si no hay arma equipada', () => {
        expect(pickGameTip({ rounds: 1, room: [weapon()], seen: ['hand'] })).toBe('weapon');
        expect(pickGameTip({ rounds: 1, room: [weapon()], weapon: weapon(9), seen: ['hand'] })).not.toBe('weapon');
    });

    it('enemigo manda sobre curación', () => {
        expect(pickGameTip({ rounds: 2, room: [heart(), enemy()], seen: ['hand'] })).toBe('enemy');
    });

    it('huir exige haber jugado alguna carta', () => {
        expect(pickGameTip({ canFlee: true, cardsUsed: 0 })).toBeNull();
        expect(pickGameTip({ canFlee: true, cardsUsed: 1 })).toBe('flee');
    });

    it('devuelve null sin condiciones o con todo visto', () => {
        expect(pickGameTip({})).toBeNull();
        expect(pickGameTip({ room: [enemy()], seen: GAME_TIP_ORDER })).toBeNull();
    });
});
