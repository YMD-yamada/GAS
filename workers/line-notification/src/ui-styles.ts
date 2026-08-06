export const UI_STYLES = `
    :root {
      --accent: #0d6efd;
      --accent-soft: #e7f0ff;
      --send-green: #198754;
      --send-green-hover: #157347;
      --ink: #1f2937;
      --muted: #6b7280;
      --line: #e5e7eb;
      --card: #ffffff;
      --page: #f3f4f6;
    }
    * { box-sizing: border-box; }
    body {
      min-height: 100vh;
      margin: 0;
      color: var(--ink);
      background: var(--page);
      padding-bottom: 6.5rem;
      font-family: "Hiragino Sans", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif;
    }
    .app-shell {
      max-width: 28rem;
      margin: 0 auto;
      padding: 1rem 1rem 0;
    }
    .app-title {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 800;
      text-align: center;
      letter-spacing: 0.02em;
    }
    .app-sub {
      margin: 0.35rem 0 1rem;
      text-align: center;
      color: var(--muted);
      font-size: 0.85rem;
      line-height: 1.45;
    }
    .section {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 1rem;
      padding: 0.9rem 0.85rem 1rem;
      margin-bottom: 0.75rem;
    }
    .section-label {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;
      margin: 0 0 0.65rem;
      font-size: 0.95rem;
      font-weight: 700;
    }
    .step-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.35rem;
      height: 1.35rem;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: 0.75rem;
      font-weight: 800;
      flex-shrink: 0;
    }
    .section-hint {
      margin: -0.25rem 0 0.65rem;
      color: var(--muted);
      font-size: 0.78rem;
    }
    .chip-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
    }
    .chip-grid.three {
      grid-template-columns: 1fr 1fr 1fr;
    }
    .chip-grid.five {
      grid-template-columns: 1fr 1fr;
    }
    .chip {
      appearance: none;
      border: 2px solid var(--line);
      background: #f9fafb;
      color: var(--ink);
      border-radius: 0.85rem;
      min-height: 3rem;
      padding: 0.55rem 0.5rem;
      font-size: 0.92rem;
      font-weight: 700;
      line-height: 1.2;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.12s, background 0.12s, color 0.12s, transform 0.08s;
    }
    .chip:active { transform: scale(0.98); }
    .chip.active {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: #084298;
      box-shadow: inset 0 0 0 1px rgba(13,110,253,0.15);
    }
    .chip.wide { grid-column: 1 / -1; }
    .chip-sub {
      display: block;
      margin-top: 0.15rem;
      font-size: 0.72rem;
      font-weight: 500;
      opacity: 0.75;
    }
    .segment-wrap {
      display: flex;
      border-radius: 0.85rem;
      overflow: hidden;
      border: 2px solid var(--line);
      background: #fff;
    }
    .segment-wrap input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
    .segment-wrap label {
      flex: 1;
      margin: 0;
      padding: 0.85rem 0.35rem;
      text-align: center;
      font-weight: 700;
      font-size: 0.86rem;
      cursor: pointer;
      border-right: 1px solid var(--line);
      background: #f9fafb;
      color: #4b5563;
    }
    .segment-wrap label:last-child { border-right: none; }
    .segment-wrap input:checked + label {
      background: var(--accent);
      color: #fff;
    }
    .field-label {
      display: block;
      margin: 0 0 0.35rem;
      font-size: 0.82rem;
      font-weight: 700;
      color: #374151;
    }
    .form-select, .form-control {
      border-radius: 0.75rem !important;
      border: 1.5px solid var(--line) !important;
      min-height: 2.75rem;
      font-size: 1rem !important;
    }
    .preview-wrap {
      margin-bottom: 0.75rem;
    }
    .preview-caption {
      margin: 0 0 0.4rem;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--muted);
      text-align: center;
    }
    .preview-stage {
      background: #e9eef2;
      border-radius: 1rem;
      padding: 0.85rem 0.75rem 1rem;
      border: 1px solid #d5dde3;
    }
    .preview-stage-label {
      margin: 0 0 0.55rem;
      font-size: 0.72rem;
      font-weight: 700;
      color: #6b7c86;
      text-align: center;
    }
    #preview {
      min-height: 4.5rem;
    }
    .mock-text {
      background: #06c755;
      color: #fff;
      border-radius: 1rem 1rem 1rem 0.25rem;
      padding: 0.85rem 1rem;
      white-space: pre-wrap;
      font-size: 0.92rem;
      font-weight: 600;
      line-height: 1.55;
      box-shadow: 0 0.35rem 1rem rgba(6, 199, 85, 0.22);
    }
    .mock-center {
      background: #fff;
      border-radius: 1rem;
      padding: 1rem 0.9rem;
      text-align: center;
      box-shadow: 0 0.4rem 1rem rgba(0,0,0,0.08);
      border: 1px solid #e8ecf0;
    }
    .mock-center .t0 {
      font-weight: 800;
      font-size: 0.95rem;
      color: #111;
      margin-bottom: 0.55rem;
    }
    .mock-center .t {
      font-size: 0.85rem;
      color: #333;
      margin-top: 0.4rem;
    }
    .mock-header {
      background: #fff;
      border-radius: 1rem;
      overflow: hidden;
      box-shadow: 0 0.4rem 1rem rgba(0,0,0,0.08);
      border: 1px solid #e8ecf0;
    }
    .mock-header .hd {
      background: #06c755;
      color: #fff;
      font-weight: 800;
      text-align: center;
      padding: 0.75rem 0.85rem;
      font-size: 0.92rem;
    }
    .mock-header .bd {
      padding: 0.85rem 1rem;
      font-size: 0.85rem;
      color: #222;
      line-height: 1.55;
    }
    .mock-header .bd div + div { margin-top: 0.4rem; }
    .mock-soft {
      background: #fff8f0;
      border-radius: 1rem;
      padding: 1rem 0.95rem;
      border: 1px solid #f0e0cc;
      box-shadow: 0 0.35rem 0.9rem rgba(166, 124, 82, 0.12);
    }
    .mock-soft .tag {
      font-size: 0.72rem;
      font-weight: 800;
      color: #a67c52;
      margin-bottom: 0.35rem;
    }
    .mock-soft .t0 {
      font-weight: 800;
      color: #3d2c1e;
      font-size: 0.95rem;
      margin-bottom: 0.45rem;
    }
    .mock-soft .t { font-size: 0.85rem; color: #5c4a3a; margin-top: 0.35rem; }
    .mock-list {
      background: #fff;
      border-radius: 1rem;
      padding: 0.85rem 0.95rem;
      border: 1px solid #e8ecf0;
      box-shadow: 0 0.4rem 1rem rgba(0,0,0,0.08);
    }
    .mock-list .t0 {
      font-weight: 800;
      font-size: 0.95rem;
      color: #111;
      margin-bottom: 0.55rem;
      padding-bottom: 0.55rem;
      border-bottom: 1px solid #e8ecf0;
    }
    .mock-list .row {
      display: flex;
      gap: 0.55rem;
      align-items: baseline;
      margin-top: 0.45rem;
      font-size: 0.85rem;
    }
    .mock-list .k {
      flex: 0 0 2.4rem;
      color: #06c755;
      font-weight: 800;
      font-size: 0.75rem;
    }
    .mock-list .v { color: #333; flex: 1; }
    .mock-mosaic {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.45rem;
    }
    .mock-mosaic .cell {
      background: #fff;
      border-radius: 0.65rem;
      border: 1px solid #dde3e8;
      padding: 0.45rem;
      min-height: 4.2rem;
    }
    .mock-mosaic .cell-label {
      font-size: 0.68rem;
      font-weight: 800;
      color: #6b7c86;
      margin-bottom: 0.3rem;
      text-align: center;
    }
    .mock-mosaic .mini-text {
      background: #06c755;
      color: #fff;
      border-radius: 0.45rem;
      padding: 0.35rem;
      font-size: 0.62rem;
      line-height: 1.35;
      white-space: pre-wrap;
    }
    .mock-mosaic .mini-center {
      background: #fff;
      border: 1px solid #eee;
      border-radius: 0.4rem;
      padding: 0.3rem;
      text-align: center;
      font-size: 0.58rem;
      line-height: 1.3;
      color: #222;
    }
    .mock-mosaic .mini-header .mh {
      background: #06c755;
      color: #fff;
      font-size: 0.58rem;
      font-weight: 800;
      text-align: center;
      padding: 0.25rem;
      border-radius: 0.35rem 0.35rem 0 0;
    }
    .mock-mosaic .mini-header .mb {
      background: #fff;
      border: 1px solid #eee;
      border-top: 0;
      font-size: 0.55rem;
      padding: 0.3rem;
      line-height: 1.3;
      border-radius: 0 0 0.35rem 0.35rem;
    }
    .mock-mosaic .mini-soft {
      background: #fff8f0;
      border-radius: 0.4rem;
      padding: 0.3rem;
      font-size: 0.55rem;
      line-height: 1.3;
      color: #5c4a3a;
    }
    .mock-mosaic .mini-list {
      font-size: 0.55rem;
      line-height: 1.35;
      color: #333;
    }
    .mock-mosaic .mini-list b { color: #06c755; }
    .send-bar {
      position: fixed;
      left: 0; right: 0; bottom: 0;
      padding: 0.7rem 1rem calc(0.7rem + env(safe-area-inset-bottom));
      background: rgba(255,255,255,0.94);
      backdrop-filter: blur(10px);
      border-top: 1px solid rgba(0,0,0,0.06);
      z-index: 1000;
    }
    .btn-send {
      min-height: 3.4rem;
      font-size: 1.08rem;
      font-weight: 800;
      background: var(--send-green);
      border: none;
      color: #fff;
      border-radius: 0.9rem;
    }
    .btn-send:hover:not(:disabled),
    .btn-send:focus:not(:disabled) {
      background: var(--send-green-hover);
      color: #fff;
    }
    .btn-send:disabled {
      opacity: 0.7;
    }
    .footer-links {
      text-align: center;
      margin: 0.25rem 0 0.5rem;
      font-size: 0.78rem;
    }
    .footer-links a { color: var(--muted); text-decoration: none; }
    .toast-container { z-index: 1100; }
    .chip-group-label {
      margin: 0.15rem 0 0.4rem;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--muted);
      letter-spacing: 0.02em;
    }
    .chip-group-label + .chip-grid { margin-bottom: 0.65rem; }
    .chip-divider {
      margin: 0.35rem 0 0.55rem;
      border: 0;
      border-top: 1px dashed var(--line);
    }
    .inline-panel {
      margin-top: 0.75rem;
      padding: 0.85rem 0.75rem;
      border-radius: 0.85rem;
      background: #f0f7ff;
      border: 1.5px solid #bfdbfe;
    }
    .inline-panel-title {
      margin: 0 0 0.55rem;
      font-size: 0.88rem;
      font-weight: 800;
      color: #1e40af;
    }
    .inline-panel .field-label { margin-top: 0.65rem; }
    .inline-panel .field-label:first-of-type { margin-top: 0; }
    .section.is-schedule-mode {
      border-color: #93c5fd;
      box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.08);
    }
`.trim();
