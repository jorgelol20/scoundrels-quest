// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import BossZone from '../BossZone.jsx';

afterEach(() => {
    cleanup();
});

const baseProps = (overrides = {}) => ({
    bossActive: true,
    bossCodigo: 'rey_lich',
    bossHp: 45,
    bossMaxHp: 60,
    bossImage: null,
    ...overrides,
});

describe('BossZone columna sobre el tablero', () => {
    it('oculta la columna si el encuentro no está activo', () => {
        const { container } = render(<BossZone {...baseProps({ bossActive: false })} />);
        expect(container.querySelector('[data-testid="boss-zone"]')).toBeNull();
    });

    it('imagen arriba, nombre debajo y sin parrafo de efecto', () => {
        const { container, rerender } = render(<BossZone {...baseProps({ bossImage: 'boss.png' })} />);
        const body = container.querySelector('.boss-zone-body');
        const first = body.children[0];
        expect(first.querySelector('.boss-zone-sprite')).toBeTruthy();
        expect(first.children[0].className).toContain('boss-zone-sprite');
        expect(screen.getByText('Rey Lich')).toBeTruthy();
        expect(container.querySelector('.boss-zone-effect')).toBeNull();
        rerender(<BossZone {...baseProps({ bossCodigo: 'dracula' })} />);
        expect(screen.getByText('Drácula')).toBeTruthy();
        rerender(<BossZone {...baseProps({ bossCodigo: 'zombie_putrefacto' })} />);
        expect(screen.getByText('Zombie putrefacto')).toBeTruthy();
        rerender(<BossZone {...baseProps({ bossCodigo: 'rey_conejo_asesino' })} />);
        expect(screen.getByText('Rey conejo asesino')).toBeTruthy();
    });

    it('valor dentro de la barra con progressbar y sprite null sin hueco', () => {
        const { container } = render(<BossZone {...baseProps()} />);
        const bar = screen.getByRole('progressbar');
        expect(bar.getAttribute('aria-valuemax')).toBe('60');
        expect(bar.querySelector('.boss-zone-hp').textContent).toContain('45 / 60');
        expect(container.querySelector('.boss-zone-sprite')).toBeNull();
    });
});
