let alpha = 0.05;

function fact(n) {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function comb(n, k) {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let result = 1;
  k = Math.min(k, n - k);
  for (let i = 0; i < k; i++) {
    result *= (n - i);
    result /= (i + 1);
  }
  return result;
}

function pmf(n, k, p) {
  return comb(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

function pvalModel(n, r, k) {
  const nFixed = Math.round(n * r);
  const nRand = n - nFixed;
  if (nRand < 0 || nFixed > n) return 1;
  let s = 0;
  for (let x = 0; x <= nRand; x++) {
    const total = nFixed + x;
    if (total >= k) s += pmf(nRand, x, 0.2);
  }
  return Math.min(1, s);
}

function findCut(n, r) {
  for (let k = 0; k <= n; k++) {
    if (pvalModel(n, r, k) < alpha) return k;
  }
  return n + 1;
}

function setAlpha(a) {
  alpha = a;
  document.querySelectorAll('.alpha-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.alpha-btn').forEach(b => {
    if (parseFloat(b.dataset.a) === a) b.classList.add('active');
  });
  update();
}

function update() {
  const n = parseInt(document.getElementById('n').value);
  const mu = parseFloat(document.getElementById('mu').value);
  const rtPct = parseInt(document.getElementById('rt').value);
  const rt = rtPct / 100;

  document.getElementById('n-val').textContent = n + '문제';
  document.getElementById('mu-val').textContent = mu + '점';
  document.getElementById('rt-val').textContent = rtPct + '%';

  const muFrac = mu / 100;
  const rHat = (muFrac - 0.2) / 0.8;
  const rHatValid = rHat >= 0 && rHat <= 1;
  const rHatSafe = rHatValid ? Math.max(0, Math.min(1, rHat)) : 0;

  const rWarn = document.getElementById('r-warn');
  if (!rHatValid) {
    rWarn.textContent = rHat < 0 ? '⚠ 평균이 너무 낮습니다 (오지선다 기댓값 20점 미만 불가)' : '⚠ 평균이 100점을 초과합니다';
  } else {
    rWarn.textContent = '';
  }

  document.getElementById('r-hat').textContent = rHatValid ? (rHatSafe * 100).toFixed(1) + '%' : '—';

  const cutAvg = rHatValid ? findCut(n, rHatSafe) : n + 1;
  const cutT = findCut(n, rt);

  document.getElementById('cut-avg').textContent = cutAvg <= n
    ? cutAvg + '문제 / ' + (cutAvg / n * 100).toFixed(0) + '점'
    : '—';

  const expT = n * rt + n * (1 - rt) * 0.2;
  document.getElementById('exp-t').textContent = expT.toFixed(1) + '문제';

  document.getElementById('cut-t').textContent = cutT <= n
    ? cutT + '문제 / ' + (cutT / n * 100).toFixed(0) + '점'
    : '—';

  const chanceAvg = rHatValid && cutAvg <= n ? pvalModel(n, rHatSafe, cutAvg) : null;
  const chanceT = cutT <= n ? pvalModel(n, rt, cutT) : null;
  document.getElementById('chance-avg').textContent = chanceAvg != null ? (chanceAvg * 100).toFixed(2) + '%' : '—';
  document.getElementById('chance-t').textContent = chanceT != null ? (chanceT * 100).toFixed(2) + '%' : '—';

  const vb = document.getElementById('verdict-box');
  if (!rHatValid) {
    vb.style.borderTop = '2px solid rgba(240,101,101,0.4)';
    vb.innerHTML = `<div class="vt" style="color:#f06565">평균 점수로 r̂ 추정 불가</div>
      <div style="color:#8888aa;font-size:.82rem">평균 점수 슬라이더를 조정해 주세요.</div>`;
  } else if (cutAvg === cutT) {
    vb.style.borderTop = '2px solid rgba(62,207,142,0.4)';
    vb.innerHTML = `<div class="vt" style="color:#3ecf8e">두 커트라인 일치 — 매우 일관된 기준</div>
      <div style="color:#8888aa;font-size:.82rem">평균 기반 r̂(${(rHatSafe*100).toFixed(1)}%)과 선생님 기준(${rtPct}%)이 동일한 커트라인(${cutT}문제, ${(cutT/n*100).toFixed(0)}점)을 도출합니다.</div>`;
  } else {
    const diff = cutT - cutAvg;
    const higher = diff > 0;
    vb.style.borderTop = `2px solid ${higher ? 'rgba(245,166,35,0.4)' : 'rgba(79,142,247,0.4)'}`;
    vb.innerHTML = `<div class="vt" style="color:${higher ? '#f5a623' : '#4f8ef7'}">
      선생님 기준 커트(${cutT}문제)가 평균 기반(${cutAvg}문제)보다 ${Math.abs(diff)}문제 ${higher ? '높음' : '낮음'}
    </div>
    <div style="color:#8888aa;font-size:.82rem">${higher
      ? `선생님 기준(${rtPct}%)이 평균 추정 실력(${(rHatSafe*100).toFixed(1)}%)보다 높아 평균 학생은 통과하기 어려울 수 있습니다.`
      : `선생님 기준이 평균 수준보다 낮게 설정돼 있어, 평균 학생도 통과 가능합니다.`
    }</div>`;
  }

  buildTable(n, rHatSafe, rHatValid, rt, cutAvg, cutT);
}

function buildTable(n, rHatSafe, rHatValid, rt, cutAvg, cutT) {
  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';

  for (let k = 0; k <= n; k++) {
    const score = (k / n * 100).toFixed(0);
    const pvA = rHatValid ? pvalModel(n, rHatSafe, k) : null;
    const pvT = pvalModel(n, rt, k);
    const passA = pvA != null && pvA < alpha;
    const passT = pvT < alpha;

    const isAvgCut = rHatValid && k === cutAvg;
    const isTCut = k === cutT;

    const tr = document.createElement('tr');
    if (isAvgCut && isTCut) tr.className = 'row-both';
    else if (isTCut) tr.className = 'row-cut';
    else if (isAvgCut) tr.className = 'row-avg';

    let badge = '';
    if (isAvgCut && isTCut) badge = ' ◀ 일치';
    else if (isTCut) badge = ' ◀ 선생';
    else if (isAvgCut) badge = ' ◀ 평균';

    tr.innerHTML = `
      <td>${k}문제${badge}</td>
      <td>${score}점</td>
      <td class="${pvA != null ? (passA ? 'pass' : 'fail') : ''}">${pvA != null ? pvA.toFixed(4) : '—'}</td>
      <td class="${passT ? 'pass' : 'fail'}">${pvT.toFixed(4)}</td>
      <td class="${pvA != null ? (passA ? 'pass' : 'fail') : ''}">${pvA != null ? (passA ? '기각' : '채택') : '—'}</td>
      <td class="${passT ? 'pass' : 'fail'}">${passT ? '기각' : '채택'}</td>
    `;
    tbody.appendChild(tr);
  }
}

document.getElementById('n').addEventListener('input', update);
document.getElementById('mu').addEventListener('input', update);
document.getElementById('rt').addEventListener('input', update);

update();