import React, { useEffect, useState } from 'react';
import openFolderRaw from '../assets/open_folder_trimmed.png';
import bookClosedRaw from '../assets/icons/book-closed.png';
import bookOpenRaw from '../assets/icons/book-open.png';
import PageCounter from './PageCounter.jsx';
import { stripWhiteBackground } from '../utils/imageUtils.js';
import { PAPERCLIP_MAP } from '../assets/paperclipPalette.js';
import { STICKER_PACK_MAP } from '../assets/stickerPalette.js';

const WARM_OVERLAY = 'rgba(244, 208, 138, 0.22)';

function ImageOrEmoji({ reference, size = 20 }) {
  if (reference?.startsWith('builtin-sticker:')) {
    return <span className={`sticker-sprite sticker-${reference.split(':')[1]}`} style={{ '--sticker-size': `${size}px`, width: size, height: size }} />;
  }
  if (reference?.startsWith('pack:')) {
    const src = STICKER_PACK_MAP[reference.slice(5)];
    if (!src) return null;
    return <img src={src} alt="" style={{ height: size, width: 'auto', objectFit: 'contain' }} />;
  }
  if (reference && reference.startsWith('emoji:')) {
    return <span style={{ fontSize: size }}>{reference.replace('emoji:', '')}</span>;
  }
  if (reference) {
    return (
      <img
        src={reference}
        alt=""
        style={{ height: size, width: 'auto', objectFit: 'contain' }}
      />
    );
  }
  return null;
}

function EditableTabLabel({ tab, isActive, onUpdateLabel, onJump, onRemove }) {
  const [editing, setEditing] = useState(!isActive ? false : (!tab.label || tab.label.trim() === ''));
  const [draft, setDraft] = useState(tab.label || '');

  function commit() {
    setEditing(false);
    onUpdateLabel(tab.id, draft.trim() || 'Important');
  }

  // Tabs for the page you're currently on sit fully out, editable, with a
  // delete button — like the tab you're on in a physical binder. Tabs for
  // every other page still show, but tucked in closer to the page edge, the
  // way the other tabs in a tabbed book peek out from behind the open page.
  // Click one to jump straight to its page.
  return (
    <div
      className={`pdf-placed-tab ${isActive ? 'pdf-placed-tab--active' : 'pdf-placed-tab--peek'}`}
      style={{ backgroundColor: tab.color || '#F4C2C2', top: `${(tab.position ?? 0.2) * 100}%` }}
      onClick={() => !editing && onJump(tab)}
      title={isActive ? undefined : `Go to page ${tab.page}: ${tab.label || 'Important'}`}
    >
      {editing ? (
        <input
          className="pdf-placed-tab-input"
          value={draft}
          maxLength={24}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span
          className="pdf-placed-tab-text"
          onDoubleClick={(e) => { if (!isActive) return; e.stopPropagation(); setDraft(tab.label || 'Important'); setEditing(true); }}
        >
          {tab.label || 'Important'}
        </span>
      )}
      {isActive && (
        <button
          className="pdf-side-tab-del"
          onClick={(e) => { e.stopPropagation(); onRemove(tab.id); }}
          title="Delete tab"
        >
          ×
        </button>
      )}
    </div>
  );
}

