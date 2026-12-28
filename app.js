const { extractClaims, claimStatus, searchLinks, webAddress, toMarkdown, RULES, RELATIONSHIPS } = ClaimLensEngine;

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const HISTORY_KEY = 'claimlens-local-history';
const THEME_KEY = 'claimlens-local-theme';
const HISTORY_LIMIT = 12;

const DEMO_TEXT = '社群貼文宣稱：「最新研究已證實，每天喝兩杯咖啡能讓記憶力提升 40%，而且對所有年齡層都有效。」';
const DEMO_CLAIMS = [
  {
    text: '最新研究已證實，每天喝兩杯咖啡能讓記憶力提升 40%', flags: ['number', 'vague-source', 'cause', 'recency'], query: '咖啡 記憶力',
    evidence: [
      { title: '示範：原始研究摘要', relationship: 'context', excerpt: '研究僅指出部分受試者在一項記憶測驗中出現改善，沒有報告 40% 的整體提升。' },
      { title: '示範：大學新聞稿', relationship: 'context', excerpt: '新聞稿使用「可能有助於」的語氣，並提醒結果仍需更多研究。' }
    ]
  },
  {
    text: '有研究探討咖啡與記憶力的關係', flags: [], query: '咖啡 記憶力 研究',
    evidence: [{ title: '示範：研究發表頁面', relationship: 'supports', excerpt: '研究確實已發表，研究對象與測量方式有明確限制。' }]
  },
  { text: '喝咖啡對所有年齡層都有效', flags: ['cause', 'absolute'], query: '咖啡 年齡層', evidence: [] }
];

let current = null;

// ---------- Helpers ----------

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}

function saveReport(report) {
  const others = loadHistory().filter(item => item.id !== report.id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify([report, ...others].slice(0, HISTORY_LIMIT)));
}

function countStatuses(claims) {
  const counts = { supported: 0, misleading: 0, unverified: 0 };
  for (const claim of claims) {
    const { status } = claimStatus(claim);
    if (status === 'SUPPORTED') counts.supported++;
    else if (status === 'UNVERIFIED') counts.unverified++;
    else if (status !== 'OPINION') counts.misleading++;
  }
  return counts;
}

// ---------- Views ----------

function route(id) {
  $$('.view').forEach(view => view.classList.toggle('active-view', view.id === id));
  $$('.topbar nav a').forEach(link => link.classList.toggle('active', link.hash === '#' + id));
  window.scrollTo({ top: 0 });
  if (id === 'history') renderHistory();
}

function evidenceHTML(item, index) {
  const link = item.url
    ? `<a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">開啟原始來源 ↗</a>`
    : `<span class="source-type">${current.isDemo ? '示意來源，沒有連結' : '沒有連結'}</span>`;
  return `<article class="evidence-card">
    <header><h4>${escapeHTML(item.title)}</h4><span class="source-type">${RELATIONSHIPS[item.relationship]}</span></header>
    ${item.excerpt ? `<p>${escapeHTML(item.excerpt)}</p>` : ''}
    <div class="evidence-foot">${link}<button class="remove-source" type="button" data-action="remove-source" data-source="${index}">移除來源</button></div>
  </article>`;
}

function linksHTML(query) {
  return searchLinks(query).map(site => `<a href="${escapeHTML(site.url)}" target="_blank" rel="noopener noreferrer">${site.name} ↗</a>`).join('');
}

function toolsHTML(claim, index) {
  const checks = RULES.filter(rule => claim.flags.includes(rule.id));
  return `${checks.length ? `<div class="evidence-label">要確認的事</div><ul class="checks">${checks.map(rule => `<li><strong>${rule.label}</strong><span>${rule.ask}</span></li>`).join('')}</ul>` : ''}
    <div class="search-row">
      <label class="field-label" for="query-${index}">搜尋字詞</label>
      <input class="field" id="query-${index}" data-query value="${escapeHTML(claim.query)}">
      <div class="search-links">${linksHTML(claim.query)}</div>
    </div>`;
}

