import './GuidedSpotlight.css';

/**
 * Foco visual de la apertura guiada (spec 007): oscurece el resto de la
 * pantalla y deja un hueco iluminado sobre la carta que toca jugar.
 * No intercepta clics: el bloqueo real lo hace GamePage.
 *
 * @param {{rect: {x:number, y:number, width:number, height:number}|null}} props
 */
const GuidedSpotlight = ({ rect }) => {
    if (!rect) return null;

    return (
        <div className="guided-spotlight" aria-hidden="true">
            <div
                className="guided-spotlight-target"
                style={{
                    left: rect.x,
                    top: rect.y,
                    width: rect.width,
                    height: rect.height,
                }}
            />
        </div>
    );
};

export default GuidedSpotlight;
