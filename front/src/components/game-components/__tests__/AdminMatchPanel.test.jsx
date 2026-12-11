// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import AdminMatchPanel, { AdminMatchBadge } from '../AdminMatchPanel.jsx';

afterEach(() => {
    cleanup();
});

const baseProps = (overrides = {}) => ({
    open: true,
    enabled: true,
    manipulated: false,
    noDamage: false,
    cards: [{ value: 1, label: 'Carta 1' }],
    modifiers: [{ value: 3, label: 'Mod 1' }],
    characters: [{ value: 7, label: 'Pj 1' }],
    bosses: [{ value: 'rey_lich', label: 'Rey Lich' }],
    onSetRound: vi.fn(),
    onSpawnCard: vi.fn(),
    onApplyModifier: vi.fn(),
    onChangeCharacter: vi.fn(),
    onStartBoss: vi.fn(),
    onToggleNoDamage: vi.fn(),
    onOpenShop: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
});

describe('AdminMatchPanel (spec 003 T6, RF-9)', () => {
    it('fuera de dev o cerrado no se monta (CL-6)', () => {
        const { container, rerender } = render(<AdminMatchPanel {...baseProps({ enabled: false })} />);
        expect(container.innerHTML).toBe('');
        rerender(<AdminMatchPanel {...baseProps({ open: false })} />);
        expect(container.innerHTML).toBe('');
    });

    it('en dev abierto muestra la surface de RF-1–RF-7 sin badge previo', () => {
        const { container } = render(<AdminMatchPanel {...baseProps()} />);
        expect(screen.getByText('Modo admin (dev)')).toBeTruthy();
        expect(screen.getByText('Ronda')).toBeTruthy();
        expect(screen.getByText('Aparecer carta')).toBeTruthy();
        expect(screen.getByText('Modificador')).toBeTruthy();
        expect(screen.getByText('Personaje')).toBeTruthy();
        expect(screen.getByText('Boss')).toBeTruthy();
        expect(screen.getByText('Desactivar daño')).toBeTruthy();
        expect(screen.getByText('Tienda')).toBeTruthy();
        expect(screen.getByText('Abrir tienda')).toBeTruthy();
        expect(container.textContent).not.toContain('Partida manipulada');
    });

    it('el badge solo aparece tras la primera acción (manipulated)', () => {
        const { container, rerender } = render(<AdminMatchBadge manipulated={false} />);
        expect(container.innerHTML).toBe('');
        rerender(<AdminMatchBadge manipulated />);
        expect(screen.getByText('Partida manipulada (dev)')).toBeTruthy();
    });

    it('reenvía las acciones por callbacks sin decidir reglas', () => {
        const props = baseProps();
        render(<AdminMatchPanel {...props} />);
        fireEvent.change(screen.getByLabelText('Ronda:'), { target: { value: '9' } });
        fireEvent.click(screen.getByText('Fijar ronda'));
        expect(props.onSetRound).toHaveBeenCalledWith(9);

        fireEvent.change(screen.getByLabelText('Carta:'), { target: { value: '1' } });
        fireEvent.change(screen.getByLabelText('Destino:'), { target: { value: 'deck' } });
        fireEvent.click(screen.getByText('Hacer aparecer'));
        expect(props.onSpawnCard).toHaveBeenCalledWith({ cardId: '1', destination: 'deck' });

        fireEvent.change(screen.getByLabelText('Modificador:'), { target: { value: '3' } });
        fireEvent.click(screen.getByText('Aplicar'));
        expect(props.onApplyModifier).toHaveBeenCalledWith('3');

        fireEvent.change(screen.getByLabelText('Personaje:'), { target: { value: '7' } });
        fireEvent.click(screen.getByText('Cambiar'));
        expect(props.onChangeCharacter).toHaveBeenCalledWith('7');

        fireEvent.change(screen.getByLabelText('Boss:'), { target: { value: 'rey_lich' } });
        fireEvent.click(screen.getByText('Arrancar encuentro'));
        expect(props.onStartBoss).toHaveBeenCalledWith('rey_lich');

        fireEvent.click(screen.getByText('Desactivar daño'));
        expect(props.onToggleNoDamage).toHaveBeenCalledWith(true);

        fireEvent.click(screen.getByText('Abrir tienda'));
        expect(props.onOpenShop).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByText('Cerrar'));
        expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('expone los hooks CSS del panel legible (fondo opaco en index.css)', () => {
        const { container } = render(<AdminMatchPanel {...baseProps({ manipulated: true })} />);
        expect(container.querySelector('.admin-match-panel')).toBeTruthy();
        expect(container.querySelector('.admin-match-head')).toBeTruthy();
        expect(container.querySelector('.admin-match-badge')).toBeTruthy();
    });
});
