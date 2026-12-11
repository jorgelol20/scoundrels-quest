import { describe, it, expect } from 'vitest';
import {
    applyLichPlague,
    applyDraculaVampirism,
    applyZombieCorrosion,
    isBossEffectRound,
    BOSS_EFFECT_CATALOG,
    BOSS_DEFAULTS,
} from '../bosses.js';

/**
 * Tests T5 (spec 001, RF-8): efectos únicos parametrizados por `codigo`.
 * Contadores (`handsPlayed`), cadencia y números se inyectan por `extra`:
 * los valores del catálogo son PROPUESTA pendiente de aprobación y aquí
 * solo documentan el ejemplo (nunca balance efectivo).
 */
describe('BOSS_EFFECT_CATALOG (PROPUESTA indexada por codigo)', () => {
    it('tiene una entrada por Boss con su nombre de efecto', () => {
        expect(BOSS_EFFECT_CATALOG.rey_lich.effectName).toBe('plaga_muerte');
        expect(BOSS_EFFECT_CATALOG.dracula.effectName).toBe('vampirismo');
        expect(BOSS_EFFECT_CATALOG.zombie_putrefacto.effectName).toBe('corrosion');
    });

    it('documenta la PROPUESTA del seeder (2 / festin 5 / 1+2, cadencia 5)', () => {
        expect(BOSS_EFFECT_CATALOG.rey_lich).toMatchObject({
            maxHealthLoss: 2,
            cadenceHands: 5,
            fleeRecoveryHands: 1,
        });
        expect(BOSS_EFFECT_CATALOG.dracula).toMatchObject({
            cadenceHands: 5,
        });
        expect(BOSS_EFFECT_CATALOG.zombie_putrefacto).toMatchObject({
            poisonGain: 1,
            healPenalty: 2,
            cadenceHands: 5,
        });
    });
});

describe('isBossEffectRound', () => {
    it('toca en multiplos de la cadencia (5, 10, 15)', () => {
        expect(isBossEffectRound(5, 5)).toBe(true);
        expect(isBossEffectRound(10, 5)).toBe(true);
        expect(isBossEffectRound(15, 5)).toBe(true);
    });

    it('no toca fuera de cadencia ni en la mano 0', () => {
        expect(isBossEffectRound(4, 5)).toBe(false);
        expect(isBossEffectRound(6, 5)).toBe(false);
        expect(isBossEffectRound(0, 5)).toBe(false);
    });

    it('rechaza cadencias o contadores invalidos', () => {
        expect(isBossEffectRound(5, 0)).toBe(false);
        expect(isBossEffectRound(5, null)).toBe(false);
        expect(isBossEffectRound(undefined, 5)).toBe(false);
        expect(isBossEffectRound(5.5, 5)).toBe(false);
    });
});

describe('applyLichPlague (Rey Lich: -2 vida max cada 5 manos + huida +1)', () => {
    /** Encuentro activo del Rey Lich con vida máxima 20. */
    const activeLich = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'rey_lich',
        bossHp: 50,
        bossMaxHp: 50,
        bossActive: true,
        maxHealth: 20,
    });

    it('cada 5 manos: -2 vida maxima permanente con evento', () => {
        const { state, handled, events } = applyLichPlague(
            activeLich(),
            { codigo: 'rey_lich' },
            { handsPlayed: 5 },
        );
        expect(handled).toBe(true);
        expect(state.maxHealth).toBe(18);
        expect(events).toEqual([
            { type: 'bossLichPlague', codigo: 'rey_lich', loss: 2, maxHealth: 18 },
        ]);
    });

    it('acumula: segunda aplicacion a las 10 manos deja 16', () => {
        const first = applyLichPlague(activeLich(), { codigo: 'rey_lich' }, { handsPlayed: 5 });
        const second = applyLichPlague(first.state, { codigo: 'rey_lich' }, { handsPlayed: 10 });
        expect(second.handled).toBe(true);
        expect(second.state.maxHealth).toBe(16);
    });

    it('suelo 1 en vida maxima (no baja de 1)', () => {
        const { state, handled } = applyLichPlague(
            { ...activeLich(), maxHealth: 1 },
            { codigo: 'rey_lich' },
            { handsPlayed: 5 },
        );
        expect(handled).toBe(true);
        expect(state.maxHealth).toBe(1);
    });

    it('huida: planifica +1 mano de recuperacion sin mutar el estado', () => {
        const before = activeLich();
        const { state, handled, events } = applyLichPlague(
            before,
            { codigo: 'rey_lich' },
            { flee: true },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(events).toEqual([
            { type: 'bossLichFleePenalty', codigo: 'rey_lich', extraRecoveryHands: 1 },
        ]);
    });

    it('acepta params inyectados (cadencia 3, perdida 1)', () => {
        const { state, handled } = applyLichPlague(
            activeLich(),
            { codigo: 'rey_lich' },
            { handsPlayed: 3, params: { cadenceHands: 3, maxHealthLoss: 1 } },
        );
        expect(handled).toBe(true);
        expect(state.maxHealth).toBe(19);
    });

    it('handled=false fuera de cadencia o sin contador inyectado', () => {
        const before = activeLich();
        for (const extra of [{ handsPlayed: 4 }, {}]) {
            const { state, handled, events } = applyLichPlague(before, { codigo: 'rey_lich' }, extra);
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(state).toEqual(before);
        }
    });

    it('handled=false fuera del encuentro o con otro codigo (manda el snapshot)', () => {
        const inactive = { ...BOSS_DEFAULTS, maxHealth: 20 };
        for (const [state, effect] of [
            [inactive, { codigo: 'rey_lich' }],
            [{ ...inactive, bossCodigo: 'dracula' }, { codigo: 'dracula' }],
            [{ ...activeLich(), bossCodigo: 'dracula' }, { codigo: 'dracula' }],
        ]) {
            const { state: next, handled, events } = applyLichPlague(state, effect, { handsPlayed: 5 });
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(next).toEqual(state);
        }
    });
});

