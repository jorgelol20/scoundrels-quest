import { describe, it, expect } from 'vitest';
import {
    applyAdminModifier,
    isAdminCharacter,
    isAdminModifier,
    normalizeAdminEffects,
    setAdminCharacter,
} from '../adminMatch.js';

const modifierCatalog = [
    { id: 1, nombre: 'Robo de vida', efectos: [{ name: 'health_steal', value: true }] },
    { id: 2, nombre: 'Vida extra', efectos: JSON.stringify([{ name: 'max_hp', value: 5 }]) },
    { id: 3, nombre: 'Cofre', efectos: [{ name: 'chest_rewards', value: [2, 3, 4] }] },
    { id: 90, nombre: 'Roto', efectos: [] },
    { id: 91, nombre: 'Sin efectos' },
];

const characterCatalog = [
    {
        id: 1,
        nombre: 'Guerrero',
        habilidad_id: 1,
        habilidad_personaje: { id: 1, codigo: 'guerrero', coste_oro: null, usos_por_ronda: 1 },
    },
    {
        id: 5,
        nombre: 'Apostador',
        habilidad_id: 5,
        habilidad_personaje: { id: 5, codigo: 'apostador', coste_oro: 25, usos_por_ronda: null },
    },
    {
        id: 7,
        nombre: 'Vampiro',
        habilidad_id: 7,
        habilidad_personaje: { id: 7, codigo: 'vampiro', coste_oro: null, usos_por_ronda: 1 },
    },
    {
        id: 2,
        nombre: 'Paladín',
        habilidad_id: 2,
        habilidad_personaje: { id: 2, codigo: 'paladin', coste_oro: null, usos_por_ronda: 1 },
    },
    {
        id: 3,
        nombre: 'Elfo',
        habilidad_id: 3,
        habilidad_personaje: { id: 3, codigo: 'elfo', coste_oro: null, usos_por_ronda: 1 },
    },
    { id: 99, nombre: 'Roto', habilidad_id: 99 },
];

describe('normalizeAdminEffects', () => {
    it('acepta array, objeto suelto y JSON del back', () => {
        expect(normalizeAdminEffects([{ name: 'a' }])).toEqual([{ name: 'a' }]);
        expect(normalizeAdminEffects({ name: 'a' })).toEqual([{ name: 'a' }]);
        expect(normalizeAdminEffects(JSON.stringify([{ name: 'a' }]))).toEqual([{ name: 'a' }]);
        expect(normalizeAdminEffects(null)).toEqual([]);
        expect(normalizeAdminEffects('no-json')).toEqual([]);
    });
});

describe('isAdminModifier / isAdminCharacter', () => {
    it('acepta modificador vigente y personaje con habilidad (RF-3/RF-7)', () => {
        expect(isAdminModifier(modifierCatalog[0])).toBe(true);
        expect(isAdminModifier(modifierCatalog[1])).toBe(true);
        expect(isAdminCharacter(characterCatalog[0])).toBe(true);
    });

    it('rechaza fuera de spec: sin efectos, sin habilidad o sin id (CL-2)', () => {
        expect(isAdminModifier(modifierCatalog[3])).toBe(false);
        expect(isAdminModifier(modifierCatalog[4])).toBe(false);
        expect(isAdminModifier(null)).toBe(false);
        const broken = characterCatalog.find((entry) => entry.id === 99);
        expect(isAdminCharacter(broken)).toBe(false);
        expect(isAdminCharacter(null)).toBe(false);
    });
});

