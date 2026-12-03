import React, { useRef, useState } from 'react';

// A lined-paper notepad for the document that's open. Drag it by its header
// so it never has to sit on top of the bit you're reading; resize it from the
// bottom-right corner. Everything typed is saved automatically (see
// handleNotesChange in App.jsx) and comes back the next time the file opens.
export default function NotesPanel({ value, status, onChange, onClose }) {
  const panelRef = useRef(null);
  const dragRef = useRef(null);
  const [pos, setPos] = useState(null); // null = use the default CSS position

  function handleDragStart(e) {
    if (e.target.closest('button')) return; // let the close button be a button
    const rect = panelRef.current.getBoundingClientRect();
    dragRef.current = { startX: e.clientX, startY: e.clientY, left: rect.left, top: rect.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleDragMove(e) {
    const d = dragRef.current;
    if (!d) return;
    // keep at least the header on screen so it can always be grabbed again
    const left = Math.min(Math.max(d.left + (e.clientX - d.startX), 0), window.innerWidth - 90);
    const top = Math.min(Math.max(d.top + (e.clientY - d.startY), 0), window.innerHeight - 50);
    setPos({ left, top });
  }

  function handleDragEnd(e) {
    dragRef.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already released */ }
  }

  return (
    <div
      className="notes-panel"
      ref={panelRef}
      style={pos ? { left: pos.left, top: pos.top } : undefined}
    >
      <div
        className="notes-panel-header"
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
      >
        <span className="notes-panel-title">Notes</span>
        <span className={`notes-panel-status ${status === 'saving' ? 'notes-panel-status--saving' : ''}`}>
          {status === 'saving' ? 'Saving…' : 'Saved ✓'}
        </span>
        <button className="notes-panel-close" onClick={onClose} title="Close notes">×</button>
      </div>
      <textarea
        className="notes-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write anything about this document here — it's saved automatically and will be here next time you open it."
        autoFocus
      />
    </div>
  );
}
