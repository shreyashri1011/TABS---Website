import React, { useRef } from 'react';

// A horizontally-scrolling row of swatch buttons with ‹ › arrows, used by the
// tab, paperclip and folder color pickers so every provided color asset is
// reachable, not just the first 3-4 that fit in the toolbar popover.
export default function ColorCarousel({ items, isSelected, onPick, renderSwatch }) {
  const trackRef = useRef(null);

  function scrollByAmount(dir) {
    const track = trackRef.current;
    if (!track) return;
    const step = Math.max(track.clientWidth * 0.7, 90);
    track.scrollBy({ left: dir * step, behavior: 'smooth' });
  }

  if (!items || items.length === 0) return null;

  return (
    <div className="color-carousel">
      {items.length > 3 && (
        <button
          type="button"
          className="color-carousel-arrow color-carousel-arrow--prev"
          onClick={() => scrollByAmount(-1)}
          aria-label="Show previous colors"
        >
          ‹
        </button>
      )}
      <div className="color-carousel-track" ref={trackRef}>
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`color-carousel-swatch ${isSelected(item) ? 'selected' : ''}`}
            onClick={() => onPick(item)}
            title={item.label}
          >
            {renderSwatch(item)}
          </button>
        ))}
      </div>
      {items.length > 3 && (
        <button
          type="button"
          className="color-carousel-arrow color-carousel-arrow--next"
          onClick={() => scrollByAmount(1)}
          aria-label="Show more colors"
        >
          ›
        </button>
      )}
    </div>
  );
}
