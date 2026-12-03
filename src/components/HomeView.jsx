import React, { useState, useEffect } from 'react';
import paperclipIconRaw from '../assets/icons/paperclip.png';
import tapeKraft1Raw from '../assets/homepage/element_1.png';
import starBlackClusterRaw from '../assets/homepage/element_4_clean.png';
import miniFolderMaroonRaw from '../assets/homepage/element_6_clean.png';
import pinkTagRaw from '../assets/homepage/element_7.png';
import paperScrapLinedRaw from '../assets/homepage/element_9_clean.png';
import folderBlueRaw from '../assets/homepage/folder_blue_trimmed.png';
import { stripWhiteBackground } from '../utils/imageUtils.js';
import { BUILD_VERSION } from '../buildInfo.js';

// The open-folder-with-pages artwork used on Recents cards only exists in
// blue. Every other folder color a document can be set to (see
// folderPalette.js — the full list a document can actually be saved with)
// is approximated with the same CSS tint used in the reader, via the
// `tint-<color>` classes in App.css, so a card here always matches what the
// document's folder actually looks like when it's open.
const FOLDER_COLORS = ['#6FB5E3', '#E4D9B8', '#E8A87C', '#8A4A5C', '#7CC78C', '#D9C15A'];
const RECENT_FOLDERS_RAW = [folderBlueRaw];
const ROTATIONS = ['-3.5deg', '2.5deg', '-1.5deg', '3deg'];

