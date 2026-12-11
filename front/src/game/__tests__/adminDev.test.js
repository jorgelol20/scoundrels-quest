import { describe, it, expect } from 'vitest';
import { isAdminMatchEnabled, isAdminMatchShortcut } from '../adminDev.js';

describe('isAdminMatchEnabled', () => {
    it('solo es true con DEV === true (CL-6)', () => {
        expect(isAdminMatchEnabled({ DEV: true })).toBe(true);
        expect(isAdminMatchEnabled({ DEV: false })).toBe(false);
        expect(isAdminMatchEnabled({})).toBe(false);
        expect(isAdminMatchEnabled(null)).toBe(false);
        expect(isAdminMatchEnabled(undefined)).toBe(false);
    });
});

describe('isAdminMatchShortcut', () => {
    it('acepta F2 y Ctrl+Shift+D (RF-9)', () => {
        expect(isAdminMatchShortcut({ key: 'F2' })).toBe(true);
        expect(isAdminMatchShortcut({ key: 'D', ctrlKey: true, shiftKey: true })).toBe(true);
        expect(isAdminMatchShortcut({ key: 'd', ctrlKey: true, shiftKey: true })).toBe(true);
    });

    it('rechaza otras teclas y eventos vacíos', () => {
        expect(isAdminMatchShortcut({ key: 'F3' })).toBe(false);
        expect(isAdminMatchShortcut({ key: 'D', ctrlKey: true })).toBe(false);
        expect(isAdminMatchShortcut({ key: 'd' })).toBe(false);
        expect(isAdminMatchShortcut(null)).toBe(false);
        expect(isAdminMatchShortcut(undefined)).toBe(false);
    });
});
