import { describe, it, expect } from 'vitest';
import { resolveAdminExitSave, resolveAdminUnloadSave } from '../adminSave.js';

describe('resolveAdminExitSave', () => {
    it('sin modo admin no maneja (flujo normal de derrota)', () => {
        const state = { adminManipulated: false };
        const { state: next, handled, events } = resolveAdminExitSave(state, { victory: true });
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(next).toBe(state);
    });

    it('con modo admin respeta la elección de victoria', () => {
        const { handled, events } = resolveAdminExitSave({ adminManipulated: true }, { victory: true });
        expect(handled).toBe(true);
        expect(events).toEqual([{ type: 'adminExitSaveChosen', victory: true }]);
    });

    it('con modo admin respeta la elección de derrota (y por defecto)', () => {
        expect(resolveAdminExitSave({ adminManipulated: true }, { victory: false }).events[0].victory).toBe(false);
        expect(resolveAdminExitSave({ adminManipulated: true }, {}).events[0].victory).toBe(false);
    });

    it('no muta el estado de entrada', () => {
        const state = { adminManipulated: true };
        const { state: next } = resolveAdminExitSave(state, { victory: true });
        expect(next).toBe(state);
    });
});

describe('resolveAdminUnloadSave', () => {
    it('siempre registra derrota, con o sin modo admin', () => {
        for (const state of [{}, { adminManipulated: false }, { adminManipulated: true }]) {
            const { handled, events } = resolveAdminUnloadSave(state);
            expect(handled).toBe(true);
            expect(events).toEqual([{ type: 'adminUnloadSave', victory: false }]);
        }
    });
});
