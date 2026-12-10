import "./p3r-touches.css";

/**
 * A few quiet P3R marks over the Classic Theme: a thin scanline veil, a
 * waterline at the foot of the window and a small card-edge accent. The
 * Theme's colours and layout stay Classic; these are accents, not a re-skin.
 */
export function P3RTouches() {
  return (
    <div className="p3r-touches" aria-hidden="true">
      <div className="p3r-touch-scan" />
      <div className="p3r-touch-waterline" />
    </div>
  );
}
