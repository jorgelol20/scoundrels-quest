import { describe, it, expect } from 'vitest';
import { calcCombatDamage } from '../combat.js';
import { isBossRound, initBossEncounter, applyBossDamage, resolveBossEncounterCombat, calcBossCounterDamage, applyBossCounterattack, BOSS_DEFAULTS, BOSS_ROUND_STEP, BOSS_MIN_HP, resolveBossMinHp, calcBossMaxHp } from '../bosses.js';

describe('isBossRound', () => {
    it('dispara en multiplos de 10', () => {
        expect(BOSS_ROUND_STEP).toBe(10);
        expect(isBossRound(10)).toBe(true);
        expect(isBossRound(20)).toBe(true);
        expect(isBossRound(30)).toBe(true);
    });

    it('no dispara fuera de multiplo de 10', () => {
        expect(isBossRound(9)).toBe(false);
        expect(isBossRound(11)).toBe(false);
        expect(isBossRound(1)).toBe(false);
        expect(isBossRound(5)).toBe(false);
        expect(isBossRound(15)).toBe(false);
        expect(isBossRound(0)).toBe(false);
        expect(isBossRound(-10)).toBe(false);
    });

    it('rechaza no enteros y no numeros', () => {
        expect(isBossRound(10.5)).toBe(false);
        expect(isBossRound(NaN)).toBe(false);
        expect(isBossRound(undefined)).toBe(false);
        expect(isBossRound(null)).toBe(false);
        expect(isBossRound('10')).toBe(false);
    });
});