describe('applyAdminModifier', () => {
    it('el modificador queda activo con sus efectos sin azar (RF-3)', () => {
        const state = { activeModifiers: [], gold: 10 };
        const { state: next, handled, events } = applyAdminModifier(
            state,
            { modifierId: 1 },
            { modifierCatalog },
        );
        expect(handled).toBe(true);
        expect(next.activeModifiers).toHaveLength(1);
        expect(next.activeModifiers[0]).toMatchObject({
            id: 1,
            efectos: [{ name: 'health_steal', value: true }],
        });
        expect(next.gold).toBe(10);
        expect(events).toEqual([
            {
                type: 'adminModifierApplied',
                modifier: next.activeModifiers[0],
                efectos: [{ name: 'health_steal', value: true }],
            },
        ]);
    });

    it('parsea los efectos en JSON del back tal cual (RNF-2)', () => {
        const state = { activeModifiers: [] };
        const { state: next, handled } = applyAdminModifier(
            state,
            { modifier: { id: 2 } },
            { modifierCatalog },
        );
        expect(handled).toBe(true);
        expect(next.activeModifiers[0].efectos).toEqual([{ name: 'max_hp', value: 5 }]);
    });

    it('no duplica un modificador ya activo', () => {
        const state = { activeModifiers: [{ ...modifierCatalog[0] }] };
        const { state: next, handled, events } = applyAdminModifier(
            state,
            1,
            { modifierCatalog },
        );
        expect(handled).toBe(true);
        expect(next.activeModifiers).toHaveLength(1);
        expect(events).toEqual([]);
    });

    it('id inexistente o fuera de spec: rechazo sin mutar (CL-2)', () => {
        for (const effect of [{ modifierId: 999 }, { modifierId: 90 }, { modifierId: 91 }, {}, 999]) {
            const state = { activeModifiers: [] };
            const before = structuredClone(state);
            const result = applyAdminModifier(state, effect, { modifierCatalog });
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
            expect(result.state).toEqual(before);
            expect(result.events).toEqual([]);
        }
        const state = { activeModifiers: [] };
        const result = applyAdminModifier(state, { modifierId: 1 }, { modifierCatalog: [] });
        expect(result.handled).toBe(false);
        expect(result.state).toBe(state);
    });

    it('no muta la entrada', () => {
        const state = { activeModifiers: [] };
        const before = structuredClone(state);
        applyAdminModifier(state, { modifierId: 1 }, { modifierCatalog });
        expect(state).toEqual(before);
    });
});

