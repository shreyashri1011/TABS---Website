import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

import HomeView from './components/HomeView.jsx';
import Toolbar from './components/Toolbar.jsx';
import ReaderView from './components/ReaderView.jsx';
import FolderOpenAnimation from './components/FolderOpenAnimation.jsx';
import FolderCloseAnimation from './components/FolderCloseAnimation.jsx';
import { BUILD_VERSION } from './buildInfo.js';

console.log('%cTABS build: ' + BUILD_VERSION, 'font-weight:bold;font-size:14px;color:#5C4B8A;');
import NotesPanel from './components/NotesPanel.jsx';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export default function App() {
  const notesContentRef = useRef('');
  const canvasRef = useRef(null);
  const canvasRef2 = useRef(null);
  const textLayerRef = useRef(null);
  const folderFrameRef = useRef(null);
  const paperStackRef = useRef(null);
  // Guards against the exact bug that was causing garbled/"inverted" pages:
  // two renders landing on the same <canvas> at once (e.g. a page-turn
  // firing both a direct renderPage() call and the effect that watches
  // pageNum). renderGenerationRef marks which render is the current one;
  // any older render still in flight cancels itself instead of drawing.
  const renderGenerationRef = useRef(0);
  const renderTaskRef = useRef(null);
  const renderTaskRef2 = useRef(null);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [documentHash, setDocumentHash] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [library, setLibrary] = useState([]);
  const [view, setView] = useState('library');
  const [spreadMode, setSpreadMode] = useState(false);
  const [fitScale, setFitScale] = useState(1);
  const [userZoom, setUserZoom] = useState(1);
  const [paperclip, setPaperclipState] = useState(null);
  const [readingMode, setReadingMode] = useState(false);
  const [bookmark, setBookmark] = useState(null);
  const [bookmarkImages, setBookmarkImages] = useState([]);
  const [stickers, setStickers] = useState([]);
  const [pendingSticker, setPendingSticker] = useState(null);
  const [pendingTabColor, setPendingTabColor] = useState(null);
  const [openingDocument, setOpeningDocument] = useState(null);
  const [closingDocument, setClosingDocument] = useState(false);
  const [contentVisible, setContentVisible] = useState(false);
  const [folderSetting, setFolderSetting] = useState({ color: 'blue', enabled: true });
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesContent, setNotesContent] = useState('');
  const [notesStatus, setNotesStatus] = useState('saved'); // 'saved' | 'saving'
  const notesSaveTimeoutRef = useRef(null);
  const notesLoadedForRef = useRef(null); // which document's notes are currently in notesContent

  const [selectedHighlightColor, setSelectedHighlightColor] = useState('#FFEE58');
  const [highlightMode, setHighlightMode] = useState(false);

  const zoomTimeoutRef = useRef(null);
  const swipeCooldownRef = useRef(false);
  const pageNumRef = useRef(1);
  const pdfDocRef = useRef(null);
  const spreadModeRef = useRef(false);
  const fitScaleRef = useRef(1);
  const userZoomRef = useRef(1);
  const committedZoomRef = useRef(1);

  const effectiveScale = fitScale * userZoom;

  useEffect(() => {
    loadLibrary();
    loadBookmarkImages();
  }, []);

  const computeFitScale = useCallback(async () => {
    const pdf = pdfDocRef.current;
    const frame = folderFrameRef.current;
    if (!pdf || !frame || view !== 'reader') return;

    const innerEl = frame.querySelector('.folder-inner-content');
    const parentRect = (innerEl || frame).getBoundingClientRect();
    const availW = parentRect.width * 1;
    const availH = parentRect.height * 1;

    const page = await pdf.getPage(pageNumRef.current);
    const vp = page.getViewport({ scale: 1 });
    let totalW = vp.width;
    const totalH = vp.height;
    if (spreadModeRef.current && pdf.numPages > pageNumRef.current) {
      totalW *= 2;
    }

    const scale = Math.min(availW / totalW, availH / totalH, 8);
    // A floor here is just to stop the page shrinking to an unusable sliver
    // on an extreme window size — it must never override the fit-to-window
    // math above, or the page renders larger than the frame with nothing
    // able to scroll it into view (which is exactly what a too-high floor,
    // like the old 0.4, was doing in reading mode's taller-than-wide frame).
    setFitScale(Math.max(scale, 0.15));
  }, [view]);

  useEffect(() => {
    fitScaleRef.current = fitScale;
  }, [fitScale]);

  useEffect(() => {
    userZoomRef.current = userZoom;
  }, [userZoom]);

  useEffect(() => {
    if (view !== 'reader' || !pdfDoc) return undefined;

    computeFitScale();
    const frame = folderFrameRef.current;
    if (!frame) return undefined;

    const ro = new ResizeObserver(() => computeFitScale());
    ro.observe(frame);
    return () => ro.disconnect();
  }, [view, pdfDoc, spreadMode, pageNum, contentVisible, computeFitScale]);

  useEffect(() => {
    if (pdfDoc) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          computeFitScale();
          committedZoomRef.current = userZoomRef.current;
          renderPage(pdfDoc, pageNum);
        });
      });
    }
  }, [effectiveScale, spreadMode, pageNum, pdfDoc, computeFitScale]);

  useEffect(() => {
    pageNumRef.current = pageNum;
  }, [pageNum]);

  useEffect(() => {
    pdfDocRef.current = pdfDoc;
  }, [pdfDoc]);

  useEffect(() => {
    spreadModeRef.current = spreadMode;
    computeFitScale();
  }, [spreadMode, computeFitScale]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (view !== 'reader') return;

      if (e.key === 'Escape') {
        if (readingMode) {
          setReadingMode(false);
        } else if (pendingSticker) {
          setPendingSticker(null);
        } else if (pendingTabColor) {
          setPendingTabColor(null);
        } else if (highlightMode) {
          setHighlightMode(false);
        }
        return;
      }

      if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        if (e.key === 'ArrowRight') nextPage();
        else if (e.key === 'ArrowLeft') prevPage();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, readingMode, pendingSticker, pendingTabColor, highlightMode]);

  async function loadLibrary() {
    const docs = await window.electronAPI.getLibrary();
    setLibrary(docs);
  }

  async function loadBookmarkImages() {
    const images = await window.electronAPI.getBookmarkImages();
    setBookmarkImages(images);
  }

  async function generateAutoCover(pdf, fileHash) {
    // Renders the PDF's own first page as a small thumbnail and saves it as
    // this document's cover — most books already have their real cover art
    // as page 1, so this gives the Library a shelf of actual book covers
    // with no folder chrome and no manual upload needed. The backend only
    // writes it if the document doesn't already have a cover (manual or
    // auto), so this is safe to call on every open.
    try {
      const page = await pdf.getPage(1);
      const baseViewport = page.getViewport({ scale: 1 });
      const thumbScale = 300 / baseViewport.width;
      const viewport = page.getViewport({ scale: thumbScale });

      const offCanvas = document.createElement('canvas');
      offCanvas.width = viewport.width;
      offCanvas.height = viewport.height;
      const ctx = offCanvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;

      const dataUrl = offCanvas.toDataURL('image/png');
      await window.electronAPI.saveAutoCover({ documentHash: fileHash, dataUrl });
      loadLibrary();
    } catch {
      // Non-essential — if a page 1 thumbnail can't be made for some PDF,
      // the library card just falls back to its plain title card.
    }
  }

  function handleNotesChange(text) {
    notesContentRef.current = text;
    setNotesContent(text);
    // Debounced autosave — waits for a pause in typing rather than writing
    // to disk on every keystroke, but any pending save is flushed before
    // switching documents (see openDocument above) or closing the app
    // (see the beforeunload effect) so nothing typed is ever lost.
    setNotesStatus('saving');
    if (notesSaveTimeoutRef.current) clearTimeout(notesSaveTimeoutRef.current);
    const hashAtEdit = documentHash;
    notesSaveTimeoutRef.current = setTimeout(async () => {
      if (!hashAtEdit) return;
      await window.electronAPI.saveNotes({ documentHash: hashAtEdit, content: text });
      setNotesStatus('saved');
    }, 600);
  }

  function flushPendingNotes() {
    if (!notesSaveTimeoutRef.current || !notesLoadedForRef.current) return;
    clearTimeout(notesSaveTimeoutRef.current);
    notesSaveTimeoutRef.current = null;
    window.electronAPI.saveNotes({ documentHash: notesLoadedForRef.current, content: notesContentRef.current });
  }

  useEffect(() => {
    // flushPendingNotes reads everything it needs from refs, so it's safe
    // to register this listener once on mount rather than on every render
    // (the function itself was being re-created each render, which — with
    // no dependency array here — meant this effect's cleanup/re-run was
    // firing on every single render too; harmless for a beforeunload
    // listener specifically, but the same pattern caused a real,
    // visible bug in the folder-open animation, so cleaning it up here too).
    window.addEventListener('beforeunload', flushPendingNotes);
    return () => window.removeEventListener('beforeunload', flushPendingNotes);
  }, []);

  async function openDocument(bytes, fileHash, title) {
    setDocumentHash(fileHash);
    setTabs(await window.electronAPI.getTabs(fileHash));
    setPaperclipState((await window.electronAPI.getPaperclip(fileHash)) || null);
    setBookmark((await window.electronAPI.getBookmark(fileHash)) || null);
    setStickers(await window.electronAPI.getStickers(fileHash));

    const folderRow = await window.electronAPI.getFolderSetting(fileHash);
    setFolderSetting({
      color: folderRow?.color || 'blue',
      enabled: folderRow ? !!folderRow.enabled : true,
    });

    if (notesSaveTimeoutRef.current) {
      clearTimeout(notesSaveTimeoutRef.current);
      notesSaveTimeoutRef.current = null;
      if (notesLoadedForRef.current) {
        await window.electronAPI.saveNotes({ documentHash: notesLoadedForRef.current, content: notesContent });
      }
    }
    setNotesStatus('saved');
    setNotesOpen(false);
    const savedNotes = await window.electronAPI.getNotes(fileHash);
    notesLoadedForRef.current = fileHash;
    setNotesContent(savedNotes || '');

    window.electronAPI.touchDocument(fileHash).then(loadLibrary);

    setPendingSticker(null);
    setPendingTabColor(null);
    setHighlightMode(false);
    setReadingMode(false);
    setSpreadMode(false);
    setUserZoom(1);
    setContentVisible(false);

    const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    setPdfDoc(pdf);
    setPageNum(1);

    setOpeningDocument({ title });
    setView('reader');
  }

  async function handlePickPdf() {
    const file = await window.electronAPI.pickPdf();
    if (!file) return;
    const { fileHash, bytes, title } = await window.electronAPI.openDocument(file);
    await openDocument(bytes, fileHash, title);
    loadLibrary();
  }

  async function openFromLibrary(doc) {
    const bytes = await window.electronAPI.readPdf(doc.file_path);
    await openDocument(bytes, doc.file_hash, doc.title);
  }

  // Fires when the overlay starts its fade-out — the real reader should
  // start appearing now, underneath it, so the two cross-dissolve together.
  function handleAnimationRevealStart() {
    setContentVisible(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        computeFitScale();
        committedZoomRef.current = userZoomRef.current;
        if (pdfDocRef.current) {
          renderPage(pdfDocRef.current, pageNumRef.current);
        }
      });
    });
    // Moved here from the very start of openDocument on purpose: rendering
    // a whole extra page-1 thumbnail for the cover competed with the
    // opening animation for the main thread at the exact moment that
    // animation needed to paint its first few frames, so the animation
    // looked like an instant "pop" instead of a sequence — the browser
    // never got a chance to paint the in-between frames. It's purely
    // cosmetic and not time-sensitive, so firing it from here (after the
    // animation has already had its moment) costs nothing.
    if (pdfDocRef.current && documentHash) {
      generateAutoCover(pdfDocRef.current, documentHash);
    }
  }

  // Fires only once the overlay's own fade-out has actually finished —
  // safe to unmount it now without cutting that fade-out short.
  function handleAnimationComplete() {
    setOpeningDocument(null);
  }

  async function renderPage(pdf, num, hash) {
    if (!canvasRef.current) return;
    const scale = fitScaleRef.current * userZoomRef.current;

    // Claim this render. Anything still in flight from a previous call is
    // now stale — cancel its pdf.js render task (if any) so it can't paint
    // over what we're about to draw, and every await below re-checks this
    // generation number before touching the canvas/text layer/state.
    const myGen = ++renderGenerationRef.current;
    if (renderTaskRef.current) {
      try { renderTaskRef.current.cancel(); } catch { /* already done */ }
    }
    if (renderTaskRef2.current) {
      try { renderTaskRef2.current.cancel(); } catch { /* already done */ }
    }

    const page = await pdf.getPage(num);
    if (renderGenerationRef.current !== myGen) return;
    const viewport = page.getViewport({ scale });

    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const task = page.render({ canvasContext: context, viewport });
    renderTaskRef.current = task;
    try {
      await task.promise;
    } catch (err) {
      // A cancelled render rejects its promise on purpose — that's this
      // guard working, not a real failure. Anything else, surface it.
      if (renderGenerationRef.current === myGen) throw err;
      return;
    }
    if (renderTaskRef.current === task) renderTaskRef.current = null;
    if (renderGenerationRef.current !== myGen) return;

    const textLayerDiv = textLayerRef.current;
    if (textLayerDiv) {
      textLayerDiv.innerHTML = '';
      textLayerDiv.style.width = `${viewport.width}px`;
      textLayerDiv.style.height = `${viewport.height}px`;
      const textContent = await page.getTextContent();
      if (renderGenerationRef.current !== myGen) return;
      const textLayer = new pdfjsLib.TextLayer({
        textContentSource: textContent,
        container: textLayerDiv,
        viewport,
      });
      await textLayer.render();
      if (renderGenerationRef.current !== myGen) return;
    }

    if (spreadModeRef.current && canvasRef2.current && pdf.numPages > num) {
      const canvas2 = canvasRef2.current;
      const page2 = await pdf.getPage(num + 1);
      if (renderGenerationRef.current !== myGen) return;
      const viewport2 = page2.getViewport({ scale });
      const context2 = canvas2.getContext('2d');
      canvas2.width = viewport2.width;
      canvas2.height = viewport2.height;
      const task2 = page2.render({ canvasContext: context2, viewport: viewport2 });
      renderTaskRef2.current = task2;
      try {
        await task2.promise;
      } catch (err) {
        if (renderGenerationRef.current === myGen) throw err;
        return;
      }
      if (renderTaskRef2.current === task2) renderTaskRef2.current = null;
      if (renderGenerationRef.current !== myGen) return;
    }

    const docHash = hash || documentHash;
    if (docHash) {
      const savedHighlights = await window.electronAPI.getHighlights(docHash);
      if (renderGenerationRef.current !== myGen) return;
      setHighlights(savedHighlights.filter((h) => h.page === num));
    }
  }

  async function nextPage() {
    const pdf = pdfDocRef.current;
    if (!pdf) return;
    const step = spreadModeRef.current ? 2 : 1;
    const current = pageNumRef.current;
    if (current + step > pdf.numPages) return;
    setPageNum(current + step);
  }

  async function prevPage() {
    const pdf = pdfDocRef.current;
    if (!pdf) return;
    const step = spreadModeRef.current ? 2 : 1;
    const current = pageNumRef.current;
    if (current - step < 1) return;
    setPageNum(current - step);
  }

  function handleWheel(e) {
    if (e.ctrlKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.01;
      const next = Math.min(Math.max(userZoomRef.current + delta, 0.5), 2.5);
      userZoomRef.current = next;

      // Give instant visual feedback via a CSS transform on the already-rendered
      // canvas, instead of asking pdf.js to redraw on every wheel tick (which was
      // the cause of the laggy/stuttery zoom). The real re-render (at full
      // resolution) only happens once the user stops scrolling.
      if (paperStackRef.current) {
        paperStackRef.current.style.transform = `scale(${next / committedZoomRef.current})`;
      }

      if (zoomTimeoutRef.current) clearTimeout(zoomTimeoutRef.current);
      zoomTimeoutRef.current = setTimeout(() => {
        committedZoomRef.current = userZoomRef.current;
        if (paperStackRef.current) paperStackRef.current.style.transform = '';
        setUserZoom(userZoomRef.current);
      }, 120);
      return;
    }

    if (userZoomRef.current <= 1.05 && Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 25) {
      // Swipe-to-turn-page only applies at (roughly) fit-to-window zoom.
      // Once zoomed in, a diagonal two-finger scroll is almost always an
      // attempt to pan around the enlarged page, not a page-turn gesture —
      // and the vertical/horizontal scroll itself is now handled natively
      // by .folder-inner-content's overflow:auto, so we just get out of its way.
      if (swipeCooldownRef.current) return;
      swipeCooldownRef.current = true;
      if (e.deltaX > 0) nextPage();
      else prevPage();
      setTimeout(() => { swipeCooldownRef.current = false; }, 600);
    }
  }

  async function placeTab(color, position) {
    if (!documentHash) return;

    const tabId = await window.electronAPI.addTab({
      documentHash,
      page: pageNum,
      position,
      color,
      label: '',
    });

    setTabs([
      ...tabs,
      { id: tabId, document_hash: documentHash, page: pageNum, position, color, label: '' },
    ]);
    setPendingTabColor(null);
  }

  async function updateTabLabel(tabId, label) {
    await window.electronAPI.updateTab({ tabId, label });
    setTabs(tabs.map((t) => (t.id === tabId ? { ...t, label } : t)));
  }

  function jumpToTab(tab) {
    setPageNum(tab.page);
  }

  async function removeTab(tabId) {
    await window.electronAPI.deleteTab(tabId);
    setTabs(tabs.filter((t) => t.id !== tabId));
  }

  async function saveHighlight(color = '#FFF176') {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !documentHash) return false;

    const range = selection.getRangeAt(0);
    const text = selection.toString();
    if (!text.trim()) return false;

    // Stored as a FRACTION of the canvas's current on-screen size, not raw
    // pixels — raw pixels were tied to whatever zoom level was active the
    // moment the highlight was placed, so zooming afterward moved the
    // highlight out from under the text it was supposed to mark ("distortion").
    // A fraction of the page is scale-independent: multiply it by the
    // canvas's size at render time (whatever that is) and it always lines
    // up with the same spot on the page.
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const rects = Array.from(range.getClientRects()).map((r) => ({
      x: (r.left - canvasRect.left) / canvasRect.width,
      y: (r.top - canvasRect.top) / canvasRect.height,
      width: r.width / canvasRect.width,
      height: r.height / canvasRect.height,
    }));

    const highlightId = await window.electronAPI.addHighlight({
      documentHash,
      page: pageNum,
      text,
      coordinates: JSON.stringify(rects),
      color,
    });

    setHighlights([
      ...highlights,
      { id: highlightId, page: pageNum, text, coordinates: JSON.stringify(rects), color },
    ]);
    selection.removeAllRanges();
    return true;
  }

  async function applySelectedHighlight() {
    if (await saveHighlight(selectedHighlightColor)) setHighlightMode(false);
  }

  async function removeHighlight(highlightId) {
    await window.electronAPI.deleteHighlight(highlightId);
    setHighlights(highlights.filter((h) => h.id !== highlightId));
  }

  async function togglePaperclip(color = 'blue') {
    if (!documentHash) return;
    if (color === null) {
      await window.electronAPI.removePaperclip(documentHash);
      setPaperclipState(null);
    } else {
      await window.electronAPI.setPaperclip({ documentHash, color });
      setPaperclipState({ document_hash: documentHash, position: 'top-left', color });
    }
  }

  async function changeFolderColor(color) {
    if (!documentHash) return;
    setFolderSetting((prev) => ({ ...prev, color, enabled: true }));
    await window.electronAPI.setFolderColor({ documentHash, color });
    loadLibrary();
  }

  async function toggleFolderEnabled() {
    if (!documentHash) return;
    const next = !folderSetting.enabled;
    setFolderSetting((prev) => ({ ...prev, enabled: next }));
    await window.electronAPI.setFolderEnabled({ documentHash, enabled: next });
    loadLibrary();
  }

  async function selectBookmark(imageId) {
    if (!documentHash) return;
    await window.electronAPI.setBookmark({ documentHash, page: pageNum, bookmarkImageId: imageId });
    setBookmark(await window.electronAPI.getBookmark(documentHash));
  }

  async function uploadNewBookmarkImage() {
    const newImage = await window.electronAPI.uploadBookmarkImage();
    if (!newImage) return;
    setBookmarkImages([...bookmarkImages, newImage]);
    await selectBookmark(newImage.id);
  }

  async function removeBookmark() {
    if (!documentHash) return;
    await window.electronAPI.removeBookmark(documentHash);
    setBookmark(null);
  }

  function jumpToBookmark() {
    if (!bookmark) return;
    setPageNum(bookmark.page);
  }

  function chooseSticker(reference) {
    setPendingSticker(reference);
  }

  async function uploadNewStickerImage() {
    const newPath = await window.electronAPI.uploadStickerImage();
    if (!newPath) return;
    chooseSticker(newPath);
  }

  async function handlePageClick(e) {
    if (!pendingSticker || !documentHash) return;
    // Same fix as highlights: store as a fraction of the canvas's current
    // size, not raw pixels, so the sticker stays put on the same spot on
    // the page regardless of zoom level later.
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const stickerId = await window.electronAPI.addSticker({
      documentHash,
      page: pageNum,
      imageReference: pendingSticker,
      x,
      y,
    });

    setStickers([
      ...stickers,
      { id: stickerId, document_hash: documentHash, page: pageNum, image_reference: pendingSticker, x, y },
    ]);
    setPendingSticker(null);
  }

  async function removeSticker(stickerId) {
    await window.electronAPI.deleteSticker(stickerId);
    setStickers(stickers.filter((s) => s.id !== stickerId));
  }

  async function setDocumentInLibrary(fileHash, inLibrary) {
    await window.electronAPI.setInLibrary({ documentHash: fileHash, inLibrary });
    loadLibrary();
  }

  // Used by the homepage cards: click the button without opening the document.
  function toggleLibraryFromHome(doc, e) {
    e.stopPropagation();
    setDocumentInLibrary(doc.file_hash, !doc.in_library);
  }

  async function setCoverForDoc(fileHash, e) {
    e.stopPropagation();
    const newPath = await window.electronAPI.uploadCoverImage();
    if (!newPath) return;
    await window.electronAPI.setCover({ documentHash: fileHash, coverImagePath: newPath });
    loadLibrary();
  }

  async function removeCoverForDoc(fileHash, e) {
    e.stopPropagation();
    await window.electronAPI.removeCover(fileHash);
    loadLibrary();
  }

  function toggleReadingMode() {
    setReadingMode(!readingMode);
  }

  function backToLibrary() {
    // Don't switch away immediately — play the closing animation (the
    // mirror of the opening one) on top of the still-mounted reader first.
    // finishBackToLibrary (below) does the actual view switch once that's
    // done playing.
    flushPendingNotes();
    setNotesOpen(false);
    setClosingDocument(true);
  }

  function finishBackToLibrary() {
    setClosingDocument(false);
    // The homepage only knew what the library looked like the last time it
    // was loaded (when the document was opened) — so a folder colour changed
    // while reading was saved fine but the homepage kept showing the old one.
    loadLibrary();
    setView('library');
    setPdfDoc(null);
    setOpeningDocument(null);
    setContentVisible(false);
    setFolderSetting({ color: 'blue', enabled: true });
  }

  // Is the document open right now saved to the Library? (It's always in the
  // loaded list — the open document is the most recent, and the list always
  // includes the 3 most recent.)
  const currentDocInLibrary = !!library.find((d) => d.file_hash === documentHash)?.in_library;

  return (
    <div style={{ height: '100%' }}>
      {view === 'library' && (
        <HomeView
          library={library}
          onPickPdf={handlePickPdf}
          onOpenDoc={openFromLibrary}
          onToggleLibrary={toggleLibraryFromHome}
          onSetCover={setCoverForDoc}
          onRemoveCover={removeCoverForDoc}
        />
      )}

      {view === 'reader' && (
        <>
          {openingDocument && (
            <FolderOpenAnimation
              title={openingDocument.title}
              onRevealStart={handleAnimationRevealStart}
              onComplete={handleAnimationComplete}
            />
          )}

          {closingDocument && (
            <FolderCloseAnimation onComplete={finishBackToLibrary} />
          )}

          <Toolbar
            visible={!readingMode}
            onBackToLibrary={backToLibrary}
            onPickTabColor={setPendingTabColor}
            paperclip={paperclip}
            onTogglePaperclip={togglePaperclip}
            bookmark={bookmark}
            bookmarkImages={bookmarkImages}
            onSelectBookmark={selectBookmark}
            onUploadBookmarkImage={uploadNewBookmarkImage}
            onJumpToBookmark={jumpToBookmark}
            onRemoveBookmark={removeBookmark}
            onChooseSticker={chooseSticker}
            onUploadStickerImage={uploadNewStickerImage}
            onActivateHighlight={() => setHighlightMode(true)}
            spreadMode={spreadMode}
            onToggleSpreadMode={() => setSpreadMode(!spreadMode)}
            selectedHighlightColor={selectedHighlightColor}
            onSelectHighlightColor={setSelectedHighlightColor}
            folderSetting={folderSetting}
            onChangeFolderColor={changeFolderColor}
            onToggleFolderEnabled={toggleFolderEnabled}
            inLibrary={currentDocInLibrary}
            onToggleLibrary={() => setDocumentInLibrary(documentHash, !currentDocInLibrary)}
            notesOpen={notesOpen}
            hasNotes={notesContent.trim().length > 0}
            onToggleNotes={() => setNotesOpen((v) => !v)}
            pendingTabColor={pendingTabColor}
            highlightArmed={highlightMode}
            stickerArmed={!!pendingSticker}
          />

          <ReaderView
            folderFrameRef={folderFrameRef}
            paperStackRef={paperStackRef}
            canvasRef={canvasRef}
            canvasRef2={canvasRef2}
            textLayerRef={textLayerRef}
            pageNum={pageNum}
            numPages={pdfDoc ? pdfDoc.numPages : 0}
            tabs={tabs}
            onJumpToTab={jumpToTab}
            onRemoveTab={removeTab}
            onUpdateTabLabel={updateTabLabel}
            paperclip={paperclip}
            bookmark={bookmark}
            onJumpToBookmark={jumpToBookmark}
            highlights={highlights}
            onRemoveHighlight={removeHighlight}
            stickers={stickers}
            onRemoveSticker={removeSticker}
            pendingSticker={pendingSticker}
            pendingTabColor={pendingTabColor}
            onPlaceTab={placeTab}
            onPageClick={handlePageClick}
            highlightMode={highlightMode}
            onApplyHighlight={applySelectedHighlight}
            spreadMode={spreadMode}
            readingMode={readingMode}
            onToggleReadingMode={toggleReadingMode}
            onWheel={handleWheel}
            contentVisible={contentVisible}
            folderSetting={folderSetting}
            zoomLevel={userZoom}
            selectedHighlightColor={selectedHighlightColor}
          />

          {notesOpen && (
            <NotesPanel
              value={notesContent}
              status={notesStatus}
              onChange={handleNotesChange}
              onClose={() => setNotesOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