function formHTML(claim, index) {
  const options = Object.entries(RELATIONSHIPS).map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  return `<details class="add-source"><summary>加入來源</summary>
      <form novalidate>
        <div><label class="field-label" for="title-${index}">來源名稱</label><input class="field" id="title-${index}" name="title" maxlength="200"></div>
        <div><label class="field-label" for="url-${index}">來源網址</label><input class="field" id="url-${index}" name="url" type="url" inputmode="url" placeholder="https://"></div>
        <div class="wide"><label class="field-label" for="rel-${index}">這個來源</label><select class="field" id="rel-${index}" name="relationship">${options}</select></div>
        <div class="wide"><label class="field-label" for="note-${index}">重點摘要（選填）</label><input class="field" id="note-${index}" name="excerpt" maxlength="500"></div>
        <button class="primary-btn" type="submit">加入來源</button>
      </form>
    </details>
    <div class="claim-actions">
      <button class="text-btn" type="button" data-action="toggle-opinion">${claim.opinion ? '改為可查證的主張' : '標為主觀意見'}</button>
      <button class="text-btn" type="button" data-action="remove-claim">移除這項主張</button>
    </div>`;
}

function claimHTML(claim, index) {
  const { status, label } = claimStatus(claim);
  const tone = { SUPPORTED: 'supported', CONTRADICTED: 'contradicted', UNVERIFIED: 'unverified', OPINION: 'opinion' }[status] || 'misleading';
  const showEvidence = !claim.opinion || claim.evidence.length;
  return `<article class="claim-card" data-claim="${index}">
    <div class="claim-top"><span class="claim-num">主張 ${String(index + 1).padStart(2, '0')}</span><h3>「${escapeHTML(claim.text)}」</h3><span class="status ${tone}">${escapeHTML(label)}</span></div>
    <div class="claim-body">
      ${!claim.opinion ? toolsHTML(claim, index) : ''}
      ${showEvidence ? `<div class="evidence-label">來源 · ${claim.evidence.length}</div>
      ${claim.evidence.length ? `<div class="evidence-grid">${claim.evidence.map((item, i) => evidenceHTML(item, i)).join('')}</div>` : '<p class="no-evidence">還沒有來源。找到後加進來，狀態就會更新。</p>'}` : '<p class="no-evidence">意見不需要證據，所以不列入查核。</p>'}
      ${formHTML(claim, index)}
    </div>
  </article>`;
}

function renderReport() {
  const { claims } = current;
  const counts = countStatuses(claims);
  const checkable = claims.filter(claim => claimStatus(claim).status !== 'OPINION');
  $('#reportDate').textContent = `建立時間：${new Intl.DateTimeFormat('zh-TW', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(current.date))}`;
  $('#claimTotal').textContent = claims.length;
  $('#sourcedCount').textContent = `${checkable.filter(claim => claim.evidence.length).length} / ${checkable.length}`;
  $('#supportedCount').textContent = counts.supported;
  $('#misleadingCount').textContent = counts.misleading;
  $('#unverifiedCount').textContent = counts.unverified;

  const notes = [];
  if (current.isDemo) notes.push('這是示範報告。來源是虛構的，只用來展示操作方式。');
  if (current.pressure) notes.push('原文在催促讀者轉傳。先查完，再決定要不要分享。');
  if (current.skipped) notes.push(`內容較長，另有 ${current.skipped} 句未列出。可以分段貼上再分析。`);
  $('#reportNotes').innerHTML = notes.map(note => `<div class="demo-flag">${note}</div>`).join('')
    + (current.sourceUrl ? `<div class="demo-flag">原文：<a href="${escapeHTML(current.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(current.sourceUrl)}</a></div>` : '');

  $('#claimsList').innerHTML = claims.length ? claims.map(claimHTML).join('') : '<div class="empty">這份報告沒有主張了。</div>';
  $('#mutationSection').style.display = current.isDemo ? 'block' : 'none';
}

function openReport(report) {
  current = report;
  renderReport();
  history.replaceState(null, '', '#report=' + report.id);
  route('report');
}

function updateReport() {
  saveReport(current);
  renderReport();
}

function renderHistory() {
  const reports = loadHistory();
  $('#historyList').innerHTML = reports.length
    ? reports.map(report => {
      const checkable = report.claims.filter(claim => claimStatus(claim).status !== 'OPINION');
      const sourced = checkable.filter(claim => claim.evidence.length).length;
      return `<button class="history-card" data-id="${escapeHTML(report.id)}"><h3>${escapeHTML(report.title)}</h3><p>${new Date(report.date).toLocaleString('zh-TW')} · ${report.claims.length} 項主張</p><span>已附來源 ${sourced} / ${checkable.length}</span></button>`;
    }).join('')
    : '<div class="empty">還沒有查核紀錄。完成第一次分析後，報告會出現在這裡。</div>';
}