export default function HomeView({
  library,
  onPickPdf,
  onOpenDoc,
  onToggleLibrary,
  onSetCover,
  onRemoveCover,
}) {
  // Recents = the 3 most recently opened files (saved or not). Library = only
  // what was explicitly saved — opening a PDF no longer shelves it.
  const recents = library.slice(0, 3);
  const libraryDocs = library.filter((d) => d.in_library);
  const [paperclipIcon, setPaperclipIcon] = useState(paperclipIconRaw);
  const [tapeKraft1, setTapeKraft1] = useState(tapeKraft1Raw);
  const [starBlackCluster, setStarBlackCluster] = useState(starBlackClusterRaw);
  const [miniFolderMaroon, setMiniFolderMaroon] = useState(miniFolderMaroonRaw);
  const [pinkTag, setPinkTag] = useState(pinkTagRaw);
  const [paperScrapLined, setPaperScrapLined] = useState(paperScrapLinedRaw);
  const [recentFolders, setRecentFolders] = useState(RECENT_FOLDERS_RAW);

  useEffect(() => {
    stripWhiteBackground(paperclipIconRaw).then(setPaperclipIcon);
    stripWhiteBackground(tapeKraft1Raw, { tolerance: 40, edgeTolerance: 56 }).then(setTapeKraft1);
    stripWhiteBackground(starBlackClusterRaw, { tolerance: 28, edgeTolerance: 40 }).then(setStarBlackCluster);
    stripWhiteBackground(miniFolderMaroonRaw, { tolerance: 28, edgeTolerance: 40 }).then(setMiniFolderMaroon);
    stripWhiteBackground(pinkTagRaw, { tolerance: 24, edgeTolerance: 36 }).then(setPinkTag);
    stripWhiteBackground(paperScrapLinedRaw, { tolerance: 32, edgeTolerance: 44 }).then(setPaperScrapLined);

    Promise.all(RECENT_FOLDERS_RAW.map((f) => stripWhiteBackground(f, { tolerance: 28, edgeTolerance: 40 }))).then(setRecentFolders);
  }, []);

  return (
    <div className="tabs-home-container">
      <img src={tapeKraft1} alt="" className="scrapbook-decor scrapbook-decor--sway" style={{ top: '-20px', left: '20px', width: '200px', '--rot': '-12deg', opacity: 0.95, animationDelay: '0s' }} />
      <img src={starBlackCluster} alt="" className="scrapbook-decor scrapbook-decor--breathe" style={{ top: '60px', right: '120px', width: '130px', opacity: 0.9, animationDelay: '0.6s' }} />
      <img src={paperScrapLined} alt="" className="scrapbook-decor scrapbook-decor--sway" style={{ top: '160px', right: '220px', width: '220px', '--rot': '7deg', opacity: 0.85, animationDelay: '1.1s' }} />
      <img src={miniFolderMaroon} alt="" className="scrapbook-decor scrapbook-decor--sway" style={{ bottom: '30px', left: '22px', width: '110px', '--rot': '18deg', opacity: 0.9, animationDelay: '1.7s' }} />

      <div className="tabs-home-content">
        <div className="tabs-home-header">
          <div className="tabs-title-box">
            <span className="tabs-logo-text">TABS</span>
            <span className="tabs-build-version" title="Build version — tell Claude this if something looks wrong">{BUILD_VERSION}</span>
          </div>
          <button className="btn-open-new" onClick={onPickPdf}>
            + Open New File
          </button>
        </div>

        {recents.length > 0 && (
          <div className="recents-container">
            <div className="section-title">
              <img src={paperclipIcon} alt="" className="section-icon" style={{ height: 40 }} />
              <span>Recents:</span>
            </div>
            <div className="recents-row">
              {recents.map((doc, idx) => {
                const colorKey = doc.folder_color || 'blue';
                const showFolder = doc.folder_enabled !== 0;
                const folderSrc = showFolder ? (recentFolders[0] || folderBlueRaw) : null;
                const tintClass = colorKey !== 'blue' ? `tint-${colorKey}` : '';
                const fallbackBg = FOLDER_COLORS[idx % FOLDER_COLORS.length];
                return (
                  <div
                    key={doc.file_hash}
                    className={`recent-folder-card ${showFolder ? '' : 'recent-folder-card--no-folder'}`}
                    style={{
                      transform: `rotate(${ROTATIONS[idx % ROTATIONS.length]})`,
                      backgroundColor: folderSrc ? 'transparent' : (showFolder ? fallbackBg : 'transparent'),
                      animationDelay: `${idx * 60}ms`,
                    }}
                    onClick={() => onOpenDoc(doc)}
                  >
                    {folderSrc && (
                      <img
                        src={folderSrc}
                        alt=""
                        className={`recent-folder-bg-img ${tintClass}`}
                      />
                    )}
                    <div className="recent-folder-title">{doc.title}</div>
                    <button
                      className={`recent-lib-btn ${doc.in_library ? 'recent-lib-btn--on' : ''}`}
                      onClick={(e) => onToggleLibrary(doc, e)}
                      title={doc.in_library ? 'Remove from Library' : 'Save to Library'}
                    >
                      {doc.in_library ? '✓ In Library' : '+ Library'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="section-title">
            <img src={pinkTag} alt="" className="section-icon" style={{ height: 40 }} />
            <span>Library:</span>
          </div>

          <div className="library-grid">
            {libraryDocs.map((doc) => (
              <div
                key={doc.file_hash}
                className={`library-doc-card ${doc.cover_image_path ? 'library-doc-card--has-cover' : ''}`}
                onClick={() => onOpenDoc(doc)}
              >
                {doc.cover_image_path && (
                  <div
                    className="library-doc-cover"
                    style={{ backgroundImage: `url("${doc.cover_image_path}")` }}
                  />
                )}
                <div className="library-doc-overlay">
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button className="card-action-btn" onClick={(e) => onToggleLibrary(doc, e)} title="Remove from Library (your notes, tabs and highlights are kept)">×</button>
                  </div>
                  <div className="library-doc-title">{doc.title}</div>
                  <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '6px' }}>
                    <button
                      className="card-cover-btn"
                      onClick={(e) => {
                        if (doc.cover_image_path) onRemoveCover(doc.file_hash, e);
                        else onSetCover(doc.file_hash, e);
                      }}
                    >
                      {doc.cover_image_path ? 'Change Cover' : '+ Cover'}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {libraryDocs.length === 0 && (
              <div className="library-empty-state">
                <h3>Nothing saved to your Library yet</h3>
                <p>
                  Only books you choose show up here. Open a file, then tap the folder button in the
                  toolbar and pick "+ Save to Library" — or hover a file under Recents and tap "+ Library".
                </p>
                <button className="btn-open-new" onClick={onPickPdf}>+ Open New File</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
