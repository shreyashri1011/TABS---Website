import React, { useEffect, useRef, useState } from 'react';
import closedFolderRaw from '../assets/closed_folder.png';
import openFolderRaw from '../assets/open_folder.png';
import { stripWhiteBackground } from '../utils/imageUtils.js';

// The reverse of FolderOpenAnimation, on purpose reusing the same art and
// the same spring timing so leaving a book feels like the mirror image of
// opening one: closing (open art shrinks/fades, closed art settles in) ->
// fading (the overlay itself fades, revealing the library underneath,
// which is already rendered by the time this starts). ~480ms total.
// "closing" needs to comfortably contain the cover's 360ms hinge-rotation
// (see .folder-anim-closed--closing in App.css) before "fading" starts
// taking the whole overlay away.
const PHASE_DURATIONS = { closing: 400, fading: 160 };

export default function FolderCloseAnimation({ onComplete }) {
  const [phase, setPhase] = useState('closing');
  const [closedArt, setClosedArt] = useState(closedFolderRaw);
  const [openArt, setOpenArt] = useState(openFolderRaw);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    stripWhiteBackground(closedFolderRaw, { tolerance: 40, edgeTolerance: 56 }).then(setClosedArt);
    stripWhiteBackground(openFolderRaw, { tolerance: 40, edgeTolerance: 56 }).then(setOpenArt);
  }, []);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('fading'), PHASE_DURATIONS.closing);
    const t2 = setTimeout(() => {
      onCompleteRef.current?.();
    }, PHASE_DURATIONS.closing + PHASE_DURATIONS.fading);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className={`folder-animation-overlay folder-close-overlay phase-${phase}`} aria-hidden="true">
      <div className={`folder-animation-stage phase-${phase}`}>
        <div className="folder-anim-shadow folder-anim-shadow--close" />
        <img src={openArt} alt="" className="folder-anim-open folder-anim-open--closing" />
        <img src={closedArt} alt="" className="folder-anim-closed folder-anim-closed--closing" />
      </div>
    </div>
  );
}