// ---------- Actions ----------

function analyze() {
  const text = $('#claimInput').value.trim();
  const sourceUrl = $('#sourceUrl').value.trim();
  if (!text) { showToast('請先貼上要查核的文字'); $('#claimInput').focus(); return; }
  if (webAddress(text) && !/\s/.test(text)) { showToast('無法讀取網址內容，請貼上文章裡的文字'); $('#claimInput').focus(); return; }
  if (sourceUrl && !webAddress(sourceUrl)) { showToast('原文網址要以 http:// 或 https:// 開頭'); $('#sourceUrl').focus(); return; }

  const isDemo = text === DEMO_TEXT;
  const result = isDemo ? { claims: structuredClone(DEMO_CLAIMS), skipped: 0, pressure: false } : extractClaims(text);
  if (!result.claims.length) { showToast('找不到可查證的主張，請貼上完整的句子'); return; }

  const report = { id: Date.now().toString(36), title: text.slice(0, 80), date: new Date().toISOString(), sourceUrl: webAddress(sourceUrl), isDemo, ...result };
  saveReport(report);
  openReport(report);
}

$('#analyzeBtn').addEventListener('click', analyze);
$('#claimInput').addEventListener('input', event => { $('#charCount').textContent = `${event.target.value.length.toLocaleString()} 字`; });

function setInput(text) {
  $('#claimInput').value = text;
  $('#sourceUrl').value = '';
  $('#claimInput').dispatchEvent(new Event('input'));
  $('#claimInput').focus();
}
$('#clearBtn').addEventListener('click', () => setInput(''));
$('#exampleBtn').addEventListener('click', () => { setInput(DEMO_TEXT); showToast('已載入示範案例'); });

$('#claimsList').addEventListener('input', event => {
  if (!event.target.matches('[data-query]')) return;
  const card = event.target.closest('[data-claim]');
  current.claims[card.dataset.claim].query = event.target.value;
  card.querySelector('.search-links').innerHTML = linksHTML(event.target.value);
  saveReport(current);
});

$('#claimsList').addEventListener('submit', event => {
  event.preventDefault();
  const index = event.target.closest('[data-claim]').dataset.claim;
  const data = Object.fromEntries(new FormData(event.target));
  const title = data.title.trim();
  const url = webAddress(data.url);
  if (data.url.trim() && !url) { showToast('來源網址要以 http:// 或 https:// 開頭'); event.target.url.focus(); return; }
  if (!title && !url) { showToast('請填寫來源名稱或網址'); event.target.title.focus(); return; }
  current.claims[index].evidence.push({ title: title || new URL(url).hostname, url, relationship: data.relationship, excerpt: data.excerpt.trim() });
  updateReport();
  $(`[data-claim="${index}"] summary`).focus();
  showToast('已加入來源');
});

$('#claimsList').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const index = Number(button.closest('[data-claim]').dataset.claim);
  const claim = current.claims[index];
  if (button.dataset.action === 'remove-source') claim.evidence.splice(button.dataset.source, 1);
  if (button.dataset.action === 'toggle-opinion') claim.opinion = !claim.opinion;
  if (button.dataset.action === 'remove-claim') current.claims.splice(index, 1);
  updateReport();
});

$('#historyList').addEventListener('click', event => {
  const card = event.target.closest('[data-id]');
  const report = card && loadHistory().find(item => item.id === card.dataset.id);
  if (report) openReport(report);
});

$('#copyBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(toMarkdown(current)); showToast('已複製報告文字'); }
  catch { showToast('瀏覽器不允許複製，請改用手動選取'); }
});

$$('.back-btn').forEach(button => button.addEventListener('click', () => route('home')));
$$('.topbar nav a, .topbar .brand').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  history.replaceState(null, '', link.hash);
  route(link.hash.slice(1));
}));

$('#themeBtn').addEventListener('click', () => {
  const dark = document.body.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
});
if (localStorage.getItem(THEME_KEY) === 'dark') document.body.classList.add('dark');

const savedId = location.hash.match(/^#report=(.+)$/)?.[1];
const savedReport = savedId && loadHistory().find(item => item.id === savedId);
if (savedReport) openReport(savedReport);
else if (['#history', '#about'].includes(location.hash)) route(location.hash.slice(1));
