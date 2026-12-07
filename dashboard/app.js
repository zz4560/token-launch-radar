/* Token Launch Radar — dashboard logic. Vanilla JS, no dependencies.
   Reads ../board.json (same origin, bundled with this page). No other requests. */
(function () {
  'use strict';

  var board = null;
  var rows = [];
  var sortKey = 'rank';
  var sortDir = 1;

  var $ = function (id) { return document.getElementById(id); };
  var fmtInt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var fmtMoney = function (n) { return '$' + fmtInt(n); };
  var fmtM = function (n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + 'M';
    return '$' + fmtInt(n);
  };
  var fmtPct = function (n) {
    if (n == null) return '—';
    return (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function showError(msg) {
    var el = $('error');
    el.textContent = msg;
    el.hidden = false;
  }

  function fillSelect(sel, values, labelAll) {
    var cur = sel.value;
    sel.innerHTML = '';
    var opt0 = document.createElement('option');
    opt0.value = '';
    opt0.textContent = labelAll;
    sel.appendChild(opt0);
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v;
      o.textContent = v;
      sel.appendChild(o);
    });
    sel.value = cur;
  }

  function currentFilters() {
    return {
      q: $('f-search').value.trim().toLowerCase(),
      category: $('f-category').value,
      chain: $('f-chain').value,
      tvl: $('f-tvl').value,
      token: $('f-token').value,
      scope: $('f-scope').value,
    };
  }

  function filteredRows() {
    var f = currentFilters();
    return rows.filter(function (r) {
      if (f.token === 'hastoken') return false; // board holds no tokenized protocols
      if (f.q && r.name.toLowerCase().indexOf(f.q) === -1 && r.slug.toLowerCase().indexOf(f.q) === -1) return false;
      if (f.category && r.category !== f.category) return false;
      if (f.chain && r.chains.indexOf(f.chain) === -1) return false;
      if (f.scope && r.scope !== f.scope) return false;
      if (f.tvl === '50+') { if (r.tvl_usd < 5e7) return false; }
      else if (f.tvl === '10-50') { if (r.tvl_usd < 1e7 || r.tvl_usd >= 5e7) return false; }
      else if (f.tvl === '5-10') { if (r.tvl_usd < 5e6 || r.tvl_usd >= 1e7) return false; }
      return true;
    });
  }

  function sortedRows(list) {
    var k = sortKey;
    var d = sortDir;
    return list.slice().sort(function (a, b) {
      var av = a[k], bv = b[k];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'string') return d * av.localeCompare(bv);
      return d * (av - bv);
    });
  }

  function renderBoard() {
    var list = sortedRows(filteredRows());
    var tbody = $('board-body');
    tbody.innerHTML = '';
    list.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.dataset.slug = r.slug;
      var chgCls = r.change_7d == null ? '' : (r.change_7d >= 0 ? 'up' : 'down');
      var chainList = r.chains.length > 3
        ? esc(r.chains.slice(0, 3).join(', ')) + ' <span class="more" title="' + esc(r.chains.join(', ')) + '">+' + (r.chains.length - 3) + ' more</span>'
        : r.chains.map(esc).join(', ');
      tr.innerHTML =
        '<td class="num">' + r.rank + '</td>' +
        '<td><a href="#/p/' + esc(r.slug) + '" class="pname">' + esc(r.name) + '</a>' +
        (r.scope === 'watchlist' ? ' <span class="badge">watchlist</span>' : '') + '</td>' +
        '<td class="cat">' + esc(r.category || '—') + '</td>' +
        '<td class="chains">' + chainList + '</td>' +
        '<td class="num">' + fmtM(r.tvl_usd) + '</td>' +
        '<td class="num ' + chgCls + '">' + fmtPct(r.change_7d) + '</td>' +
        '<td class="num strong">' + fmtM(r.implied_value_usd) + '</td>' +
        '<td><a href="#/p/' + esc(r.slug) + '">Plan →</a></td>';
      tbody.appendChild(tr);
    });
    $('empty-state').hidden = list.length !== 0;
    $('count-line').textContent = 'Showing ' + list.length + ' of ' + rows.length + ' rows' +
      (list.length !== rows.length ? ' (filtered)' : '') + '.';
    document.querySelectorAll('#board th[data-sort]').forEach(function (th) {
      th.classList.toggle('sorted', th.dataset.sort === sortKey);
      th.classList.toggle('desc', th.dataset.sort === sortKey && sortDir === -1);
    });
  }

  function renderMethod() {
    var m = board.method;
    $('method-body').innerHTML =
      '<p><strong>Formula.</strong> <code>implied value = TVL × multiple_used × (1 − 50%)</code>. ' +
      'The multiple comes from the protocols in the same snapshot that already have a token: ' +
      'their market-cap / TVL ratio, median by category, shrunk toward the global median ' +
      '(weight 3) because most categories have only a few tokenized peers. Categories with no ' +
      'tokenized peers use the global median (' + m.global_median_multiple.toFixed(3) + '×) and are flagged on the row. ' +
      'Peer multiples are winsorized at the 95th percentile (' + m.winsor_cap.toFixed(2) + '×) so tiny-TVL outliers cannot move a median. ' +
      'The 50% haircut is a flat judgment for launch uncertainty — a token may never launch, and launches often price below peer multiples.</p>' +
      '<p><strong>Limits.</strong> The value scales linearly with TVL (no size discount, no growth or momentum adjustment — the 7-day change is shown as context only). ' +
      'Peer quality varies: some categories have a single tokenized peer, so those rows carry wider uncertainty; every detail view shows the peer count. ' +
      'The board covers the full 40-protocol watchlist (TVL ≥ $50M, no token) plus ' + rows.filter(function (r) { return r.scope === 'extended'; }).length +
      ' more no-token protocols below the $50M floor, ranked by implied value. Protocols at or above $50M that the house watchlist left out are not added: the house screened them on information this snapshot does not carry.</p>' +
      '<p><strong>What this is.</strong> A screening tool built from one frozen snapshot. Every value is a model-implied estimate, never a prediction or a fact. Not financial advice.</p>';
  }

  function renderDetail(slug) {
    var r = rows.find(function (x) { return x.slug === slug; });
    var body = $('detail-body');
    if (!r) {
      body.innerHTML = '<p>Unknown protocol: ' + esc(slug) + '. <a href="#">Back to board</a></p>';
      return;
    }
    var st = r.peer_fallback
      ? 'No tokenized peers in this category — the global median multiple is used instead.'
      : r.peer_count + ' tokenized peer' + (r.peer_count === 1 ? '' : 's') + ' in this category.';
    var chg = r.change_7d == null ? 'not reported in the snapshot' : ((r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(2) + '% over 7 days');
    body.innerHTML =
      '<h2>' + esc(r.name) + ' <span class="rank-chip">#' + r.rank + '</span>' +
      (r.scope === 'watchlist' ? ' <span class="badge">watchlist</span>' : ' <span class="badge ext">extended</span>') + '</h2>' +
      '<p class="dsub">' + esc(r.category || 'Uncategorized') + ' · ' + r.chains.map(esc).join(', ') + '</p>' +

      '<h3>Snapshot fields</h3>' +
      '<table class="kv"><tbody>' +
      '<tr><th>TVL</th><td>' + fmtMoney(r.tvl_usd) + '</td></tr>' +
      '<tr><th>7-day TVL change</th><td>' + esc(chg) + '</td></tr>' +
      '<tr><th>Tracked since</th><td>' + esc(r.listed_at || 'not reported') + '</td></tr>' +
      '<tr><th>Token market cap</th><td>None — no token recorded</td></tr>' +
      '<tr><th>CoinGecko id</th><td>None</td></tr>' +
      '<tr><th>Symbol</th><td>None</td></tr>' +
      '</tbody></table>' +

      '<h3>Implied value — how the number is built</h3>' +
      '<p class="big-value">' + fmtMoney(r.implied_value_usd) + ' <span class="range">range ' + fmtMoney(r.implied_low_usd) + ' – ' + fmtMoney(r.implied_high_usd) + '</span></p>' +
      '<table class="kv"><tbody>' +
      '<tr><th>TVL</th><td>' + fmtMoney(r.tvl_usd) + '</td></tr>' +
      '<tr><th>Multiple used</th><td>' + r.multiple_used.toFixed(3) + '×' + (r.category_median_multiple != null ? ' (category median ' + r.category_median_multiple.toFixed(3) + '×, shrunk toward the global median)' : ' (global median — no category peers)') + '</td></tr>' +
      '<tr><th>Peer basis</th><td>' + esc(st) + '</td></tr>' +
      '<tr><th>Launch haircut</th><td>50% — a token may never launch, and launches often price below peer multiples</td></tr>' +
      '<tr><th>Arithmetic</th><td>' + fmtMoney(r.tvl_usd) + ' × ' + r.multiple_used.toFixed(3) + ' × (1 − 0.50) = ' + fmtMoney(r.implied_value_usd) + '</td></tr>' +
      '<tr><th>Range</th><td>From the category p25/p75 multiples (' + (r.category_p25_multiple != null ? r.category_p25_multiple.toFixed(3) + '× / ' + r.category_p75_multiple.toFixed(3) + '×' : 'global p25/p75') + '), same haircut</td></tr>' +
      '</tbody></table>' +
      '<p class="note">Model-implied estimate, not a prediction or a fact.</p>' +

      '<h3>Farm plan — ' + esc(r.farm_action) + '</h3>' +
      '<ol class="steps">' + r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="note">This plan is derived only from this protocol\u2019s snapshot fields (category, chains, TVL trend). The snapshot carries no airdrop flag, points program or yield figure, so none is claimed. Research, not financial advice.</p>';
  }

  function route() {
    var m = location.hash.match(/^#\/p\/([\w-]+)$/);
    if (m) {
      $('board-view').hidden = true;
      $('detail-view').hidden = false;
      renderDetail(m[1]);
      window.scrollTo(0, 0);
    } else {
      $('board-view').hidden = false;
      $('detail-view').hidden = true;
      renderBoard();
    }
  }

  function bind() {
    ['f-search', 'f-category', 'f-chain', 'f-tvl', 'f-token', 'f-scope'].forEach(function (id) {
      $(id).addEventListener('input', renderBoard);
      $(id).addEventListener('change', renderBoard);
    });
    $('f-reset').addEventListener('click', function () {
      $('f-search').value = '';
      ['f-category', 'f-chain', 'f-tvl', 'f-scope'].forEach(function (id) { $(id).value = ''; });
      $('f-token').value = 'notoken';
      sortKey = 'rank'; sortDir = 1;
      renderBoard();
    });
    document.querySelectorAll('#board th[data-sort]').forEach(function (th) {
      th.addEventListener('click', function () {
        var k = th.dataset.sort;
        if (sortKey === k) sortDir = -sortDir;
        else { sortKey = k; sortDir = (k === 'name' || k === 'category') ? 1 : -1; }
        renderBoard();
      });
    });
    $('back-link').addEventListener('click', function (e) {
      e.preventDefault();
      location.hash = '';
    });
    window.addEventListener('hashchange', route);
  }

  fetch('../board.json')
    .then(function (res) {
      if (!res.ok) throw new Error('board.json failed to load (HTTP ' + res.status + ')');
      return res.json();
    })
    .then(function (data) {
      board = data;
      rows = data.rows;
      $('meta-line').textContent = rows.length + ' protocols · snapshot ' + data.as_of +
        ' · ' + rows.filter(function (r) { return r.scope === 'watchlist'; }).length + ' watchlist + ' +
        rows.filter(function (r) { return r.scope === 'extended'; }).length + ' extended · all with no token';
      $('asof').textContent = data.as_of;
      var cats = [...new Set(rows.map(function (r) { return r.category || 'Uncategorized'; }))].sort();
      var chains = [...new Set(rows.flatMap(function (r) { return r.chains; }))].sort();
      fillSelect($('f-category'), cats, 'All categories');
      fillSelect($('f-chain'), chains, 'All chains');
      renderMethod();
      bind();
      route();
    })
    .catch(function (err) {
      showError('Could not load board.json: ' + err.message + '. Serve the build folder over HTTP (for example: python3 -m http.server) and open dashboard/index.html from it.');
    });
})();
