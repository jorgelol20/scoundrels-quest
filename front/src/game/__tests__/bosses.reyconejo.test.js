import { describe, it, expect } from 'vitest';
import {
    BOSS_ACHIEVEMENTS,
    BOSS_BASE_DAMAGE,
    BOSS_DEFAULTS,
    BOSS_MIN_HP,
    CARROT_CRAZE_BOSS,
    initBossEncounter,
    isCarrotCrazeBoss,
    resolveBossEnd,
} from '../bosses.js';

/**
 * Spec 005 — Rey conejo asesino: cuarto Boss, daño base 10, vida mínima 65,
 * logro `victoria_rey_conejo` y marca `sed_zanahorias` (RF03/RF04/RF07).
 */
describe('Rey conejo asesino (spec 005)', () => {
    it('catálogo puro: daño 10, vida 65 y logro de victoria', () => {
        expect(BOSS_BASE_DAMAGE.rey_conejo_asesino).toBe(10);
        expect(BOSS_MIN_HP.rey_conejo_asesino).toBe(65);
        expect(BOSS_ACHIEVEMENTS.rey_conejo_asesino).toBe('victoria_rey_conejo');
    });

    it('inicia el encuentro con su vida mínima 65', () => {
        const { state, handled, events } = initBossEncounter(
            { ...BOSS_DEFAULTS },
            { codigo: CARROT_CRAZE_BOSS },
            { round: 10, fixedHp: 0, variableHp: 0 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([]);
        expect(state.bossCodigo).toBe('rey_conejo_asesino');
        expect(state.bossMaxHp).toBe(65);
        expect(state.bossHp).toBe(65);
        expect(state.bossActive).toBe(true);
    });

    it('identifica solo el código del Rey conejo', () => {
        expect(isCarrotCrazeBoss(CARROT_CRAZE_BOSS)).toBe(true);
        expect(isCarrotCrazeBoss('dracula')).toBe(false);
        expect(isCarrotCrazeBoss(null)).toBe(false);
    });

    it('al derrotarlo emite el logro victoria_rey_conejo y no victoria de partida', () => {
        const { state, handled, events } = resolveBossEnd(
            {
                ...BOSS_DEFAULTS,
                bossCodigo: 'rey_conejo_asesino',
                bossHp: 0,
                bossMaxHp: 65,
                bossActive: true,
            },
            { health: 12 },
        );
        expect(handled).toBe(true);
        expect(state.bossDefeated).toBe(true);
        expect(events).toEqual([{
            type: 'bossDefeated',
            codigo: 'rey_conejo_asesino',
            achievement: 'victoria_rey_conejo',
        }]);
        expect(events.some((event) => event?.type === 'bossVictory')).toBe(false);
    });
});
