import { useTranslation } from "react-i18next";
import { fmtNum } from "../../i18n/format.js";
import "./BossZone.css";

/**
 * Columna del Boss sobre el tablero (§09-bosses: zona separada fuera del
 * tapete, barra propia bossHp/bossMaxHp + sprite). Vive fuera de
 * `.game-container`: el tamaño del tablero no se modifica.
 * Vista tonta: solo renderiza el snapshot, sin reglas ni efectos visibles
 * (el efecto se explica en el tutorial, fuera de alcance).
 *
 * El nombre visible se resuelve por `codigo` con claves estáticas
 * `boss.names.*` (detectables por `keys-used`), con fallback a `boss.title`.
 */
const BossZone = ({ bossActive, bossCodigo, bossHp, bossMaxHp, bossImage }) => {
    const { t, i18n } = useTranslation('game');
    if (!bossActive) {
        return null;
    }
    const locale = i18n?.language?.startsWith('en') ? 'en' : 'es';
    const max = bossMaxHp > 0 ? bossMaxHp : 1;
    const percent = Math.max(0, Math.min(100, (bossHp / max) * 100));
    const bossName =
        bossCodigo === 'rey_lich' ? t('boss.names.rey_lich')
        : bossCodigo === 'dracula' ? t('boss.names.dracula')
        : bossCodigo === 'zombie_putrefacto' ? t('boss.names.zombie_putrefacto')
        : bossCodigo === 'rey_conejo_asesino' ? t('boss.names.rey_conejo_asesino')
        : t('boss.title');
    return (
        <section className="boss-zone" data-testid="boss-zone" data-boss-codigo={bossCodigo ?? ''} aria-label={bossName}>
            <div className="boss-zone-body">
                <div className="boss-zone-head">
                    {bossImage ? (
                    <img className="boss-zone-sprite" src={bossImage} alt={t('boss.spriteAlt')} />
                ) : null}
                <h2 className="boss-zone-title">{bossName}</h2>
                </div>
                <div className="boss-zone-barwrap">
                    <div
                        className="boss-zone-bar"
                        role="progressbar"
                        aria-label={t('boss.hpLabel')}
                        aria-valuenow={bossHp}
                        aria-valuemin={0}
                        aria-valuemax={bossMaxHp}
                    >
                        <div className="boss-zone-fill" style={{ width: `${percent}%` }} />
                        <p className="boss-zone-hp">{t('boss.hp', { current: fmtNum(locale, Math.ceil(bossHp)), max: fmtNum(locale, bossMaxHp) })}</p>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default BossZone;
