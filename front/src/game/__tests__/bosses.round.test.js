import { describe, it, expect } from 'vitest';
import {
    BOSS_DEFAULTS,
    applyBossDamage,
    applyBossCounterattack,
    roundEnemyDamage,
    roundUserDamage,
} from '../bosses.js';

/**
 * T9 (spec 001, RF-4b): redondeo floor/ceil con acumulación interna exacta.
 * Regla PROPUESTA pendiente de aprobación (sin editar SCOUNDRELSQUEST.md):
 * daño de enemigos (incl. Boss) siempre floor, daño del usuario (incl.
 * daño al Boss V/2) siempre ceil; el redondeo aplica solo en la
 * aplicación/visualización (adaptador/vista con `fmtNum`).
 */
describe('roundEnemyDamage / roundUserDamage (T9, RF-4b)', () => {
    it('daño enemigo: floor (6,5 -> 6; entero intacto)', () => {
        expect(roundEnemyDamage(6.5)).toBe(6);
        expect(roundEnemyDamage(6)).toBe(6);
        expect(roundEnemyDamage(7.9)).toBe(7);
    });

    it('daño usuario: ceil (6,5 -> 7; entero intacto)', () => {
        expect(roundUserDamage(6.5)).toBe(7);
        expect(roundUserDamage(6)).toBe(6);
        expect(roundUserDamage(6.1)).toBe(7);
    });
});

describe('applyBossDamage con redondeo aplicado (T9)', () => {
    /** Encuentro activo con vida 60 (mínimo aprobado rey_lich/dracula). */
    const activeBoss = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'rey_lich',
        bossHp: 60,
        bossMaxHp: 60,
        bossActive: true,
    });

    it('V=13: interno 6,5 exacto, aplicado/mostrado 7', () => {
        const { state, handled, events } = applyBossDamage(
            activeBoss(),
            { palo: 'Pica', valor: 13 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(53.5);
        expect(events[0].damage).toBe(6.5);
        expect(events[0].appliedDamage).toBe(7);
        expect(events[0].appliedBossHp).toBe(53);
    });

    it('V=10: interno 5, aplicado 5 (par sin cambio)', () => {
        const { state, handled, events } = applyBossDamage(
            activeBoss(),
            { palo: 'Trebol', valor: 10 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(55);
        expect(events[0].damage).toBe(5);
        expect(events[0].appliedDamage).toBe(5);
        expect(events[0].appliedBossHp).toBe(55);
    });

    it('acumulación interna exacta: 6,5 + 6,5 = 13 (estado puro sin redondeo)', () => {
        const first = applyBossDamage(activeBoss(), { palo: 'Pica', valor: 13 });
        const second = applyBossDamage(first.state, { palo: 'Trebol', valor: 13 });
        expect(second.handled).toBe(true);
        expect(second.state.bossHp).toBe(47);
        expect(first.events[0].appliedDamage).toBe(7);
        expect(second.events[0].appliedDamage).toBe(7);
    });

    it('aplicado con suelo 0 (no negativo en la aplicación)', () => {
        const { events } = applyBossDamage(
            { ...activeBoss(), bossHp: 3 },
            { palo: 'Pica', valor: 13 },
        );
        expect(events[0].damage).toBe(6.5);
        expect(events[0].appliedDamage).toBe(7);
        expect(events[0].appliedBossHp).toBe(0);
    });
});

describe('applyBossCounterattack con redondeo aplicado (T9)', () => {
    /** Encuentro activo para los casos de contraataque. */
    const activeBoss = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'dracula',
        bossHp: 60,
        bossMaxHp: 60,
        bossActive: true,
    });

    it('daño fraccionario 6,5 -> aplicado 6 (floor)', () => {
        const { handled, events } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6.5, codigo: 'dracula' },
            { round: 10 },
        );
        expect(handled).toBe(true);
        expect(events[0].damage).toBe(6.5);
        expect(events[0].appliedDamage).toBe(6);
    });

    it('daño entero: aplicado idéntico al exacto', () => {
        const { handled, events } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10 },
        );
        expect(handled).toBe(true);
        expect(events[0].damage).toBe(6);
        expect(events[0].appliedDamage).toBe(6);
    });
});