describe('initBossEncounter', () => {
    it('fija bossHp = bossMaxHp = max(minimo, fijo + variable) (T7: rey_lich minimo 60)', () => {
        const { state, handled, events } = initBossEncounter(
            { ...BOSS_DEFAULTS },
            { codigo: 'rey_lich' },
            { round: 10, fixedHp: 20, variableHp: 5 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([]);
        // 20 + 5 = 25 queda bajo el mínimo efectivo 60 → se aplica el mínimo.
        expect(state.bossMaxHp).toBe(60);
        expect(state.bossHp).toBe(60);
        expect(state.bossActive).toBe(true);
        expect(state.bossCodigo).toBe('rey_lich');
        // Sin palo: la entidad Boss nunca lleva palo de baraja.
        expect(state).not.toHaveProperty('palo');
    });

    it('handled=false si no es ronda Boss (no toca el estado)', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = initBossEncounter(
            before,
            { codigo: 'dracula' },
            { round: 9, fixedHp: 20, variableHp: 5 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });

    it('pide la variable por events si no viene inyectada (sin azar en game/)', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = initBossEncounter(
            before,
            { codigo: 'zombie_putrefacto' },
            { round: 20, fixedHp: 20 },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(events).toEqual([
            { type: 'rollBossHp', codigo: 'zombie_putrefacto', fixedHp: 20, minHp: 65, hpParams: null, round: 20 },
        ]);
    });

    it('acepta codigo pendiente de catalogo (null) sin inventar slug', () => {
        const { state, handled } = initBossEncounter(
            { ...BOSS_DEFAULTS },
            { codigo: null },
            { round: 10, fixedHp: 0, variableHp: 0 },
        );
        expect(handled).toBe(true);
        expect(state.bossActive).toBe(true);
        expect(state.bossCodigo).toBe(null);
    });
});

describe('applyBossDamage (T2: V/2 exacto)', () => {
    /** Encuentro activo con vida 100 para los casos de daño. */
    const activeBoss = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'rey_lich',
        bossHp: 100,
        bossMaxHp: 100,
        bossActive: true,
    });

    it('valor par: 10 -> 5 exactos', () => {
        const { state, handled, events } = applyBossDamage(
            activeBoss(),
            { palo: 'Pica', valor: 10 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(95);
        expect(events).toEqual([
            { type: 'bossDamaged', codigo: 'rey_lich', damage: 5, bossHp: 95, bossMaxHp: 100, appliedDamage: 5, appliedBossHp: 95 },
        ]);
    });

    it('valor impar: 13 -> 6,5 exacto (sin redondeo en el puro)', () => {
        const { state, handled, events } = applyBossDamage(
            activeBoss(),
            { palo: 'Trebol', valor: 13 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(93.5);
        expect(events[0].damage).toBe(6.5);
    });

    it('acumula exacto: 6,5 + 6,5 = 13', () => {
        const first = applyBossDamage(activeBoss(), { palo: 'Pica', valor: 13 });
        const second = applyBossDamage(first.state, { palo: 'Trebol', valor: 13 });
        expect(second.handled).toBe(true);
        expect(second.state.bossHp).toBe(87);
    });

    it('suelo 0 sin pasarse a negativo', () => {
        const { state, handled } = applyBossDamage(
            { ...activeBoss(), bossHp: 3 },
            { palo: 'Pica', valor: 10 },
        );
        expect(handled).toBe(true);
        expect(state.bossHp).toBe(0);
    });

    it('handled=false si no hay encuentro activo (no toca el estado)', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = applyBossDamage(
            before,
            { palo: 'Pica', valor: 10 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });

    it('handled=false si la carta no es Pica/Trebol (el Boss no es objetivo directo)', () => {
        const before = activeBoss();
        for (const card of [
            { palo: 'Corazon', valor: 10 },
            { palo: 'Diamante', valor: 10 },
            { palo: 'Miniboss', valor: 10 },
            { palo: 'Boss', valor: 10 },
            { palo: null, valor: 10 },
        ]) {
            const { state, handled, events } = applyBossDamage(before, card);
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(state).toEqual(before);
        }
    });

    it('handled=false con valor no numerico o no positivo', () => {
        const before = activeBoss();
        for (const card of [
            { palo: 'Pica', valor: 0 },
            { palo: 'Pica', valor: -5 },
            { palo: 'Pica', valor: null },
            { palo: 'Pica' },
            null,
        ]) {
            const { state, handled } = applyBossDamage(before, card);
            expect(handled).toBe(false);
            expect(state).toEqual(before);
        }
    });
});

describe('resolveBossEncounterCombat (T3: combate normal delegado)', () => {
    /** Encuentro activo para los casos de combate. */
    const activeBoss = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'rey_lich',
        bossHp: 100,
        bossMaxHp: 100,
        bossActive: true,
    });

    /** Entrada base de `calcCombatDamage` (crítico inyectado, sin azar). */
    const baseCombat = (overrides = {}) => ({
        hasWeapon: true,
        lastSlainValor: 12,
        slainCount: 1,
        ricochet: false,
        weaponDmg: 8,
        tameDamage: 0,
        blacksmithDmg: 0,
        mma: 0,
        pentakillTargetNumber: 0,
        pentakillDmg: 0,
        actualStreak: 0,
        userExtraDmg: 0,
        userPermanentExtraDmg: 0,
        userDmgMultiplier: 1,
        enemyDmgMultiplier: 1,
        enemyExtraDmg: 0,
        dmgReduction: 0,
        spadesExtra: 0,
        clubsExtra: 0,
        criticalPercentage: 0,
        criticalRoll: 50,
        ...overrides,
    });

    const baseLifesteal = (overrides = {}) => ({
        antiheal: false,
        healthSteal: false,
        isVampire: false,
        maxHealthSteal: 3,
        ...overrides,
    });

    const resolve = (card, combat, lifesteal) =>
        resolveBossEncounterCombat(activeBoss(), card, { combat, lifesteal });

    it('arma nueva: pega (valor enemigo menos valor arma) y slain', () => {
        const { state, handled, events } = resolve(
            { palo: 'Pica', valor: 10 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined }),
            baseLifesteal(),
        );
        expect(handled).toBe(true);
        expect(events).toHaveLength(1);
        expect(events[0].type).toBe('bossCombatResolved');
        expect(events[0].codigo).toBe('rey_lich');
        expect(events[0].combat.canUseWeapon).toBe(true);
        expect(events[0].combat.isSlain).toBe(true);
        expect(events[0].combat.finalDmg).toBe(2);
        // Planifica sin tocar la vida del Boss (la posee T2).
        expect(state.bossHp).toBe(100);
    });

    it('arma usada con enemigo mayor o igual: degradacion normal (todo el dano)', () => {
        const { events } = resolve(
            { palo: 'Trebol', valor: 12 },
            baseCombat({ lastSlainValor: 12 }),
            baseLifesteal(),
        );
        expect(events[0].combat.canUseWeapon).toBe(false);
        expect(events[0].combat.isSlain).toBe(false);
        expect(events[0].combat.finalDmg).toBe(12);
    });

    it('sin arma: MMA I/II/III pega 1/2/3', () => {
        for (const mma of [1, 2, 3]) {
            const { events } = resolve(
                { palo: 'Pica', valor: 10 },
                baseCombat({ hasWeapon: false, mma }),
                baseLifesteal(),
            );
            expect(events[0].combat.canUseWeapon).toBe(false);
            expect(events[0].combat.finalUserDmg).toBe(mma);
            expect(events[0].combat.finalDmg).toBe(10 - mma);
        }
    });

    it('3K/4K/5K: pentakill_target_number 3/4/5 + pentakill_dmg 3/4/5', () => {
        for (const tier of [3, 4, 5]) {
            const { events } = resolve(
                { palo: 'Pica', valor: 10 },
                baseCombat({
                    hasWeapon: false,
                    mma: 0,
                    pentakillTargetNumber: tier,
                    pentakillDmg: tier,
                    actualStreak: tier,
                }),
                baseLifesteal(),
            );
            expect(events[0].combat.pentakill).toBe(tier);
            expect(events[0].combat.finalUserDmg).toBe(tier);
            expect(events[0].combat.finalDmg).toBe(10 - tier);
        }
    });

    it('robo de vida con arma con tope 3 general', () => {
        const { events } = resolve(
            { palo: 'Pica', valor: 3 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined, weaponDmg: 8 }),
            baseLifesteal({ healthSteal: true, maxHealthSteal: 3 }),
        );
        expect(events[0].lifestealHeal).toBe(3);
    });

    it('vampiro con arma con tope 10', () => {
        const { events } = resolve(
            { palo: 'Pica', valor: 3 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined, weaponDmg: 13 }),
            baseLifesteal({ isVampire: true, maxHealthSteal: 10 }),
        );
        expect(events[0].lifestealHeal).toBe(10);
    });

    it('vampiro desarmado roba con tope 10', () => {
        const { events } = resolve(
            { palo: 'Trebol', valor: 2 },
            baseCombat({
                hasWeapon: false,
                mma: 3,
                pentakillTargetNumber: 3,
                pentakillDmg: 5,
                actualStreak: 3,
            }),
            baseLifesteal({ isVampire: true, maxHealthSteal: 10 }),
        );
        // finalUserDmg 3 + 5 = 8 contra valor 2: 8 - 2 = 6 (por encima del tope 3).
        expect(events[0].combat.finalUserDmg).toBe(8);
        expect(events[0].lifestealHeal).toBe(6);
    });

    it('suelo 0: el dano recibido nunca es negativo', () => {
        const { events } = resolve(
            { palo: 'Pica', valor: 5 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined, weaponDmg: 12 }),
            baseLifesteal(),
        );
        expect(events[0].combat.finalDmg).toBe(0);
    });

    it('armas 11/12/13 con degradacion normal (sin trato especial)', () => {
        for (const weaponDmg of [11, 12, 13]) {
            const fresh = resolve(
                { palo: 'Pica', valor: 10 },
                baseCombat({ slainCount: 0, lastSlainValor: undefined, weaponDmg }),
                baseLifesteal(),
            );
            expect(fresh.events[0].combat.canUseWeapon).toBe(true);
            expect(fresh.events[0].combat.finalDmg).toBe(0);
            const used = resolve(
                { palo: 'Pica', valor: 10 },
                baseCombat({ slainCount: 1, lastSlainValor: 8, weaponDmg }),
                baseLifesteal(),
            );
            expect(used.events[0].combat.canUseWeapon).toBe(false);
            expect(used.events[0].combat.finalDmg).toBe(10);
        }
    });

    it('critico determinista con criticalRoll inyectado (sin Math.random)', () => {
        const crit = resolve(
            { palo: 'Pica', valor: 10 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined, criticalPercentage: 10, criticalRoll: 5 }),
            baseLifesteal(),
        );
        expect(crit.events[0].combat.criticalMultiplier).toBe(1.5);
        const noCrit = resolve(
            { palo: 'Pica', valor: 10 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined, criticalPercentage: 10, criticalRoll: 50 }),
            baseLifesteal(),
        );
        expect(noCrit.events[0].combat.criticalMultiplier).toBe(1);
    });

    it('no duplica: equivale al calcCombatDamage directo con la misma entrada', () => {
        const card = { palo: 'Trebol', valor: 9 };
        const combat = baseCombat({
            weaponDmg: 7,
            userExtraDmg: 2,
            pentakillTargetNumber: 3,
            pentakillDmg: 4,
            actualStreak: 5,
            clubsExtra: 1,
            criticalPercentage: 20,
            criticalRoll: 7,
            guardian: { flat: 1, stance: true },
        });
        const { events } = resolve(card, combat, baseLifesteal());
        expect(events[0].combat).toEqual(
            calcCombatDamage({ ...combat, enemyValor: 9, palo: 'Trebol' }),
        );
    });

    it('reenvia la mitigacion del guardian sin inventar exencion Boss', () => {
        const without = resolve(
            { palo: 'Pica', valor: 10 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined }),
            baseLifesteal(),
        );
        const withGuardian = resolve(
            { palo: 'Pica', valor: 10 },
            baseCombat({ slainCount: 0, lastSlainValor: undefined, guardian: { flat: 1, stance: false } }),
            baseLifesteal(),
        );
        expect(withGuardian.events[0].combat.finalDmg).toBe(without.events[0].combat.finalDmg - 1);
    });

    it('handled=false sin encuentro activo', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = resolveBossEncounterCombat(
            before,
            { palo: 'Pica', valor: 10 },
            { combat: baseCombat(), lifesteal: baseLifesteal() },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });

    it('handled=false si el objetivo no es Pica/Trebol (el Boss sin palo no es objetivo directo)', () => {
        const before = activeBoss();
        for (const card of [
            { palo: 'Corazon', valor: 10 },
            { palo: 'Diamante', valor: 10 },
            { palo: 'Miniboss', valor: 10 },
            { palo: 'Boss', valor: 10 },
            { palo: null, valor: 10 },
            { palo: 'Pica', valor: 0 },
            null,
        ]) {
            const { state, handled, events } = resolveBossEncounterCombat(
                before,
                card,
                { combat: baseCombat(), lifesteal: baseLifesteal() },
            );
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(state).toEqual(before);
        }
    });

    it('handled=false sin entrada de combate', () => {
        const before = activeBoss();
        const { handled, events } = resolveBossEncounterCombat(
            before,
            { palo: 'Pica', valor: 10 },
            { lifesteal: baseLifesteal() },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });
});

