import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import SettingsPanel from './SettingsPanel.jsx';
import './GameSettingsModal.css';

/**
 * Modal de ajustes superpuesto a la partida (spec 006, RF09). Usa el
 * `<dialog>` nativo: foco contenido, capa superior, Esc/back y devolución
 * del foco al abridor. No navega ni desmonta `GamePage`.
 *
 * @param {{open: boolean, onClose: () => void}} props
 */
const GameSettingsModal = ({ open, onClose }) => {
    const { t } = useTranslation('settings');
    const dialogRef = useRef(null);

    // Abre/cierra el diálogo nativo según el estado de React.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    // El cierre nativo (Esc, back, backdrop) avisa al dueño del estado.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        const handleClose = () => onClose();
        dialog.addEventListener('close', handleClose);
        return () => dialog.removeEventListener('close', handleClose);
    }, [onClose]);

    // Fallback de light-dismiss para navegadores sin `closedby` (Safari).
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || typeof HTMLDialogElement === 'undefined') return undefined;
        if ('closedBy' in HTMLDialogElement.prototype) return undefined;

        const isOutside = (event) => {
            const rect = dialog.getBoundingClientRect();
            return event.clientX < rect.left
                || event.clientX > rect.right
                || event.clientY < rect.top
                || event.clientY > rect.bottom;
        };
        let pressedOutside = false;
        const handlePointerDown = (event) => {
            pressedOutside = isOutside(event);
        };
        const handlePointerUp = (event) => {
            // Exige pulsación y suelta fuera: un arrastre de selección que
            // termina en el backdrop no debe cerrar el diálogo.
            if (pressedOutside && isOutside(event)) dialog.close();
            pressedOutside = false;
        };

        dialog.addEventListener('pointerdown', handlePointerDown);
        dialog.addEventListener('pointerup', handlePointerUp);
        return () => {
            dialog.removeEventListener('pointerdown', handlePointerDown);
            dialog.removeEventListener('pointerup', handlePointerUp);
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="settings-modal"
            {...({ closedby: 'any' })}
            aria-labelledby="game-settings-title"
        >
            <div className="settings-modal-header">
                <h1 id="game-settings-title">{t('title')}</h1>
                <button
                    type="button"
                    className="settings-modal-close"
                    onClick={() => dialogRef.current?.close()}
                    aria-label={t('close')}
                >
                    ×
                </button>
            </div>
            <div className="settings-modal-body">
                <SettingsPanel />
            </div>
        </dialog>
    );
};

export default GameSettingsModal;
