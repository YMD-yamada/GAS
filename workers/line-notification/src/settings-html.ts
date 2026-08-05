export const SETTINGS_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>時間の変え方 — おかえり連絡</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    body { background: #f5f8f6; color: #14201a; }
    .shell { max-width: 640px; margin: 0 auto; padding: 1.25rem 1rem 3rem; }
    h1 { font-size: 1.35rem; font-weight: 800; margin: 0 0 0.35rem; }
    .sub { color: #5b6b63; font-size: 0.92rem; margin-bottom: 1rem; line-height: 1.5; }
    .cover {
      background: #fff;
      border: 1px solid #d7e0db;
      border-radius: 0.9rem;
      padding: 0.9rem 1rem;
      margin-bottom: 1rem;
      font-size: 0.92rem;
      line-height: 1.55;
    }
    .cover h2 { font-size: 0.95rem; font-weight: 800; margin: 0 0 0.4rem; }
    .cover ul { margin: 0; padding-left: 1.1rem; color: #5b6b63; }
    .cover li { margin: 0.25rem 0; }
    .yes { color: #1a7f4b; font-weight: 700; }
    .no { color: #6b7280; }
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
    .hint { font-size: 0.82rem; color: #6b7280; margin: 0.2rem 0 0.7rem; }
  </style>
</head>
<body>
  <div class="shell">
    <h1>時間の変え方</h1>
    <p class="sub">「家に着く時間」のボタンを増やしたり、遅めの帰宅にも合わせて直せます。</p>

    <div class="cover">
      <h2>この画面で変えられること</h2>
      <ul>
        <li><span class="yes">できる</span> … 到着時間ボタン（例: 19:00前 → 23:00前、翌日も含む）</li>
        <li><span class="yes">できる</span> … ボタンのメモ名（例: 22時終了）</li>
        <li><span class="yes">できる</span> … 下の型から一括セット（<strong>遅め全部</strong>がおすすめ）</li>
      </ul>
    </div>
    <div class="cover">
      <h2>ここで変えなくてよいこと（送るときに選ぶ）</h2>
      <ul>
        <li><span class="no">その都度</span> … そのまま帰る／残業／飲み会などの題名</li>
        <li><span class="no">その都度</span> … 夕飯（家で食べる／いらない）</li>
        <li><span class="no">その都度</span> … 予定の内容（買い物・病院など）</li>
      </ul>
      <p style="margin:0.55rem 0 0;color:#5b6b63">つまり「毎日ちがうもの」は送信画面、「毎日使う時間の候補」だけここ、です。</p>
    </div>

    <p class="small fw-semibold mb-1">かんたんセット</p>
    <div class="preset" id="presets"></div>
    <p class="hint">選択肢が少ないときは「遅め全部（標準）」を押すと、夜遅め〜翌日までの時間が入ります。</p>

    <p class="small fw-semibold mb-1">時間ボタンの一覧</p>
    <p class="hint">左＝自分用のメモ　右＝家族に見える到着の文言</p>
    <div id="list"></div>
    <button type="button" class="btn btn-outline-secondary btn-sm mt-1" id="btnAdd">行を追加</button>

    <div class="d-grid gap-2 mt-3">
      <button type="button" class="btn btn-success" id="btnSave">保存する</button>
      <a class="btn btn-outline-primary" href="/demo">お試し画面で確認</a>
      <a class="btn btn-outline-secondary" href="/">本番の送信画面へ</a>
      <a class="btn btn-link" href="/share">紹介ページへ</a>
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
                  setMsg(pr.label + ' を入れました。必要なら下で直して保存してください。', true);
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
          setMsg('保存しました。お試し画面や送信画面に反映されます。', true);
        })
        .catch(function (e) { setMsg(String(e.message || e), false); });
    });

    load();
  </script>
</body>
</html>`;