describe('calcBossCounterDamage (T4: escalado parametrizado)', () => {
    it('misma base, rondas 10/20/30 con params de ejemplo: resultados distintos y deterministas', () => {
        const params = { damagePerStep: 1 };
        expect(calcBossCounterDamage(6, 10, params)).toBe(6);
        expect(calcBossCounterDamage(6, 20, params)).toBe(7);
        expect(calcBossCounterDamage(6, 30, params)).toBe(8);
        // Determinista: repetir da lo mismo (sin azar en game/).
        expect(calcBossCounterDamage(6, 20, params)).toBe(calcBossCounterDamage(6, 20, params));
    });

    it('escala por ronda pasada con damagePerRound', () => {
        expect(calcBossCounterDamage(6, 20, { damagePerRound: 0.5 })).toBe(11);
    });

    it('sin escalado silencioso: params ausentes/inválidos devuelven la base', () => {
        expect(calcBossCounterDamage(6, 20)).toBe(6);
        expect(calcBossCounterDamage(6, 20, null)).toBe(6);
        expect(calcBossCounterDamage(6, 20, {})).toBe(6);
        expect(calcBossCounterDamage(6, 30, { damagePerStep: NaN })).toBe(6);
    });

    it('null con base o ronda inválidas (sin valor efectivo inventado)', () => {
        expect(calcBossCounterDamage(undefined, 20, { damagePerStep: 1 })).toBe(null);
        expect(calcBossCounterDamage(0, 20, { damagePerStep: 1 })).toBe(null);
        expect(calcBossCounterDamage(-3, 20, { damagePerStep: 1 })).toBe(null);
        expect(calcBossCounterDamage(6, 0, { damagePerStep: 1 })).toBe(null);
        expect(calcBossCounterDamage(6, 10.5, { damagePerStep: 1 })).toBe(null);
        expect(calcBossCounterDamage(6, null, { damagePerStep: 1 })).toBe(null);
    });

    it('ronda admin temprana (no múltiplo de 10): pega la base sin escalado', () => {
        expect(calcBossCounterDamage(7, 4, { damagePerStep: 1 })).toBe(7);
        expect(calcBossCounterDamage(7, 4)).toBe(7);
    });
});