describe('applyDraculaVampirism (Dracula: solo festin cada 5 manos, sin robo)', () => {
    /** Encuentro activo de Drácula con vida 90/100. */
    const activeDracula = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'dracula',
        bossHp: 90,
        bossMaxHp: 100,
        bossActive: true,
    });

    it('sin robo al jugador: weaponDmg se ignora (handled=false sin festin debido)', () => {
        const before = activeDracula();
        const { handled, events } = applyDraculaVampirism(
            before,
            { codigo: 'dracula' },
            { weaponDmg: 6, playerHealth: 10, handsPlayed: 3 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });

    it('festin cada 5 manos: cura el valor del enemigo inyectado (tope max)', () => {
        const { state, handled, events } = applyDraculaVampirism(
            activeDracula(),
            { codigo: 'dracula' },
            { handsPlayed: 5, randomEnemyValor: 8 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(98);
        expect(events).toEqual([
            { type: 'bossDraculaFeast', codigo: 'dracula', enemyValor: 8, bossHp: 98 },
        ]);
    });

    it('festin con tope: no supera bossMaxHp', () => {
        const { state } = applyDraculaVampirism(
            activeDracula(),
            { codigo: 'dracula' },
            { handsPlayed: 10, randomEnemyValor: 50 },
        );
        expect(state.bossHp).toBe(100);
    });

    it('festin sin enemigo inyectado: pide azar y marca pendiente', () => {
        const before = activeDracula();
        const { state, handled, events } = applyDraculaVampirism(
            before,
            { codigo: 'dracula' },
            { handsPlayed: 5 },
        );
        expect(handled).toBe(true);
        expect(state.bossFeastPending).toBe(true);
        expect(events).toEqual([
            { type: 'pickRandomEnemy', codigo: 'dracula' },
        ]);
    });

    it('pendiente: mano 6 sin ser multiplo tambien intenta festin', () => {
        const pending = { ...activeDracula(), bossFeastPending: true };
        const { state, handled, events } = applyDraculaVampirism(
            pending,
            { codigo: 'dracula' },
            { handsPlayed: 6, randomEnemyValor: 8 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(98);
        expect(state.bossFeastPending).toBe(false);
        expect(events).toEqual([
            { type: 'bossDraculaFeast', codigo: 'dracula', enemyValor: 8, bossHp: 98 },
        ]);
    });

    it('pendiente sin enemigo: sigue pidiendo azar', () => {
        const pending = { ...activeDracula(), bossFeastPending: true };
        const { state, handled, events } = applyDraculaVampirism(
            pending,
            { codigo: 'dracula' },
            { handsPlayed: 6 },
        );
        expect(handled).toBe(true);
        expect(state.bossFeastPending).toBe(true);
        expect(events).toEqual([
            { type: 'pickRandomEnemy', codigo: 'dracula' },
        ]);
    });

    it('handled=false fuera de cadencia o sin nada inyectado', () => {
        const before = activeDracula();
        for (const extra of [{ handsPlayed: 3, randomEnemyValor: 8 }, {}]) {
            const { handled, events } = applyDraculaVampirism(before, { codigo: 'dracula' }, extra);
            expect(handled).toBe(false);
            expect(events).toEqual([]);
        }
    });

    it('handled=false fuera del encuentro o con otro codigo (manda el snapshot)', () => {
        const inactive = { ...BOSS_DEFAULTS };
        for (const [state, effect] of [
            [inactive, { codigo: 'dracula' }],
            [{ ...inactive, bossCodigo: 'rey_lich' }, { codigo: 'rey_lich' }],
            [{ ...activeDracula(), bossCodigo: 'rey_lich' }, { codigo: 'rey_lich' }],
        ]) {
            const noFeast = applyDraculaVampirism(state, effect, { handsPlayed: 5, randomEnemyValor: 8 });
            expect(noFeast.handled).toBe(false);
            expect(noFeast.events).toEqual([]);
            expect(noFeast.state).toEqual(state);
        }
    });
});

describe('applyZombieCorrosion (Zombie: +1 veneno cada 5 manos + -2 curacion)', () => {
    /** Encuentro activo del Zombie. */
    const activeZombie = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'zombie_putrefacto',
        bossHp: 60,
        bossMaxHp: 60,
        bossActive: true,
    });

    it('cada 5 manos: +1 veneno acumulado con evento', () => {
        const { state, handled, events } = applyZombieCorrosion(
            activeZombie(),
            { codigo: 'zombie_putrefacto' },
            { handsPlayed: 5 },
        );
        expect(handled).toBe(true);
        expect(state.bossPoisonStacks).toBe(1);
        expect(events).toEqual([
            {
                type: 'bossZombiePoison',
                codigo: 'zombie_putrefacto',
                poisonGain: 1,
                poisonStacks: 1,
            },
        ]);
    });

    it('acumula permanente: a las 10 manos lleva 2', () => {
        const first = applyZombieCorrosion(activeZombie(), { codigo: 'zombie_putrefacto' }, { handsPlayed: 5 });
        const second = applyZombieCorrosion(first.state, { codigo: 'zombie_putrefacto' }, { handsPlayed: 10 });
        expect(second.handled).toBe(true);
        expect(second.state.bossPoisonStacks).toBe(2);
    });

    it('cura 5 durante el encuentro: final 3 (-2 general)', () => {
        const before = activeZombie();
        const { state, handled, events } = applyZombieCorrosion(
            before,
            { codigo: 'zombie_putrefacto' },
            { healAmount: 5 },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(events).toEqual([
            {
                type: 'bossZombieHealPenalty',
                codigo: 'zombie_putrefacto',
                healAmount: 5,
                healPenalty: 2,
                finalHeal: 3,
            },
        ]);
    });

    it('cura pequena: suelo 0 (cura 1 -> 0)', () => {
        const { events } = applyZombieCorrosion(
            activeZombie(),
            { codigo: 'zombie_putrefacto' },
            { healAmount: 1 },
        );
        expect(events[0].finalHeal).toBe(0);
    });

    it('handled=false fuera de cadencia o sin nada inyectado', () => {
        const before = activeZombie();
        for (const extra of [{ handsPlayed: 4 }, {}]) {
            const { handled, events } = applyZombieCorrosion(before, { codigo: 'zombie_putrefacto' }, extra);
            expect(handled).toBe(false);
            expect(events).toEqual([]);
        }
    });

    it('handled=false fuera del encuentro o con otro codigo (manda el snapshot)', () => {
        const inactive = { ...BOSS_DEFAULTS };
        for (const [state, effect] of [
            [inactive, { codigo: 'zombie_putrefacto' }],
            [{ ...inactive, bossCodigo: 'dracula' }, { codigo: 'dracula' }],
            [{ ...activeZombie(), bossCodigo: 'dracula' }, { codigo: 'dracula' }],
        ]) {
            const noPoison = applyZombieCorrosion(state, effect, { handsPlayed: 5 });
            expect(noPoison.handled).toBe(false);
            expect(noPoison.events).toEqual([]);
            expect(noPoison.state).toEqual(state);
            const noPenalty = applyZombieCorrosion(state, effect, { healAmount: 5 });
            expect(noPenalty.handled).toBe(false);
            expect(noPenalty.events).toEqual([]);
            expect(noPenalty.state).toEqual(state);
        }
    });
});
