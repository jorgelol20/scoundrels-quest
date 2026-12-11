// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import GameTips from '../GameTips.jsx';

afterEach(() => {
    cleanup();
});

describe('GameTips', () => {
    it('muestra el consejo traducido y avisa al cerrar', () => {
        const onDismiss = vi.fn();

        render(<GameTips tipId="hand" onDismiss={onDismiss} />);

        expect(screen.getByText(/Elige 3 de las 4 cartas/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('no pinta nada sin id', () => {
        const { container } = render(<GameTips tipId={null} onDismiss={() => {}} />);
        expect(container.textContent).toBe('');
    });
});