export default function ReaderView({
  folderFrameRef,
  paperStackRef,
  canvasRef,
  canvasRef2,
  textLayerRef,
  pageNum,
  numPages,
  tabs,
  onJumpToTab,
  onRemoveTab,
  onUpdateTabLabel,
  paperclip,
  bookmark,
  onJumpToBookmark,
  highlights,
  onRemoveHighlight,
  stickers,
  onRemoveSticker,
  pendingSticker,
  pendingTabColor,
  onPlaceTab,
  onPageClick,
  highlightMode,
  onApplyHighlight,
  spreadMode,
  readingMode,
  onToggleReadingMode,
  onWheel,
  contentVisible,
  folderSetting,
  zoomLevel,
  selectedHighlightColor,
}) {
  const [folderArtwork, setFolderArtwork] = useState(null);
  const [bookClosed, setBookClosed] = useState(bookClosedRaw);
  const [bookOpen, setBookOpen] = useState(bookOpenRaw);
  const folderVisible = folderSetting ? folderSetting.enabled : true;
  const folderColor = folderSetting?.color || 'blue';

  // Small per-tool cursors — a filled dot in the armed color while placing a
  // tab, a little highlighter-nib shape in the current highlight color while
  // highlighting, a "+" while placing a sticker — so the pointer itself
  // hints at what you're holding, not just a generic crosshair for everything.
  function toolCursor() {
    if (pendingTabColor) {
      const c = encodeURIComponent(pendingTabColor);
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Ccircle cx='11' cy='11' r='7' fill='${c}' stroke='%231A1524' stroke-width='2'/%3E%3C/svg%3E") 11 11, crosshair`;
    }
    if (highlightMode) {
      const c = encodeURIComponent(selectedHighlightColor || '#FFEE58');
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect x='3' y='9' width='18' height='9' rx='2' fill='${c}' stroke='%231A1524' stroke-width='1.5' transform='rotate(-18 12 12)'/%3E%3C/svg%3E") 4 20, text`;
    }
    if (pendingSticker) {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Ccircle cx='11' cy='11' r='9' fill='none' stroke='%231A1524' stroke-width='2'/%3E%3Cpath d='M11 6v10M6 11h10' stroke='%231A1524' stroke-width='2'/%3E%3C/svg%3E") 11 11, crosshair`;
    }
    return 'default';
  }

  useEffect(() => {
    stripWhiteBackground(openFolderRaw, { tolerance: 40, edgeTolerance: 56 }).then(setFolderArtwork);
    stripWhiteBackground(bookClosedRaw).then(setBookClosed);
    stripWhiteBackground(bookOpenRaw).then(setBookOpen);
  }, []);

  function handlePaperStackPointerDown(e) {
    // Tabs live on the right edge of the page, like a real document tab —
    // pick a color, then click anywhere along the right edge to drop it there.
    if (pendingTabColor && paperStackRef.current) {
      const stackRect = paperStackRef.current.getBoundingClientRect();
      const relY = (e.clientY - stackRect.top) / stackRect.height;
      const relX = (e.clientX - stackRect.left) / stackRect.width;
      const nearRightEdge = relX > 0.82;

      if (nearRightEdge && relY > 0.02 && relY < 0.98) {
        e.stopPropagation();
        onPlaceTab(pendingTabColor, relY);
        return;
      }
    }
    onPageClick?.(e);
  }

  return (
    <div
      className="reader-container"
      style={{ backgroundColor: readingMode ? '#F4ECD8' : undefined }}
      onWheel={onWheel}
    >
      <button
        className="reading-mode-toggle-btn"
        onClick={onToggleReadingMode}
        title={readingMode ? 'Exit Reading Mode' : 'Enter Reading Mode'}
      >
        <img
          src={readingMode ? bookOpen : bookClosed}
          alt="Reading Mode"
          className="reading-mode-icon"
        />
      </button>

      {pendingSticker && (
        <div className="reader-tool-hint">Click anywhere on the page to place your sticker. Press Esc to cancel.</div>
      )}

      {pendingTabColor && (
        <div className="reader-tool-hint">Click near the right edge of the page to place your tab. Press Esc to cancel.</div>
      )}

      {highlightMode && (
        <div className="reader-tool-hint">Select text on the page, then release to apply the highlighter. Press Esc to cancel.</div>
      )}

      <div className="reader-layout-row">
        <div
          ref={folderFrameRef}
          className={`reader-folder-frame ${readingMode ? 'reader-folder-frame--reading' : ''} ${!folderVisible && !readingMode ? 'reader-folder-frame--no-folder' : ''} folder-color-${folderColor}`}
          style={folderArtwork ? { '--folder-artwork': `url(${folderArtwork})` } : undefined}
        >
          {numPages > 0 && (
            <div className="reading-progress-track" title={`Page ${pageNum} of ${numPages}`}>
              <div
                className="reading-progress-fill"
                style={{ width: `${Math.min(100, (pageNum / numPages) * 100)}%` }}
              />
            </div>
          )}
          <div className="folder-inner-content">
            <div
              ref={paperStackRef}
              key={pageNum}
              className={`page-turn pdf-paper-stack ${contentVisible ? 'pdf-content-visible' : 'pdf-content-hidden'}`}
            >
              <div
                className="pdf-page-surface"
                style={{ cursor: toolCursor() }}
                onPointerDown={handlePaperStackPointerDown}
                onPointerUp={() => { if (highlightMode) onApplyHighlight(); }}
              >
                {paperclip && !readingMode && (
                  <img
                    src={PAPERCLIP_MAP[paperclip.color] || PAPERCLIP_MAP.red}
                    alt="Paperclip"
                    className="pdf-paperclip"
                  />
                )}

                {bookmark && bookmark.page === pageNum && !readingMode && (
                  <div
                    className="pdf-bookmark-tag"
                    onClick={(e) => { e.stopPropagation(); onJumpToBookmark(); }}
                    title="Bookmarked page"
                  >
                    <ImageOrEmoji reference={bookmark.image_path} size={120} />
                  </div>
                )}

                <canvas ref={canvasRef} />
                <div ref={textLayerRef} className="textLayer" />

                {readingMode && <div className="reading-warm-overlay" style={{ backgroundColor: WARM_OVERLAY }} />}

                {highlights.map((h) => {
                  const rects = JSON.parse(h.coordinates);
                  // Highlights are stored as fractions of the page (see
                  // saveHighlight in App.jsx) specifically so this still
                  // lines up correctly no matter what zoom level the page
                  // is being viewed at right now (zoomLevel prop just
                  // ensures this recomputes when that changes). Highlights
                  // saved before this fix are still in raw old-zoom pixels
                  // (always > 2 for a real rect, where a fraction never is)
                  // — used as-is so they don't jump to a wrong spot, though
                  // they'll only line up correctly at the zoom they were
                  // made at until re-created.
                  const cw = canvasRef.current?.getBoundingClientRect().width || 0;
                  const ch = canvasRef.current?.getBoundingClientRect().height || 0;
                  return rects.map((r, i) => {
                    const legacy = r.x > 2 || r.y > 2 || r.width > 2 || r.height > 2;
                    return (
                      <div
                        key={`${h.id}-${i}`}
                        className="pdf-highlight-rect"
                        onClick={(e) => { e.stopPropagation(); onRemoveHighlight(h.id); }}
                        title="Click to remove highlight"
                        style={{
                          left: legacy ? r.x : r.x * cw,
                          top: legacy ? r.y : r.y * ch,
                          width: legacy ? r.width : r.width * cw,
                          height: legacy ? r.height : r.height * ch,
                          backgroundColor: h.color || '#FFEE58',
                        }}
                      />
                    );
                  });
                })}

                {!readingMode && stickers.filter((s) => s.page === pageNum).map((s) => {
                  const cw = canvasRef.current?.getBoundingClientRect().width || 0;
                  const ch = canvasRef.current?.getBoundingClientRect().height || 0;
                  const legacy = s.x > 2 || s.y > 2;
                  return (
                    <div
                      key={s.id}
                      className="pdf-sticker"
                      onClick={(e) => { e.stopPropagation(); onRemoveSticker(s.id); }}
                      title="Click to remove sticker"
                      style={{ left: legacy ? s.x : s.x * cw, top: legacy ? s.y : s.y * ch }}
                    >
                      <ImageOrEmoji reference={s.image_reference} size={56} />
                    </div>
                  );
                })}
              </div>

              {spreadMode && (
                <div className="pdf-page-surface pdf-page-surface--spread">
                  <canvas ref={canvasRef2} />
                  {readingMode && <div className="reading-warm-overlay" style={{ backgroundColor: WARM_OVERLAY }} />}
                </div>
              )}
            </div>

            {!readingMode && tabs.map((tab) => (
              <EditableTabLabel
                key={tab.id}
                tab={tab}
                isActive={tab.page === pageNum}
                onUpdateLabel={onUpdateTabLabel}
                onJump={onJumpToTab}
                onRemove={onRemoveTab}
              />
            ))}
          </div>
        </div>

        {!readingMode && <PageCounter pageNum={pageNum} numPages={numPages} />}
      </div>
    </div>
  );
}
