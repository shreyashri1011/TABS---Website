import React, { useEffect, useRef, useState } from 'react';
import closedFolderRaw from '../assets/closed_folder.png';
import openFolderRaw from '../assets/open_folder.png';
import { stripWhiteBackground } from '../utils/imageUtils.js';

// Four phases, ~650ms total: lift (the cover lifts off the desk, shadow
// grows under it) -> opening (crossfades to the open folder art, with a
// slight spring so it doesn't just snap into place) -> revealing (the
// overlay fades out) while the real reader underneath is already fading in
// on its own (ReaderView's existing pageFadeIn), so the two cross-dissolve
// into one continuous "settle" instead of a hard cut -> done (unmount).
// Timed so the cover's hinge-rotation (360ms, starts at the top of
// "opening") and the open art's settle (360ms, starts 70ms in) both
// comfortably finish before "revealing" begins fading the whole overlay —
// otherwise the motion gets cut off mid-swing by the overlay disappearing.
const PHASE_DURATIONS = { lift: 180, opening: 420, revealing: 160 };

// Two separate callbacks on purpose:
//  - onRevealStart fires the moment the fade-out begins — this is when the
//    real reader underneath should start rendering/fading in, so the two
//    cross-dissolve into each other.
//  - onComplete fires only once the fade-out has actually finished — this
//    is when it's safe for the parent to unmount this component. If the
//    parent unmounted it as soon as onRevealStart fired (as a single
//    "onComplete" used to), the fade-out would be cut off before it ever
//    had a chance to play.
export default function FolderOpenAnimation({ title, onRevealStart, onComplete }) {
  const [phase, setPhase] = useState('lift');
  const [closedArt, setClosedArt] = useState(closedFolderRaw);
  const [openArt, setOpenArt] = useState(null);

  // onRevealStart/onComplete are plain functions from App.jsx, not wrapped
  // in useCallback, so they get a new identity on every single App.jsx
  // re-render. Depending on them directly in the timer effect below meant
  // the three timers got cleared and rescheduled from scratch on almost
  // every render during document-open — the phase would barely advance
  // before being reset, which looked like a "constant glitch" right as a
  // file opens. Refs here always point at the latest callback without the
  // effect needing to depend on them, so the timers are scheduled exactly
  // once and actually run to completion.
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onRevealStartRef.current = onRevealStart; }, [onRevealStart]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    stripWhiteBackground(closedFolderRaw, { tolerance: 40, edgeTolerance: 56 }).then(setClosedArt);
    stripWhiteBackground(openFolderRaw, { tolerance: 40, edgeTolerance: 56 }).then(setOpenArt);
  }, []);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('opening'), PHASE_DURATIONS.lift);
    const t2 = setTimeout(() => {
      setPhase('revealing');
      onRevealStartRef.current?.();
    }, PHASE_DURATIONS.lift + PHASE_DURATIONS.opening);
    const t3 = setTimeout(() => {
      setPhase('done');
      onCompleteRef.current?.();
    }, PHASE_DURATIONS.lift + PHASE_DURATIONS.opening + PHASE_DURATIONS.revealing);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []); // scheduled once, on mount — not re-armed by every parent re-render

  if (phase === 'done') return null;

  return (
    <div className={`folder-animation-overlay phase-${phase}`} aria-hidden="true">
      <div className={`folder-animation-stage phase-${phase}`}>
        <div className="folder-anim-shadow" />
        <img src={closedArt} alt="" className="folder-anim-closed" />
        {openArt && <img src={openArt} alt="" className="folder-anim-open" />}
        {title && <span className="folder-anim-title">{title}</span>}
      </div>
    </div>
  );
}
