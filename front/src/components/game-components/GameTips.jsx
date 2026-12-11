import { useTranslation } from 'react-i18next';
import './GameTips.css';

/**
 * Aviso contextual no bloqueante de partida (spec 006, RF06/RF07).
 * El id lo elige `game/tips.js`; aquí solo se traduce y se pinta.
 *
 * @param {{tipId: string|null, onDismiss: () => void}} props
 */
const GameTips = ({ tipId, onDismiss }) => {
    const { t } = useTranslation('game');

    if (!tipId) return null;

    return (
        <aside className="game-tip" role="status" aria-live="polite">
            <div className="game-tip-body">
                <span className="game-tip-label">{t('tips.label')}</span>
                <p>{t(`tips.${tipId}`)}</p>
            </div>
            <button type="button" className="game-tip-dismiss" onClick={onDismiss}>
                {t('tips.dismiss')}
            </button>
        </aside>
    );
};

export default GameTips;
