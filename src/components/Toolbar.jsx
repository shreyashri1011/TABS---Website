import React, { useState, useEffect } from 'react';
import folderIconRaw from '../assets/homepage/element_11.png';
import tabTagIconRaw from '../assets/homepage/element_7_clean.png';
import bookmarkIconRaw from '../assets/homepage/element_10.png';
import stickerIconRaw from '../assets/sticker_icon.png';
import highlightersSheet from '../assets/highlighters.png';
import toggleSingleRaw from '../assets/toggle.png';
import toggleSpreadRaw from '../assets/double_toggle.png';
import tabShapesRaw from '../assets/different_tabs.png';
import closedFolderRaw from '../assets/closed_folder.png';
import notesIconRaw from '../assets/homepage/element_9_clean.png';
import { stripWhiteBackground, trySplitConfigs } from '../utils/imageUtils.js';
import { PAPERCLIP_COLORS } from '../assets/paperclipPalette.js';
import { FOLDER_COLORS } from '../assets/folderPalette.js';
import { FLORK_STICKERS, STICKER_PACK_MAP } from '../assets/stickerPalette.js';
import ColorCarousel from './ColorCarousel.jsx';

const BUILTIN_STICKERS = ['builtin-sticker:0', 'builtin-sticker:1', 'builtin-sticker:2', 'builtin-sticker:3', 'builtin-sticker:4', 'builtin-sticker:5'];

const HIGHLIGHT_COLORS = [
  { name: 'Blue', color: '#9BD0F1', spriteIdx: 0 },
  { name: 'Sage Green', color: '#BDD0A4', spriteIdx: 1 },
  { name: 'Lavender', color: '#CDB6E0', spriteIdx: 2 },
  { name: 'Pink', color: '#F5B3C2', spriteIdx: 3 },
  { name: 'Peach', color: '#FEBFA8', spriteIdx: 4 },
  { name: 'Yellow', color: '#F9E698', spriteIdx: 5 },
  { name: 'Mint', color: '#ABDBDA', spriteIdx: 6 },
  { name: 'Lilac', color: '#E4C8F5', spriteIdx: 7 },
  { name: 'Sky Blue', color: '#CBE1F0', spriteIdx: 8 },
  { name: 'Blush', color: '#ECCACE', spriteIdx: 9 },
  { name: 'Olive', color: '#C8CFAD', spriteIdx: 10 },
  { name: 'Periwinkle', color: '#C1C8F4', spriteIdx: 11 },
];

const TOOLBAR_HIGHLIGHT_IDX = 5;

function ImageOrEmoji({ reference, size = 22 }) {
  if (reference?.startsWith('builtin-sticker:')) {
    return <span className={`sticker-sprite sticker-${reference.split(':')[1]}`} style={{ '--sticker-size': `${size}px`, width: size, height: size }} />;
  }
  // A sticker from a bundled pack (see stickerPalette.js) — a real image
  // shipped with the app, not something on the user's filesystem.
  if (reference?.startsWith('pack:')) {
    const src = STICKER_PACK_MAP[reference.slice(5)];
    if (!src) return null;
    return <img src={src} alt="" style={{ height: size, width: 'auto', objectFit: 'contain', display: 'block' }} />;
  }
  if (reference && reference.startsWith('emoji:')) {
    return <span style={{ fontSize: size }}>{reference.replace('emoji:', '')}</span>;
  }
  if (reference) {
    return (
      <img
        src={reference}
        alt=""
        style={{ height: size, width: 'auto', objectFit: 'contain', display: 'block' }}
      />
    );
  }
  return null;
}

