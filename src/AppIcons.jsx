export function AppIcon({ name, size = 16, filled = false }) {
  if (name === "drag") {
    return (
      <svg width="13" height="13" viewBox="0 0 28 28" fill="currentColor">
        <circle cx="11" cy="8" r="1.4" /><circle cx="17" cy="8" r="1.4" />
        <circle cx="11" cy="14" r="1.4" /><circle cx="17" cy="14" r="1.4" />
        <circle cx="11" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" />
      </svg>
    );
  }
  if (name === "template") {
    return (
      <svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="5" y="5" width="7" height="7" rx="1" />
        <rect x="16" y="5" width="7" height="7" rx="1" />
        <rect x="5" y="16" width="7" height="7" rx="1" />
        <path d="M19.5 16v7M16 19.5h7" />
      </svg>
    );
  }
  if (name === "pencil") {
    return (
      <svg width="16" height="16" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M17.5 6.5l4 4-11 11H6.5v-4l11-11z" />
      </svg>
    );
  }
  if (name === "bucket") {
    return (
      <svg width="16" height="16" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M12 5l9 9-7 7-9-9 7-7z" />
        <path d="M22 18c0 2-1.5 3.5-1.5 3.5S19 20 19 18a1.5 1.5 0 013 0z" />
      </svg>
    );
  }
  if (name === "lock") {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="7" y="13" width="14" height="9" rx="1.5" />
        <path d="M10 13V9a4 4 0 018 0v4" />
      </svg>
    );
  }
  if (name === "eye") {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 14s3.8-6.5 10-6.5S24 14 24 14s-3.8 6.5-10 6.5S4 14 4 14z" />
        <circle cx="14" cy="14" r="2.8" />
      </svg>
    );
  }
  if (name === "magnet") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 5v7a7 7 0 0 0 14 0V5" />
        <path d="M5 5h4v7a3 3 0 0 0 6 0V5h4" />
        <line x1="5" y1="9" x2="9" y2="9" />
        <line x1="15" y1="9" x2="19" y2="9" />
      </svg>
    );
  }
  if (name === "undo") {
    return (
      <svg width="15" height="15" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M9 11H5V7" />
        <path d="M5 11a9 9 0 111.5 9.5" />
      </svg>
    );
  }
  if (name === "redo") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 7v6h-6" />
        <path d="M3 17a9 9 0 0 1 15-6.7L21 13" />
      </svg>
    );
  }
  if (name === "trash") {
    return (
      <svg width="15" height="15" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <polyline points="6 8 22 8" />
        <path d="M10 8V5h8v3" />
        <path d="M8 8l1 14h10l1-14" />
      </svg>
    );
  }
  if (name === "star") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <polygon points="12 2.5 14.9 8.6 21.5 9.5 16.7 14.1 17.9 20.7 12 17.5 6.1 20.7 7.3 14.1 2.5 9.5 9.1 8.6" />
      </svg>
    );
  }
  if (name === "replay") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 19 2 12 11 5 11 19" />
        <polygon points="22 19 13 12 22 5 22 19" />
      </svg>
    );
  }
  if (name === "camera") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 6L10 4h4l1.5 2H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h3.5z" />
        <circle cx="12" cy="12.5" r="3.2" />
      </svg>
    );
  }
  if (name === "settings") {
    return (
      <svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
        <polygon points="14,4 22.5,9 22.5,19 14,24 5.5,19 5.5,9" />
        <circle cx="14" cy="14" r="3.2" />
      </svg>
    );
  }
  if (name === "clone") {
    return (
      <svg width="15" height="15" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="9" y="9" width="12" height="12" rx="1.5" />
        <path d="M7 19H6a1.5 1.5 0 01-1.5-1.5V6A1.5 1.5 0 016 4.5h11.5A1.5 1.5 0 0119 6v1" />
      </svg>
    );
  }
  if (name === "close") {
    return (
      <svg width="15" height="15" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <line x1="7" y1="7" x2="21" y2="21" />
        <line x1="21" y1="7" x2="7" y2="21" />
      </svg>
    );
  }
  if (name === "rename") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    );
  }
  if (name === "collapse") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    );
  }
  if (name === "logo") {
    return (
      <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id="nllg" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="24" height="24" rx="7" fill="url(#nllg)" />
        <path d="M7.5 19.5L11.5 11.5L16 16.5L20.5 8.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7.5" cy="19.5" r="2.1" fill="#1d4ed8" stroke="#ffffff" strokeWidth="1.3" />
        <circle cx="11.5" cy="11.5" r="2" fill="#1d4ed8" stroke="#ffffff" strokeWidth="1.3" />
        <circle cx="16" cy="16.5" r="2" fill="#1d4ed8" stroke="#ffffff" strokeWidth="1.3" />
        <circle cx="20.5" cy="8.5" r="2.1" fill="#1d4ed8" stroke="#ffffff" strokeWidth="1.3" />
      </svg>
    );
  }
  if (name === "sliders") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
        <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
        <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
        <line x1="2" y1="14" x2="6" y2="14" /><line x1="10" y1="8" x2="14" y2="8" /><line x1="18" y1="16" x2="22" y2="16" />
      </svg>
    );
  }
  if (name === "keyboard") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
      </svg>
    );
  }
  if (name === "sync") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
        <path d="M16 16h5v5" />
      </svg>
    );
  }
  if (name === "cursor") {
    return (
      <svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5">
        <line x1="14" y1="4" x2="14" y2="11" />
        <line x1="14" y1="17" x2="14" y2="24" />
        <line x1="4" y1="14" x2="11" y2="14" />
        <line x1="17" y1="14" x2="24" y2="14" />
        <circle cx="14" cy="14" r="1.4" fill="currentColor" />
      </svg>
    );
  }
  return null;
}