describe('applyBossCounterattack (T4: contraataque por codigo)', () => {
    /** Encuentro activo para los casos de contraataque. */
    const activeBoss = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'dracula',
        bossHp: 100,
        bossMaxHp: 100,
        bossActive: true,
    });

    it('planifica el evento bossCounterattack sin mutar el estado puro', () => {
        const before = activeBoss();
        const { state, handled, events } = applyBossCounterattack(
            before,
            { baseDamage: 6, codigo: 'dracula' },
            { round: 20, params: { damagePerStep: 1 } },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(events).toEqual([
            { type: 'bossCounterattack', codigo: 'dracula', damage: 7, appliedDamage: 7, round: 20 },
        ]);
    });

    it('handled=false sin encuentro activo (no toca el estado)', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = applyBossCounterattack(
            before,
            { baseDamage: 6, codigo: 'dracula' },
            { round: 20, params: { damagePerStep: 1 } },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });

    it('handled=false sin daño base de catálogo (GET /bosses pendiente, sin inventar 6/7/6)', () => {
        const before = activeBoss();
        for (const effect of [{ baseDamage: undefined }, { baseDamage: 0 }, null]) {
            const { state, handled, events } = applyBossCounterattack(
                before,
                effect,
                { round: 20, params: { damagePerStep: 1 } },
            );
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(state).toEqual(before);
        }
    });

    it('handled=false con ronda inválida (no entera o < 1)', () => {
        const before = activeBoss();
        for (const round of [0, 10.5, null, undefined]) {
            const { state, handled, events } = applyBossCounterattack(
                before,
                { baseDamage: 6, codigo: 'dracula' },
                { round, params: { damagePerStep: 1 } },
            );
            expect(handled).toBe(false);
            expect(events).toEqual([]);
            expect(state).toEqual(before);
        }
    });

    it('Boss admin en ronda temprana: contraataca con la base (mensaje visible)', () => {
        const before = activeBoss();
        const { handled, events } = applyBossCounterattack(
            before,
            { baseDamage: 7, codigo: 'dracula' },
            { round: 4, handsPlayed: 3 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([
            { type: 'bossCounterattack', codigo: 'dracula', damage: 7, appliedDamage: 7, round: 4 },
        ]);
    });
});
