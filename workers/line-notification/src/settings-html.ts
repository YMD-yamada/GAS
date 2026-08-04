export const SETTINGS_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>到着パターンの設定 — おかえり連絡</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    body { background: #f5f8f6; color: #14201a; }
    .shell { max-width: 640px; margin: 0 auto; padding: 1.25rem 1rem 3rem; }
    h1 { font-size: 1.35rem; font-weight: 800; margin: 0 0 0.35rem; }
    .sub { color: #5b6b63; font-size: 0.92rem; margin-bottom: 1rem; }
    .row-item {
      display: grid; grid-template-columns: 1fr 1fr auto;
      gap: 0.45rem; margin-bottom: 0.45rem; align-items: center;
    }
    .row-item input {
      border: 1.5px solid #d7e0db; border-radius: 0.55rem;
      padding: 0.55rem 0.65rem; font-size: 0.92rem;
    }
    .preset { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.9rem; }
    .msg { min-height: 1.4rem; font-size: 0.88rem; margin-top: 0.6rem; }
    .msg.ok { color: #1a7f4b; }
    .msg.err { color: #a11f2c; }
  </style>
</head>
<body>
  <div class="shell">
    <h1>到着パターンの設定</h1>
    <p class="sub">送信画面の「家に着く時間」チップを、自分の生活リズムに合わせて変更できます（最大12件）。</p>

    <p class="small fw-semibold mb-1">プリセット</p>
    <div class="preset" id="presets"></div>

    <p class="small fw-semibold mb-1">パターン一覧（左: メモ、右: 到着の表示）</p>
    <div id="list"></div>
    <button type="button" class="btn btn-outline-secondary btn-sm mt-1" id="btnAdd">行を追加</button>

    <div class="d-grid gap-2 mt-3">
      <button type="button" class="btn btn-success" id="btnSave">保存する</button>
      <a class="btn btn-outline-primary" href="/">送信画面に戻る</a>
    </div>
    <p class="msg" id="msg"></p>
  </div>
  <script>
    var listEl = document.getElementById('list');
    var msg = document.getElementById('msg');
    var patterns = [];

    function setMsg(text, ok) {
      msg.textContent = text || '';
      msg.className = 'msg ' + (ok ? 'ok' : text ? 'err' : '');
    }

    function renderList() {
      listEl.innerHTML = '';
      patterns.forEach(function (p, i) {
        var row = document.createElement('div');
        row.className = 'row-item';
        row.innerHTML =
          '<input data-k="label" data-i="' + i + '" value="' + escapeAttr(p.label) + '" placeholder="例: 18時終了" />' +
          '<input data-k="arrival" data-i="' + i + '" value="' + escapeAttr(p.arrival) + '" placeholder="例: 19:30前" />' +
          '<button type="button" class="btn btn-sm btn-outline-danger" data-del="' + i + '">削除</button>';
        listEl.appendChild(row);
      });
      listEl.querySelectorAll('input').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var i = Number(inp.getAttribute('data-i'));
          var k = inp.getAttribute('data-k');
          patterns[i][k] = inp.value;
        });
      });
      listEl.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          patterns.splice(Number(btn.getAttribute('data-del')), 1);
          renderList();
        });
      });
    }

    function escapeAttr(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;');
    }

    function load() {
      fetch('/api/personal/patterns')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          patterns = (data.patterns || []).map(function (p) {
            return { label: p.label, arrival: p.arrival };
          });
          if (!patterns.length) {
            patterns = [
              { label: '17時半終了', arrival: '19:00前' },
              { label: '18時前終了', arrival: '19:00すぎ' },
              { label: '18時半終了', arrival: '20:00前' }
            ];
          }
          var presetWrap = document.getElementById('presets');
          presetWrap.innerHTML = '';
          (data.presets || []).forEach(function (pr) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn btn-sm btn-outline-success';
            b.textContent = pr.label;
            b.addEventListener('click', function () {
              fetch('/api/personal/patterns', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ preset: pr.key })
              })
                .then(function (r) { return r.json(); })
                .then(function (out) {
                  if (!out.ok) throw new Error(out.error || '失敗');
                  patterns = (out.patterns || []).map(function (p) {
                    return { label: p.label, arrival: p.arrival };
                  });
                  renderList();
                  setMsg('プリセット「' + pr.label + '」を適用しました', true);
                })
                .catch(function (e) { setMsg(String(e.message || e), false); });
            });
            presetWrap.appendChild(b);
          });
          renderList();
        })
        .catch(function (e) { setMsg(String(e.message || e), false); });
    }

    document.getElementById('btnAdd').addEventListener('click', function () {
      if (patterns.length >= 12) { setMsg('最大12件までです', false); return; }
      patterns.push({ label: '', arrival: '' });
      renderList();
    });

    document.getElementById('btnSave').addEventListener('click', function () {
      fetch('/api/personal/patterns', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patterns: patterns })
      })
        .then(function (r) { return r.json(); })
        .then(function (out) {
          if (!out.ok) throw new Error(out.error || '保存に失敗');
          patterns = (out.patterns || []).map(function (p) {
            return { label: p.label, arrival: p.arrival };
          });
          renderList();
          setMsg('保存しました。送信画面に反映されます。', true);
        })
        .catch(function (e) { setMsg(String(e.message || e), false); });
    });

    load();
  </script>
</body>
</html>`;