export default function Toolbar({
  visible,
  onBackToLibrary,
  onPickTabColor,
  paperclip,
  onTogglePaperclip,
  bookmark,
  bookmarkImages,
  onSelectBookmark,
  onUploadBookmarkImage,
  onJumpToBookmark,
  onRemoveBookmark,
  onChooseSticker,
  onUploadStickerImage,
  onActivateHighlight,
  spreadMode,
  onToggleSpreadMode,
  selectedHighlightColor,
  onSelectHighlightColor,
  folderSetting,
  onChangeFolderColor,
  onToggleFolderEnabled,
  inLibrary,
  onToggleLibrary,
  notesOpen,
  hasNotes,
  onToggleNotes,
  pendingTabColor,
  highlightArmed,
  stickerArmed,
}) {
  const [activePopover, setActivePopover] = useState(null);
  const [folderIcon, setFolderIcon] = useState(closedFolderRaw);
  const [folderSettingsIcon, setFolderSettingsIcon] = useState(folderIconRaw);
  const [tabTagIcon, setTabTagIcon] = useState(tabTagIconRaw);
  const [bookmarkIcon, setBookmarkIcon] = useState(bookmarkIconRaw);
  const [toggleSingle, setToggleSingle] = useState(toggleSingleRaw);
  const [toggleSpread, setToggleSpread] = useState(toggleSpreadRaw);
  const [highlightSprites, setHighlightSprites] = useState(null);
  const [tabSprites, setTabSprites] = useState(null);
  const [tabFallbackColors] = useState(['#E8A4B5', '#9FB8E8', '#C8A878', '#D9B894', '#B5A5CB', '#8EC9A7']);

  useEffect(() => {
    // element_7_clean.png already ships as a clean, pre-cut transparent PNG
    // — running stripWhiteBackground on top of it again was eating into the
    // artwork itself (thin/light-colored areas got misread as background
    // and erased), which is why the tab-tag icon was fading into near-
    // invisibility. Same story for every asset in paperclipPalette.js and
    // folderPalette.js — they're used as-is, no reprocessing.
    setTabTagIcon(tabTagIconRaw);

    stripWhiteBackground(closedFolderRaw, { tolerance: 40, edgeTolerance: 56 }).then(setFolderIcon);
    stripWhiteBackground(folderIconRaw, { tolerance: 28, edgeTolerance: 40 }).then(setFolderSettingsIcon);
    // The bookmark tag is cream/ivory on a white background — very close in
    // tone — so it needs a much tighter tolerance than the other icons, or
    // the background removal reads the tag itself as background and
    // erases most of it, leaving only the dark thread/tassel visible.
    stripWhiteBackground(bookmarkIconRaw, { tolerance: 12, edgeTolerance: 16 }).then(setBookmarkIcon);
    stripWhiteBackground(toggleSingleRaw, { tolerance: 36, edgeTolerance: 48 }).then(setToggleSingle);
    stripWhiteBackground(toggleSpreadRaw, { tolerance: 36, edgeTolerance: 48 }).then(setToggleSpread);

    // highlighters.png is already a transparent cutout sheet — splitting it
    // is enough, no background removal needed (and, as above, running it
    // anyway was chewing holes in the lighter pastel highlighters).
    trySplitConfigs(highlightersSheet, [
      { cols: 4, rows: 3, minNonEmpty: 8 },
    ]).then((splits) => {
      setHighlightSprites(splits || null);
    });

    trySplitConfigs(tabShapesRaw, [
      { cols: 3, rows: 1, minNonEmpty: 2 },
    ]).then(async (splits) => {
      if (!splits) { setTabSprites(null); return; }
      const cleaned = [];
      for (const s of splits) {
        try { cleaned.push(await stripWhiteBackground(s, { tolerance: 36, edgeTolerance: 48 })); }
        catch { cleaned.push(s); }
      }
      setTabSprites(cleaned);
    });
  }, []);

  function togglePopover(name) {
    setActivePopover(activePopover === name ? null : name);
  }

  function handlePaperclipClick() {
    if (!paperclip) {
      onTogglePaperclip('red');
      return;
    }
    togglePopover('paperclip');
  }

  const toolbarHighlightSrc = highlightSprites && highlightSprites[TOOLBAR_HIGHLIGHT_IDX]
    ? highlightSprites[TOOLBAR_HIGHLIGHT_IDX]
    : highlightersSheet;

  return (
    <div className={`tabs-toolbar-wrapper ${visible ? '' : 'hidden'}`}>
      <div className="tabs-toolbar-pill">
        <button
          className="toolbar-btn"
          onClick={onBackToLibrary}
          title="Back to Library"
        >
          <img src={folderIcon} alt="Library" className="toolbar-icon-folder" />
        </button>

        <button
          className={`toolbar-btn ${activePopover === 'folderSettings' ? 'active' : ''}`}
          onClick={() => togglePopover('folderSettings')}
          title="Folder Color & Visibility"
        >
          <img src={folderSettingsIcon} alt="Folder Settings" className="toolbar-icon-folder-settings" />
        </button>

        <button
          className={`toolbar-btn ${activePopover === 'tabs' ? 'active' : ''} ${pendingTabColor ? 'toolbar-btn--armed' : ''}`}
          onClick={() => togglePopover('tabs')}
          title={pendingTabColor ? 'Click the page edge to place your tab' : 'Add Colored Tab'}
          style={pendingTabColor ? { '--armed-glow': pendingTabColor } : undefined}
        >
          <img src={tabTagIcon} alt="Tabs" className="toolbar-icon-tab" />
        </button>

        <button
          className={`toolbar-btn ${paperclip ? 'active' : ''}`}
          onClick={handlePaperclipClick}
          title={paperclip ? 'Change Paperclip Color' : 'Attach Paperclip'}
        >
          <img src={PAPERCLIP_COLORS[0].src} alt="Paperclip" className="toolbar-icon-paperclip" />
        </button>

        <button
          className={`toolbar-btn ${bookmark ? 'active' : ''}`}
          onClick={() => togglePopover('bookmark')}
          title="Bookmarks"
        >
          <img src={bookmarkIcon} alt="Bookmarks" className="toolbar-icon-bookmark" />
        </button>

        <button
          className={`toolbar-btn ${activePopover === 'sticker' ? 'active' : ''} ${stickerArmed ? 'toolbar-btn--armed' : ''}`}
          onClick={() => togglePopover('sticker')}
          title={stickerArmed ? 'Click the page to place your sticker' : 'Stickers'}
          style={stickerArmed ? { '--armed-glow': '#D6788A' } : undefined}
        >
          <img src={stickerIconRaw} alt="Stickers" className="toolbar-icon-sticker" />
        </button>

        <button
          className={`toolbar-btn ${activePopover === 'highlighter' ? 'active' : ''} ${highlightArmed ? 'toolbar-btn--armed' : ''}`}
          onClick={() => togglePopover('highlighter')}
          title={highlightArmed ? 'Select text to highlight it' : 'Highlighter'}
          style={highlightArmed ? { '--armed-glow': selectedHighlightColor || '#FFEE58' } : undefined}
        >
          <img
            src={toolbarHighlightSrc}
            alt="Highlighter"
            className="toolbar-icon-highlighter"
          />
        </button>

        <button
          className={`toolbar-btn ${notesOpen ? 'active' : ''} ${hasNotes ? 'has-notes' : ''}`}
          onClick={() => { setActivePopover(null); onToggleNotes(); }}
          title={notesOpen ? 'Close Notes' : 'Notes for this document'}
        >
          <img src={notesIconRaw} alt="Notes" className="toolbar-icon-notes" />
        </button>

        <div className="toolbar-divider" />

        <button
          className={`toolbar-btn ${spreadMode ? 'active' : ''}`}
          onClick={onToggleSpreadMode}
          title={spreadMode ? 'Switch to Single Page' : 'Switch to Two-Page View'}
        >
          <img
            src={spreadMode ? toggleSpread : toggleSingle}
            alt="Page view toggle"
            className="toolbar-icon-toggle"
          />
        </button>
      </div>

      {activePopover === 'folderSettings' && (
        <div className="popover-card folder-popover">
          <span className="popover-label">Folder color for this document:</span>
          <ColorCarousel
            items={FOLDER_COLORS}
            isSelected={(opt) => folderSetting?.color === opt.key && folderSetting?.enabled}
            onPick={(opt) => onChangeFolderColor(opt.key)}
            renderSwatch={(opt) => <img src={opt.src} alt={opt.label} />}
          />
          <button
            className="quick-recent folder-toggle-btn"
            onClick={() => { onToggleFolderEnabled(); setActivePopover(null); }}
          >
            {folderSetting?.enabled ? 'Remove Folder' : 'Keep Folder'}
          </button>
          <span className="popover-label popover-label--secondary">Home screen Library (your saved books):</span>
          <button
            className="quick-recent folder-toggle-btn"
            onClick={() => { onToggleLibrary(); setActivePopover(null); }}
          >
            {inLibrary ? '✓ Saved — click to remove from Library' : '+ Save to Library'}
          </button>
        </div>
      )}

      {activePopover === 'tabs' && (
        <div className="popover-card tab-popover">
          <span className="popover-label">Pick a tab color, then click near the right edge of the page to place it:</span>
          {(tabSprites && tabSprites.length > 0) ? (
            <ColorCarousel
              items={tabSprites.map((src, i) => ({ key: i, src, label: 'Tab color', color: tabFallbackColors[i] || '#E8A4B5' }))}
              isSelected={() => false}
              onPick={(item) => { onPickTabColor(item.color); setActivePopover(null); }}
              renderSwatch={(item) => <img src={item.src} alt="" />}
            />
          ) : (
            <ColorCarousel
              items={tabFallbackColors.map((color) => ({ key: color, color, label: 'Tab color' }))}
              isSelected={() => false}
              onPick={(item) => { onPickTabColor(item.color); setActivePopover(null); }}
              renderSwatch={(item) => <span className="tab-swatch" style={{ backgroundColor: item.color }} />}
            />
          )}
        </div>
      )}

      {activePopover === 'paperclip' && (
        <div className="popover-card paperclip-popover">
          <span className="popover-label">Paperclip color:</span>
          <ColorCarousel
            items={PAPERCLIP_COLORS}
            isSelected={(opt) => paperclip?.color === opt.key}
            onPick={(opt) => { onTogglePaperclip(opt.key); setActivePopover(null); }}
            renderSwatch={(opt) => <img src={opt.src} alt={opt.label} />}
          />
          {paperclip && (
            <button className="quick-recent" onClick={() => { onTogglePaperclip(null); setActivePopover(null); }}>
              Remove
            </button>
          )}
        </div>
      )}

      {activePopover === 'bookmark' && (
        <div className="popover-card bookmark-popover">
          <div className="bookmark-popover-header">
            <span className="popover-label">Bookmark Page:</span>
            {bookmark && (
              <button className="bookmark-goto-btn" onClick={onJumpToBookmark}>
                Go to Page {bookmark.page}
              </button>
            )}
          </div>
          <div className="bookmark-popover-grid">
            {bookmarkImages.map((img) => (
              <button
                key={img.id}
                onClick={() => { onSelectBookmark(img.id); setActivePopover(null); }}
                className="sticker-choice"
                title={img.name}
              >
                <ImageOrEmoji reference={img.image_path} size={32} />
              </button>
            ))}
            <button className="upload-chip-btn" onClick={onUploadBookmarkImage}>+</button>
            {bookmark && (
              <button className="remove-chip-btn" onClick={() => { onRemoveBookmark(); setActivePopover(null); }}>
                Remove
              </button>
            )}
          </div>
        </div>
      )}

      {activePopover === 'sticker' && (
        <div className="popover-card sticker-popover">
          <span className="popover-label">Choose a sticker, then click anywhere on the page to place it:</span>
          <div className="sticker-popover-grid">
            {BUILTIN_STICKERS.map((s) => (
              <button
                key={s}
                onClick={() => { onChooseSticker(s); setActivePopover(null); }}
                className="sticker-choice"
              >
                <ImageOrEmoji reference={s} size={36} />
              </button>
            ))}
            <button className="upload-chip-btn" onClick={onUploadStickerImage}>+</button>
          </div>
          <span className="popover-label popover-label--secondary">More stickers:</span>
          <ColorCarousel
            items={FLORK_STICKERS}
            isSelected={() => false}
            onPick={(item) => { onChooseSticker(`pack:${item.key}`); setActivePopover(null); }}
            renderSwatch={(item) => <img src={item.src} alt="" />}
          />
        </div>
      )}

      {activePopover === 'highlighter' && (
        <div className="popover-card highlighter-popover">
          <span className="popover-label">Select text on the page first, then pick a color:</span>
          <ColorCarousel
            items={HIGHLIGHT_COLORS}
            isSelected={(swatch) => selectedHighlightColor === swatch.color}
            onPick={(swatch) => {
              onSelectHighlightColor(swatch.color);
              onActivateHighlight();
              setActivePopover(null);
            }}
            renderSwatch={(swatch) => (
              highlightSprites && highlightSprites[swatch.spriteIdx] ? (
                <img src={highlightSprites[swatch.spriteIdx]} alt={swatch.name} />
              ) : (
                <span
                  className="tab-swatch"
                  style={{
                    backgroundColor: swatch.color,
                    boxShadow: 'inset 0 -8px rgba(0,0,0,0.15), 1px 2px 4px rgba(0,0,0,0.15)',
                  }}
                />
              )
            )}
          />
        </div>
      )}
    </div>
  );
}