export function ToolSvg({ id }) {
  return (
    <svg width="17" height="17" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {id === "trend" && (
        <>
          <line x1="8.4" y1="19.6" x2="19.6" y2="8.4" />
          <circle cx="7" cy="21" r="2" fill="#181a20" />
          <circle cx="21" cy="7" r="2" fill="#181a20" />
        </>
      )}
      {id === "ray" && (
        <>
          <circle cx="7" cy="21" r="2" fill="#181a20" />
          <line x1="8.5" y1="19.5" x2="22" y2="6" />
          <circle cx="14.5" cy="13.5" r="2" fill="#181a20" />
        </>
      )}
      {id === "hline" && (
        <>
          <line x1="4" y1="14" x2="12" y2="14" />
          <line x1="16" y1="14" x2="24" y2="14" />
          <circle cx="14" cy="14" r="2" fill="#181a20" />
        </>
      )}
      {id === "vline" && (
        <>
          <line x1="14" y1="4" x2="14" y2="12" />
          <line x1="14" y1="16" x2="14" y2="24" />
          <circle cx="14" cy="14" r="2" fill="#181a20" />
        </>
      )}
      {id === "liq" && (
        <>
          <polyline points="5 18 5 10 22 10" />
          <circle cx="5" cy="18" r="1.8" fill="#181a20" />
          <circle cx="22" cy="10" r="1.8" fill="#181a20" />
        </>
      )}
      {id === "channel" && (
        <>
          <line x1="8" y1="16" x2="19" y2="6" />
          <line x1="9" y1="22" x2="20" y2="12" />
          <circle cx="6.5" cy="17.5" r="1.8" fill="#181a20" />
          <circle cx="20.5" cy="5" r="1.8" fill="#181a20" />
          <circle cx="12.5" cy="19" r="1.8" fill="#181a20" />
        </>
      )}
      {id === "rect" && (
        <>
          <rect x="6.5" y="7.5" width="15" height="13" />
          <circle cx="6.5" cy="7.5" r="2" fill="#181a20" />
          <circle cx="21.5" cy="7.5" r="2" fill="#181a20" />
          <circle cx="6.5" cy="20.5" r="2" fill="#181a20" />
          <circle cx="21.5" cy="20.5" r="2" fill="#181a20" />
        </>
      )}
      {id === "circle" && (
        <>
          <ellipse cx="14" cy="14" rx="9" ry="5.5" />
          <circle cx="5" cy="14" r="1.8" fill="#181a20" />
          <circle cx="23" cy="14" r="1.8" fill="#181a20" />
        </>
      )}
      {id === "fib" && (
        <>
          <line x1="5" y1="7.5" x2="18.5" y2="7.5" />
          <line x1="22" y1="7.5" x2="23.5" y2="7.5" />
          <circle cx="20.2" cy="7.5" r="1.8" fill="#181a20" />
          <line x1="5" y1="12" x2="23.5" y2="12" />
          <line x1="5" y1="16.5" x2="23.5" y2="16.5" />
          <line x1="5" y1="21" x2="7.2" y2="21" />
          <line x1="10.8" y1="21" x2="23.5" y2="21" />
          <circle cx="9" cy="21" r="1.8" fill="#181a20" />
        </>
      )}
      {id === "long" && (
        <>
          <line x1="5.5" y1="7" x2="22.5" y2="7" />
          <line x1="5.5" y1="14" x2="22.5" y2="14" />
          <line x1="5.5" y1="21" x2="22.5" y2="21" />
          <circle cx="5.5" cy="7" r="1.8" fill="#181a20" />
          <circle cx="5.5" cy="21" r="1.8" fill="#181a20" />
          <path d="M12.5 10.5v5.5h3" strokeWidth="1.4" />
        </>
      )}
      {id === "short" && (
        <>
          <line x1="5.5" y1="7" x2="22.5" y2="7" />
          <line x1="5.5" y1="14" x2="22.5" y2="14" />
          <line x1="5.5" y1="21" x2="22.5" y2="21" />
          <circle cx="5.5" cy="7" r="1.8" fill="#181a20" />
          <circle cx="5.5" cy="21" r="1.8" fill="#181a20" />
          <path d="M15.5 11.2c0-.7-.7-1-1.5-1s-1.5.4-1.5 1c0 1.4 3 1.1 3 2.6 0 .7-.7 1.2-1.5 1.2s-1.5-.4-1.5-1.1" strokeWidth="1.3" />
        </>
      )}
      {id === "measure" && (
        <>
          <line x1="14" y1="5" x2="14" y2="23" />
          <polyline points="10.5 8.5 14 5 17.5 8.5" />
          <polyline points="10.5 19.5 14 23 17.5 19.5" />
        </>
      )}
      {id === "text" && <path d="M8 7h12M14 7v14M10.5 21h7" />}
      {id === "eraser" && <path d="M7 20.5h14M6.5 15.5l7-7 6 6-5 5H9l-2.5-4z" />}
    </svg>
  );
}
