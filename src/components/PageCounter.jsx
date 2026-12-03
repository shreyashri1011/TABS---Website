import React from 'react';

export default function PageCounter({ pageNum, numPages }) {
  return (
    <div className="page-counter-widget-outside">
      <div className="page-counter-box-outside">
        <div style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.8 }}>Page No.</div>
        <div className="num">{pageNum}</div>
      </div>
      <div className="page-counter-box-outside">
        <div style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.8 }}>Of</div>
        <div className="num">{numPages || '-'}</div>
      </div>
    </div>
  );
}
