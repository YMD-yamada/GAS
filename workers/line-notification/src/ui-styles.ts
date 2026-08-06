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
      padding-bottom: calc(12.5rem + env(safe-area-inset-bottom));
      font-family: "Hiragino Sans", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif;
    }
    .layout {
      max-width: 28rem;
      margin: 0 auto;
    }
    .app-shell, .form-column {
      max-width: none;
      margin: 0;
      padding: 0.85rem 1rem 0;
    }
    .app-title {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 800;
      text-align: center;
      letter-spacing: 0.02em;
    }
    .app-sub {
      margin: 0.25rem 0 0.75rem;
      text-align: center;
      color: var(--muted);
      font-size: 0.8rem;
      line-height: 1.4;
    }
    .section {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 1rem;
      padding: 0.75rem 0.75rem 0.85rem;
      margin-bottom: 0.6rem;
    }
    .section-label {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;
      margin: 0 0 0.5rem;
      font-size: 0.92rem;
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
      margin: -0.2rem 0 0.5rem;
      color: var(--muted);
      font-size: 0.76rem;
    }
    .chip-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.45rem;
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
      min-height: 2.85rem;
      padding: 0.5rem 0.45rem;
      font-size: 0.9rem;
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
      padding: 0.75rem 0.35rem;
      text-align: center;
      font-weight: 700;
      font-size: 0.84rem;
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
      margin-bottom: 0.55rem;
    }
    .preview-caption {
      margin: 0 0 0.3rem;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--muted);
      text-align: center;
    }
    .preview-stage {
      background: #e9eef2;
      border-radius: 0.85rem;
      padding: 0.55rem 0.55rem 0.65rem;
      border: 1px solid #d5dde3;
    }
    .preview-stage-label {
      margin: 0 0 0.4rem;
      font-size: 0.68rem;
      font-weight: 700;
      color: #6b7c86;
      text-align: center;
    }
    #preview { min-height: 3.2rem; }
    .mock-text {
      background: #06c755;
      color: #fff;
      border-radius: 0.85rem 0.85rem 0.85rem 0.2rem;
      padding: 0.65rem 0.8rem;
      white-space: pre-wrap;
      font-size: 0.84rem;
      font-weight: 600;
      line-height: 1.45;
      box-shadow: 0 0.25rem 0.8rem rgba(6, 199, 85, 0.2);
    }
    .mock-center {
      background: #fff;
      border-radius: 0.85rem;
      padding: 0.7rem;
      text-align: center;
      box-shadow: 0 0.25rem 0.8rem rgba(0,0,0,0.07);
      border: 1px solid #e8ecf0;
    }
    .mock-center .t0 {
      font-weight: 800;
      font-size: 0.88rem;
      color: #111;
      margin-bottom: 0.35rem;
    }
    .mock-center .t {
      font-size: 0.78rem;
      color: #333;
      margin-top: 0.28rem;
    }
    .mock-header {
      background: #fff;
      border-radius: 0.85rem;
      overflow: hidden;
      box-shadow: 0 0.25rem 0.8rem rgba(0,0,0,0.07);
      border: 1px solid #e8ecf0;
    }
    .mock-header .hd {
      background: #06c755;
      color: #fff;
      font-weight: 800;
      text-align: center;
      padding: 0.55rem 0.7rem;
      font-size: 0.84rem;
    }
    .mock-header .bd {
      padding: 0.65rem 0.8rem;
      font-size: 0.78rem;
      color: #222;
      line-height: 1.45;
    }
    .mock-header .bd div + div { margin-top: 0.28rem; }
    .mock-soft {
      background: #fff8f0;
      border-radius: 0.85rem;
      padding: 0.7rem 0.75rem;
      border: 1px solid #f0e0cc;
      box-shadow: 0 0.25rem 0.75rem rgba(166, 124, 82, 0.1);
    }
    .mock-soft .tag {
      font-size: 0.66rem;
      font-weight: 800;
      color: #a67c52;
      margin-bottom: 0.25rem;
    }
    .mock-soft .t0 {
      font-weight: 800;
      color: #3d2c1e;
      font-size: 0.88rem;
      margin-bottom: 0.3rem;
    }
    .mock-soft .t { font-size: 0.78rem; color: #5c4a3a; margin-top: 0.25rem; }
    .mock-list {
      background: #fff;
      border-radius: 0.85rem;
      padding: 0.65rem 0.75rem;
      border: 1px solid #e8ecf0;
      box-shadow: 0 0.25rem 0.8rem rgba(0,0,0,0.07);
    }
    .mock-list .t0 {
      font-weight: 800;
      font-size: 0.88rem;
      color: #111;
      margin-bottom: 0.4rem;
      padding-bottom: 0.4rem;
      border-bottom: 1px solid #e8ecf0;
    }
    .mock-list .row {
      display: flex;
      gap: 0.45rem;
      align-items: baseline;
      margin-top: 0.3rem;
      font-size: 0.78rem;
    }
    .mock-list .k {
      flex: 0 0 2.2rem;
      color: #06c755;
      font-weight: 800;
      font-size: 0.7rem;
    }
    .mock-list .v { color: #333; flex: 1; }
    .mock-mosaic {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.35rem;
    }
    .mock-mosaic .cell {
      background: #fff;
      border-radius: 0.55rem;
      border: 1px solid #dde3e8;
      padding: 0.35rem;
      min-height: 3.2rem;
    }
    .mock-mosaic .cell-label {
      font-size: 0.62rem;
      font-weight: 800;
      color: #6b7c86;
      margin-bottom: 0.2rem;
      text-align: center;
    }
    .mock-mosaic .mini-text {
      background: #06c755;
      color: #fff;
      border-radius: 0.4rem;
      padding: 0.28rem;
      font-size: 0.56rem;
      line-height: 1.3;
      white-space: pre-wrap;
    }
    .mock-mosaic .mini-center {
      background: #fff;
      border: 1px solid #eee;
      border-radius: 0.35rem;
      padding: 0.25rem;
      text-align: center;
      font-size: 0.54rem;
      line-height: 1.25;
      color: #222;
    }
    .mock-mosaic .mini-header .mh {
      background: #06c755;
      color: #fff;
      font-size: 0.54rem;
      font-weight: 800;
      text-align: center;
      padding: 0.2rem;
      border-radius: 0.3rem 0.3rem 0 0;
    }
    .mock-mosaic .mini-header .mb {
      background: #fff;
      border: 1px solid #eee;
      border-top: 0;
      font-size: 0.52rem;
      padding: 0.25rem;
      line-height: 1.25;
      border-radius: 0 0 0.3rem 0.3rem;
    }
    .mock-mosaic .mini-soft {
      background: #fff8f0;
      border-radius: 0.35rem;
      padding: 0.25rem;
      font-size: 0.52rem;
      line-height: 1.25;
      color: #5c4a3a;
    }
    .mock-mosaic .mini-night {
      background: #1a1f2c;
      color: #c5cedc;
      border-radius: 0.35rem;
      padding: 0.25rem;
      font-size: 0.52rem;
      line-height: 1.25;
    }
    .mock-mosaic .mini-list {
      font-size: 0.52rem;
      line-height: 1.35;
      color: #333;
    }
    .mock-mosaic .mini-list b { color: #06c755; }
    .mock-night {
      background: #1a1f2c;
      border-radius: 0.85rem;
      padding: 0.7rem 0.75rem;
      box-shadow: 0 0.25rem 0.8rem rgba(0,0,0,0.2);
    }
    .mock-night .tag {
      font-size: 0.66rem;
      font-weight: 800;
      color: #8b9bb4;
      margin-bottom: 0.25rem;
    }
    .mock-night .t0 {
      font-weight: 800;
      color: #f3f6fb;
      font-size: 0.88rem;
      margin-bottom: 0.3rem;
    }
    .mock-night .t { font-size: 0.78rem; color: #c5cedc; margin-top: 0.25rem; }
    .mock-split {
      background: #fff;
      border-radius: 0.85rem;
      padding: 0.65rem 0.7rem;
      border: 1px solid #e8ecf0;
      box-shadow: 0 0.25rem 0.8rem rgba(0,0,0,0.07);
    }
    .mock-split .t0 {
      font-weight: 800;
      font-size: 0.88rem;
      text-align: center;
      margin-bottom: 0.5rem;
      color: #111;
    }
    .mock-split .cols {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.4rem;
    }
    .mock-split .col {
      border-radius: 0.55rem;
      padding: 0.45rem 0.35rem;
      text-align: center;
    }
    .mock-split .col.arrive { background: #e8f8ee; }
    .mock-split .col.dinner { background: #fff4e8; }
    .mock-split .k {
      display: block;
      font-size: 0.66rem;
      font-weight: 800;
      margin-bottom: 0.2rem;
    }
    .mock-split .arrive .k { color: #06c755; }
    .mock-split .dinner .k { color: #c47a2c; }
    .mock-split .v {
      display: block;
      font-size: 0.72rem;
      font-weight: 700;
      color: #1f2937;
      line-height: 1.3;
    }
    .mock-badge {
      display: flex;
      background: #fff;
      border-radius: 0.85rem;
      overflow: hidden;
      border: 1px solid #e8ecf0;
      box-shadow: 0 0.25rem 0.8rem rgba(0,0,0,0.07);
    }
    .mock-badge .bar {
      width: 0.4rem;
      background: #0d6efd;
      flex-shrink: 0;
    }
    .mock-badge .body { padding: 0.65rem 0.75rem; flex: 1; }
    .mock-badge .pill {
      display: inline-block;
      background: #0d6efd;
      color: #fff;
      font-size: 0.62rem;
      font-weight: 800;
      padding: 0.12rem 0.4rem;
      border-radius: 999px;
      margin-bottom: 0.35rem;
    }
    .mock-badge .t0 {
      font-weight: 800;
      font-size: 0.88rem;
      color: #111;
      margin-bottom: 0.25rem;
    }
    .mock-badge .t { font-size: 0.78rem; color: #374151; margin-top: 0.2rem; }
    .send-dock {
      position: fixed;
      left: 0; right: 0; bottom: 0;
      z-index: 1000;
      margin: 0 auto;
      max-width: 28rem;
      padding: 0.55rem 0.85rem calc(0.55rem + env(safe-area-inset-bottom));
      background: rgba(255,255,255,0.97);
      backdrop-filter: blur(10px);
      border-top: 1px solid rgba(0,0,0,0.08);
      box-shadow: 0 -0.4rem 1.2rem rgba(0,0,0,0.06);
    }
    .btn-send {
      min-height: 3.1rem;
      font-size: 1.05rem;
      font-weight: 800;
      background: var(--send-green);
      border: none;
      color: #fff;
      border-radius: 0.85rem;
    }
    .btn-send:hover:not(:disabled),
    .btn-send:focus:not(:disabled) {
      background: var(--send-green-hover);
      color: #fff;
    }
    .btn-send:disabled { opacity: 0.7; }
    .toast-above-dock {
      bottom: calc(13rem + env(safe-area-inset-bottom)) !important;
    }
    .footer-links {
      text-align: center;
      margin: 0.15rem 0 0.35rem;
      font-size: 0.74rem;
    }
    .footer-links a { color: var(--muted); text-decoration: none; }
    .toast-container { z-index: 1100; }
    .chip-group-label {
      margin: 0.1rem 0 0.3rem;
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--muted);
      letter-spacing: 0.02em;
    }
    .chip-group-label + .chip-grid { margin-bottom: 0.5rem; }
    .chip-divider {
      margin: 0.25rem 0 0.45rem;
      border: 0;
      border-top: 1px dashed var(--line);
    }
    .inline-panel {
      margin-top: 0.6rem;
      padding: 0.7rem 0.65rem;
      border-radius: 0.85rem;
      background: #f0f7ff;
      border: 1.5px solid #bfdbfe;
    }
    .inline-panel-title {
      margin: 0 0 0.45rem;
      font-size: 0.84rem;
      font-weight: 800;
      color: #1e40af;
    }
    .inline-panel .field-label { margin-top: 0.55rem; }
    .inline-panel .field-label:first-of-type { margin-top: 0; }
    .section.is-schedule-mode {
      border-color: #93c5fd;
      box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.08);
    }

    @media (min-width: 960px) {
      body {
        height: 100dvh;
        overflow: hidden;
        padding-bottom: 0;
      }
      .layout {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(17.5rem, 21rem);
        gap: 0.85rem;
        align-items: stretch;
        max-width: 58rem;
        height: 100dvh;
        margin: 0 auto;
        padding: 0.85rem 1rem;
        box-sizing: border-box;
      }
      .form-column {
        overflow: auto;
        padding: 0 0.15rem 0.5rem 0;
        max-height: 100%;
      }
      .app-title { font-size: 1.05rem; text-align: left; }
      .app-sub { text-align: left; margin-bottom: 0.55rem; }
      .section {
        padding: 0.55rem 0.65rem 0.6rem;
        margin-bottom: 0.45rem;
        border-radius: 0.75rem;
      }
      .section-label { margin-bottom: 0.35rem; font-size: 0.86rem; }
      .section-hint { margin: -0.1rem 0 0.35rem; font-size: 0.7rem; }
      .chip {
        min-height: 2.3rem;
        padding: 0.3rem 0.35rem;
        font-size: 0.8rem;
        border-radius: 0.65rem;
      }
      .chip-grid { gap: 0.35rem; }
      .segment-wrap label {
        padding: 0.5rem 0.3rem;
        font-size: 0.78rem;
      }
      .send-dock {
        position: sticky;
        top: 0;
        align-self: start;
        max-width: none;
        width: 100%;
        left: auto; right: auto; bottom: auto;
        margin: 0;
        padding: 0.75rem;
        border: 1px solid var(--line);
        border-radius: 1rem;
        box-shadow: 0 0.35rem 1.2rem rgba(0,0,0,0.06);
        background: #fff;
        backdrop-filter: none;
      }
      .preview-caption,
      .preview-stage-label { text-align: left; }
      .toast-above-dock { bottom: 1.5rem !important; }
      .footer-links { margin-top: 0.35rem; }
    }

    @media (min-width: 960px) and (max-height: 820px) {
      .section { padding: 0.4rem 0.55rem 0.45rem; margin-bottom: 0.35rem; }
      .chip { min-height: 2.05rem; font-size: 0.76rem; }
      .app-sub { font-size: 0.72rem; }
      .mock-mosaic .cell { min-height: 2.5rem; }
      .btn-send { min-height: 2.85rem; font-size: 0.98rem; }
    }
`.trim();
