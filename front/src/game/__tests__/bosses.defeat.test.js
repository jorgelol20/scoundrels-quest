import { describe, it, expect } from 'vitest';
import {
    BOSS_DEFEAT_ROUND,
    resolveBossDefeatRounds,
    isPlayerDefeated,
} from '../bosses.js';

/**
 * Tests T10 (spec 001, RF-10): derrota por Boss = derrota normal en ronda
 * intermedia con ronda fija 10 en el `POST /partidas`.
 *
 * La detección (`isPlayerDefeated`, salud a 0) ya está cubierta en T6
 * (`bosses.end.test.js`); aquí se fija la ronda registrada y su elección
 * documentada (10 fijo del primer Boss frente a la ronda real del
 * encuentro 10/20/30, pendiente en spec.md RF-10). Sin azar, DOM ni `t()`.
 */
describe('BOSS_DEFEAT_ROUND', () => {
    it('es la ronda del primer Boss (10)', () => {
        expect(BOSS_DEFEAT_ROUND).toBe(10);
    });
});

describe('resolveBossDefeatRounds', () => {
    it('devuelve 10 (derrota normal en ronda intermedia)', () => {
        expect(resolveBossDefeatRounds()).toBe(10);
    });

    it('coincide con la constante fijada', () => {
        expect(resolveBossDefeatRounds()).toBe(BOSS_DEFEAT_ROUND);
    });

    it('la derrota se detecta igual que la normal (salud a 0)', () => {
        expect(isPlayerDefeated(0)).toBe(true);
        expect(isPlayerDefeated(1)).toBe(false);
    });
});
