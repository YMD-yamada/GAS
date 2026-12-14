/** 設定画面。base は自分用なら ''、利用者のボットなら '/b/<id>' */
export function buildSettingsHtml(
  base: string,
  bot?: { botName: string; hasDestination: boolean; ownerId: string }
): string {
  const B = /^\/b\/[A-Za-z0-9_-]+$/.test(base) ? base : '';
  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const botBox = bot
    ? `<div class="cover"><h2>あなたのボット：${esc(bot.botName || 'ボット')}</h2><ul>
        <li>送り先：${bot.hasDestination ? '<span class="yes">家族グループに決まっています</span>' : '<span class="no">まだです。ボットを家族の LINE グループに招待してください</span>'}</li>
        <li>LINE でボットに「帰る」と送ると、ボタンで家族に送れます。「グラフ」で記録のグラフが返ります</li>
      </ul></div>`
    : '';
  const dangerBox = bot
    ? `<hr class="my-4" /><p class="small fw-semibold mb-1">このボットの登録を消す</p>
      <p class="hint">ここに預けた鍵・設定・記録・パスキーをすべて消します。元に戻せません。LINE 側のボットは残るので、不要なら LINE Developers で消してください。</p>
      <button type="button" class="btn btn-outline-danger btn-sm" id="btnDeleteBot">登録を消す</button>`
    : '';
  const logoutOwner = bot ? bot.ownerId : '__personal__';
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>設定 — おかえり連絡</title>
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
    .row-item input { min-width: 0; }
    #list .row-item { grid-template-columns: auto 1fr 1fr auto; background: #f5f8f6; border-radius: 0.6rem; }
    #list .row-item.drag { position: relative; z-index: 5; background: #fff; box-shadow: 0 6px 18px rgba(20,32,26,.18); }
    .grip { width: 28px; height: 38px; display: grid; place-items: center; color: #6b7280; font-size: 1.15rem; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
    .savebar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; padding: 0.65rem 1rem calc(0.65rem + env(safe-area-inset-bottom)); background: #fff7ed; border-top: 2px solid #fdba74; }
    .savebar.ok { background: #ecfdf3; border-top-color: #86efac; }
    .savebar-in { max-width: 640px; margin: 0 auto; display: flex; gap: 0.6rem; align-items: center; }
    .savebar p { flex: 1; margin: 0; font-size: 0.88rem; font-weight: 700; color: #9a3412; }
    .savebar.ok p { color: #166534; }
    .shell { padding-bottom: 6rem; }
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
    <h1>設定</h1>
    <p class="sub">「家に着く時間」のボタンと、ボタンの名前・LINE に載る文言を自分好みに変えられます。</p>
    ${botBox}

    <div class="cover">
      <h2>この画面で変えられること</h2>
      <ul>
        <li><span class="yes">できる</span> … 到着時間ボタン（例: 19:00前 → 23:00前、翌日も含む）</li>
        <li><span class="yes">できる</span> … ボタンのメモ名（例: 22時終了）</li>
        <li><span class="yes">できる</span> … 下の型から一括セット（<strong>遅め全部</strong>がおすすめ）</li>
        <li><span class="yes">できる</span> … 題名ボタン（そのまま帰る／残業など）の名前と、LINE に載る1行目</li>
        <li><span class="yes">できる</span> … 夕飯ボタンの名前と、LINE に載る3行目</li>
        <li><span class="yes">できる</span> … 通知の見た目のいつもの設定</li>
      </ul>
      <p style="margin:0.55rem 0 0;color:#5b6b63">予定の内容（買い物・病院など）は送るときに書きます。</p>
    </div>

    <p class="small fw-semibold mb-1">かんたんセット</p>
    <div class="preset" id="presets"></div>
    <p class="hint">選択肢が少ないときは「遅め全部（標準）」を押すと、夜遅め〜翌日までの時間が入ります。</p>

    <p class="small fw-semibold mb-1">時間ボタンの一覧</p>
    <p class="hint">左＝自分用のメモ　右＝家族に見える到着の文言</p>
    <div id="list"></div>
    <button type="button" class="btn btn-outline-secondary btn-sm mt-1" id="btnAdd">行を追加</button>

    <hr class="my-4" />
    <p class="small fw-semibold mb-1">題名ボタン（メッセージの1行目）</p>
    <p class="hint">左＝画面のボタン名　右＝家族に届く1行目</p>
    <div id="sitList"></div>

    <p class="small fw-semibold mb-1 mt-3">夕飯ボタン（メッセージの3行目）</p>
    <p class="hint">左＝画面のボタン名　右＝家族に届く文（【夕飯】のあとに続きます）</p>
    <div id="dinList"></div>

    <p class="small fw-semibold mb-1 mt-3">通知の見た目（いつもの）</p>
    <select class="form-select" id="defStyle" style="max-width:240px"></select>
    <div id="catBox" class="mt-2">
      <p class="hint mb-1">「区分ごと」のときの見た目です。区分ごとに色や形が変わるので、届いたカードを見ただけで残業か通常かが分かります。</p>
      <div id="catList"></div>
    </div>
    <button type="button" class="btn btn-link btn-sm px-0 mt-2" id="btnResetText">文言を最初の状態に戻す</button>

    <hr class="my-4" />
    <p class="small fw-semibold mb-1">定時に LINE で聞いてもらう</p>
    <p class="hint">決めた時刻に、ボットから「今日は何時ごろ帰りますか？」が届きます。ボタンを2回押すだけで家族に送られます（画面を開かなくてよい）。いつでも LINE で「帰る」と送っても同じボタンが出ます。</p>
    <div class="form-check form-switch mb-2">
      <input class="form-check-input" type="checkbox" id="remOn" />
      <label class="form-check-label" for="remOn">定時に聞いてもらう</label>
    </div>
    <div class="d-flex gap-2 align-items-center flex-wrap">
      <input type="time" class="form-control" id="remTime" style="max-width:140px" value="17:30" />
      <div id="remDays" class="d-flex gap-1 flex-wrap"></div>
    </div>
    <p class="hint mt-2">はじめて使うときは、LINE のボットに「パスキー登録」と送ったことがある必要があります（送り先の確認のため）。</p>

    <div class="d-grid gap-2 mt-3">
      <button type="button" class="btn btn-success" id="btnSave">保存する</button>
      <a class="btn btn-outline-secondary" href="${B || '/'}">送信画面へ</a>
      <a class="btn btn-link" href="/share">紹介ページへ</a>
      <a class="btn btn-link text-secondary" href="/logout?o=${encodeURIComponent(logoutOwner)}">この端末からログアウト</a>
    </div>
    <p class="msg" id="msg"></p>
    ${dangerBox}
  </div>
  <div class="savebar d-none" id="saveBar" role="status">
    <div class="savebar-in">
      <p id="saveBarText">変更がまだ保存されていません</p>
      <button type="button" class="btn btn-success" id="saveBarBtn">保存する</button>
    </div>
  </div>
  <script>
    var BASE = ${JSON.stringify(B)};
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
          '<span class="grip" title="押したまま上下にずらすと順番を変えられます" aria-label="並べ替え">≡</span>' +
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
          markDirty();
        });
      });
      // つまみ（≡）を押したまま上下にずらして並べ替え
      listEl.querySelectorAll('.grip').forEach(function (g) {
        g.addEventListener('pointerdown', function (e) {
          var row = g.parentNode;
          var rows = Array.prototype.slice.call(listEl.querySelectorAll('.row-item'));
          var from = rows.indexOf(row), to = from, startY = e.clientY;
          var h = row.getBoundingClientRect().height + 7;
          e.preventDefault();
          try { g.setPointerCapture(e.pointerId); } catch (err) {}
          row.classList.add('drag');
          function move(ev) {
            var dy = ev.clientY - startY;
            to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / h)));
            row.style.transform = 'translateY(' + dy + 'px)';
            rows.forEach(function (r, k) {
              if (r === row) return;
              var shift = 0;
              if (from < to && k > from && k <= to) shift = -h;
              if (from > to && k < from && k >= to) shift = h;
              r.style.transition = 'transform .12s';
              r.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
            });
          }
          function up() {
            g.removeEventListener('pointermove', move);
            g.removeEventListener('pointerup', up);
            g.removeEventListener('pointercancel', up);
            if (to !== from) { var item = patterns.splice(from, 1)[0]; patterns.splice(to, 0, item); markDirty(); }
            renderList();
          }
          g.addEventListener('pointermove', move);
          g.addEventListener('pointerup', up);
          g.addEventListener('pointercancel', up);
        });
      });
    }

    // 保存していない変更があるときは、下に「保存する」を浮かべて知らせる
    var dirty = false;
    var saveBar = document.getElementById('saveBar');
    var saveBarText = document.getElementById('saveBarText');
    var saveBarBtn = document.getElementById('saveBarBtn');
    function markDirty() {
      dirty = true;
      saveBar.classList.remove('d-none', 'ok');
      saveBarText.textContent = '変更がまだ保存されていません';
      saveBarBtn.classList.remove('d-none');
    }
    function markSaved() {
      dirty = false;
      saveBar.classList.remove('d-none');
      saveBar.classList.add('ok');
      saveBarText.textContent = '✅ 保存しました。送信画面に反映されます';
      saveBarBtn.classList.add('d-none');
      setTimeout(function () { if (!dirty) saveBar.classList.add('d-none'); }, 2500);
    }
    saveBarBtn.addEventListener('click', function () { document.getElementById('btnSave').click(); });
    document.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('.shell')) markDirty(); });
    document.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('.shell')) markDirty(); });
    window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    document.querySelectorAll('a[href]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!dirty) return;
        if (window.confirm('変更がまだ保存されていません。保存せずに移動しますか？')) dirty = false; else e.preventDefault();
      });
    });

    function escapeAttr(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;');
    }

    function load() {
      fetch(BASE + '/api/personal/patterns')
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
              fetch(BASE + '/api/personal/patterns', {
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
      markDirty();
    });

    document.getElementById('btnSave').addEventListener('click', function () {
      fetch(BASE + '/api/personal/patterns', {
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
          return saveCustom();
        })
        .then(function () {
          setMsg('保存しました。送信画面に反映されます。', true);
          markSaved();
        })
        .catch(function (e) {
          setMsg(String(e.message || e), false);
          saveBarText.textContent = '保存できませんでした：' + String(e.message || e);
        });
    });

    var SIT_KEYS = ['none', 'overtime', 'late', 'drinking', 'errand'];
    var custom = null;
    var sitList = document.getElementById('sitList');
    var dinList = document.getElementById('dinList');
    var defStyle = document.getElementById('defStyle');
    var catBox = document.getElementById('catBox');
    var catList = document.getElementById('catList');
    var STYLE_LIST = [];
    var CATEGORIES = [];
    function renderCats() {
      if (!custom) return;
      var cs = custom.categoryStyles || {};
      catList.innerHTML = CATEGORIES.map(function (c) {
        var opts = STYLE_LIST.filter(function (st) { return st.id !== 'auto'; }).map(function (st) {
          return '<option value="' + st.id + '"' + (cs[c.key] === st.id ? ' selected' : '') + '>' + st.label + '</option>';
        }).join('');
        return '<div class="row-item" style="grid-template-columns:1fr 1.2fr"><span class="small fw-semibold">' + c.label + '</span>' +
          '<select class="form-select form-select-sm" data-cat="' + c.key + '">' + opts + '</select></div>';
      }).join('');
      catBox.style.display = defStyle.value === 'auto' ? '' : 'none';
    }
    defStyle.addEventListener('change', function () { catBox.style.display = defStyle.value === 'auto' ? '' : 'none'; });

    function pairRow(group, key, a, b, maxA, maxB) {
      return '<div class="row-item" style="grid-template-columns:1fr 1.4fr">' +
        '<input data-g="' + group + '" data-k="' + key + '" data-f="a" maxlength="' + maxA + '" value="' + escapeAttr(a) + '" />' +
        '<input data-g="' + group + '" data-k="' + key + '" data-f="b" maxlength="' + maxB + '" value="' + escapeAttr(b) + '" />' +
        '</div>';
    }

    function renderCustom() {
      if (!custom) return;
      sitList.innerHTML = SIT_KEYS.map(function (k) {
        var v = custom.situations[k] || { chip: '', title: '' };
        return pairRow('sit', k, v.chip, v.title, 16, 30);
      }).join('');
      dinList.innerHTML = ['home', 'none'].map(function (k) {
        var v = custom.dinner[k] || { chip: '', text: '' };
        return pairRow('din', k, v.chip, v.text, 16, 30);
      }).join('');
      defStyle.value = custom.defaultStyle === 'random' ? 'auto' : (custom.defaultStyle || 'auto');
      renderCats();
      var rem = custom.reminder || { enabled: false, time: '17:30', days: [1, 2, 3, 4, 5] };
      document.getElementById('remOn').checked = !!rem.enabled;
      document.getElementById('remTime').value = rem.time || '17:30';
      document.getElementById('remDays').innerHTML = ['日', '月', '火', '水', '木', '金', '土'].map(function (w, i) {
        var on = (rem.days || []).indexOf(i) >= 0;
        return '<label class="btn btn-sm btn-outline-success' + '"><input type="checkbox" class="form-check-input me-1" data-day="' + i + '"' + (on ? ' checked' : '') + ' />' + w + '</label>';
      }).join('');
    }

    function readCustom() {
      if (!custom) return null;
      document.querySelectorAll('[data-g]').forEach(function (inp) {
        var g = inp.getAttribute('data-g'), k = inp.getAttribute('data-k'), f = inp.getAttribute('data-f');
        if (g === 'sit') custom.situations[k][f === 'a' ? 'chip' : 'title'] = inp.value;
        if (g === 'din') custom.dinner[k][f === 'a' ? 'chip' : 'text'] = inp.value;
      });
      custom.defaultStyle = defStyle.value;
      custom.categoryStyles = custom.categoryStyles || {};
      catList.querySelectorAll('[data-cat]').forEach(function (sel) { custom.categoryStyles[sel.getAttribute('data-cat')] = sel.value; });
      custom.reminder = {
        enabled: document.getElementById('remOn').checked,
        time: document.getElementById('remTime').value || '17:30',
        days: Array.prototype.map.call(document.querySelectorAll('[data-day]:checked'), function (el) {
          return Number(el.getAttribute('data-day'));
        })
      };
      return custom;
    }

    function loadCustom() {
      fetch(BASE + '/api/personal/settings')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          STYLE_LIST = data.styles || [];
          CATEGORIES = data.categories || [];
          (data.styles || []).forEach(function (st) {
            var o = document.createElement('option');
            o.value = st.id; o.textContent = st.label;
            defStyle.appendChild(o);
          });
          custom = data.settings;
          renderCustom();
        })
        .catch(function () {});
    }

    function saveCustom() {
      var body = readCustom();
      if (!body) return Promise.resolve();
      return fetch(BASE + '/api/personal/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
        .then(function (r) { return r.json(); })
        .then(function (out) {
          if (!out.ok) throw new Error(out.error || '文言の保存に失敗');
          custom = out.settings;
          renderCustom();
        });
    }

    document.getElementById('btnResetText').addEventListener('click', function () {
      if (!custom) return;
      custom = { situations: {}, dinner: {}, defaultStyle: 'auto', reminder: custom.reminder };
      fetch(BASE + '/api/personal/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(custom)
      })
        .then(function (r) { return r.json(); })
        .then(function (out) {
          if (!out.ok) throw new Error(out.error || '戻せませんでした');
          custom = out.settings;
          renderCustom();
          setMsg('文言を最初の状態に戻しました。', true);
        })
        .catch(function (e) { setMsg(String(e.message || e), false); });
    });

    load();
    loadCustom();
    var del = document.getElementById('btnDeleteBot');
    if (del) {
      del.addEventListener('click', function () {
        if (!window.confirm('このボットの登録と記録をすべて消します。元に戻せません。よろしいですか？')) return;
        fetch(BASE + '/api/delete', { method: 'POST' })
          .then(function (r) { return r.json(); })
          .then(function (out) {
            if (!out.ok) throw new Error(out.error || '消せませんでした');
            location.href = '/start';
          })
          .catch(function (e) { setMsg(String(e.message || e), false); });
      });
    }
  </script>
</body>
</html>`;
}