describe('setAdminCharacter', () => {
    const baseState = () => ({
        character: { ...characterCatalog[0], habilidad_personaje: { ...characterCatalog[0].habilidad_personaje } },
        health: 12,
        gold: 40,
        activeModifiers: [{ id: 1 }],
        weaponDmg: 7,
        abilityUsesLeft: 0,
        availableAbility: false,
    });

    it('cambia personaje y habilidad con usos a tope conservando el resto (RF-7)', () => {
        const before = baseState();
        const { state: next, handled, events } = setAdminCharacter(
            before,
            { characterId: 5 },
            { characterCatalog },
        );
        expect(handled).toBe(true);
        expect(next.character.habilidad_id).toBe(5);
        expect(next.character.habilidad_personaje).toMatchObject({
            codigo: 'apostador',
            coste_oro: 25,
            usos_por_ronda: null,
        });
        expect(next.abilityUsesLeft).toBeNull();
        expect(next.availableAbility).toBe(true);
        expect(next.health).toBe(12);
        expect(next.gold).toBe(40);
        expect(next.activeModifiers).toEqual([{ id: 1 }]);
        expect(next.weaponDmg).toBe(7);
        expect(events).toHaveLength(1);
        expect(events[0].type).toBe('adminCharacterChanged');
        expect(events[0].character).toEqual(next.character);
    });

    it('usos limitados quedan a tope con el nuevo usos_por_ronda', () => {
        const state = { ...baseState(), character: { ...characterCatalog[1] } };
        const { state: next, handled } = setAdminCharacter(
            state,
            1,
            { characterCatalog },
        );
        expect(handled).toBe(true);
        expect(next.character.habilidad_personaje.codigo).toBe('guerrero');
        expect(next.abilityUsesLeft).toBe(1);
        expect(next.availableAbility).toBe(true);
    });

    it('aplica la pasiva del entrante igual que al inicio y limpia la del saliente (RF-7)', () => {
        const state = {
            ...baseState(),
            isWarrior: true,
            isVampire: false,
            maxHealthSteal: 3,
        };
        const { state: next, handled, events } = setAdminCharacter(
            state,
            { characterId: 7 },
            { characterCatalog },
        );
        expect(handled).toBe(true);
        expect(next.character.habilidad_personaje.codigo).toBe('vampiro');
        expect(next.isVampire).toBe(true);
        expect(next.maxHealthSteal).toBe(10);
        expect(next.isWarrior).toBe(false);
        expect(next.abilityUsesLeft).toBe(1);
        expect(next.availableAbility).toBe(true);
        expect(next.health).toBe(12);
        expect(next.gold).toBe(40);
        expect(next.activeModifiers).toEqual([{ id: 1 }]);
        expect(next.weaponDmg).toBe(7);
        expect(events[0].passive).toMatchObject({ isVampire: true, maxHealthSteal: 10 });
    });

    it('el apostador activa su bandera conservando el oro (RF-7)', () => {
        const { state: next } = setAdminCharacter(
            baseState(),
            { characterId: 5 },
            { characterCatalog },
        );
        expect(next.isGambler).toBe(true);
        expect(next.gold).toBe(40);
    });

    it('el paladín sube la vida máxima conservando la vida (RF-7)', () => {
        const { state: next } = setAdminCharacter(
            { ...baseState(), maxHealth: 20 },
            { characterId: 2 },
            { characterCatalog },
        );
        expect(next.maxHealth).toBe(25);
        expect(next.health).toBe(12);
    });

    it('al salir del paladín intacto la vida máxima vuelve a 20; si la tocó otro efecto se respeta', () => {
        const paladin = characterCatalog.find((entry) => entry.id === 2);
        const guerrero = { ...characterCatalog[0] };
        const fromIntact = {
            ...baseState(),
            character: { ...paladin, habilidad_personaje: { ...paladin.habilidad_personaje } },
            maxHealth: 25,
            health: 25,
        };
        const intact = setAdminCharacter(fromIntact, 1, { characterCatalog });
        expect(intact.state.maxHealth).toBe(20);
        expect(intact.state.health).toBe(25);
        const touched = setAdminCharacter(
            { ...fromIntact, maxHealth: 22 },
            { ...guerrero },
            { characterCatalog },
        );
        expect(touched.state.maxHealth).toBe(22);
    });

    it('el elfo deja las huidas a 2 y al salir vuelven a 1', () => {
        const entering = setAdminCharacter(
            { ...baseState(), maxScapes: 1, actualScapes: 1 },
            { characterId: 3 },
            { characterCatalog },
        );
        expect(entering.state.maxScapes).toBe(2);
        expect(entering.state.actualScapes).toBe(2);
        const elfo = characterCatalog.find((entry) => entry.id === 3);
        const leaving = setAdminCharacter(
            {
                ...baseState(),
                character: { ...elfo, habilidad_personaje: { ...elfo.habilidad_personaje } },
                maxScapes: 2,
                actualScapes: 2,
            },
            1,
            { characterCatalog },
        );
        expect(leaving.state.maxScapes).toBe(1);
        expect(leaving.state.actualScapes).toBe(1);
    });

    it('id inexistente o fuera de spec: rechazo sin mutar (CL-2)', () => {
        for (const effect of [{ characterId: 999 }, { characterId: 99 }, {}, 999]) {
            const state = baseState();
            const before = structuredClone(state);
            const result = setAdminCharacter(state, effect, { characterCatalog });
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
            expect(result.state).toEqual(before);
            expect(result.events).toEqual([]);
        }
    });

    it('no muta la entrada', () => {
        const state = baseState();
        const before = structuredClone(state);
        setAdminCharacter(state, { characterId: 5 }, { characterCatalog });
        expect(state).toEqual(before);
    });
});
