// ClaimLens analysis. Runs in the browser, makes no network requests and never decides
// whether a claim is true: a claim's status comes only from the sources the reader adds.
(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const { RULES, OPINION, HARD_SIGNS } = isNode ? require('./rules.js') : root.ClaimLensRules;

  const MAX_CLAIMS = 8;
  const MIN_LENGTH = 5;
  const MAX_KEYWORDS = 3;

  // Words that carry no topic, so they make poor search terms.
  const STOPWORDS = new Set(('最新 最近 近日 日前 今天 昨天 今年 每天 即將 將於 研究 專家 醫師 醫生 學者 科學 科學家 網友 媒體 外媒 報導 調查 ' +
    '證實 指出 顯示 發現 表示 認為 警告 建議 宣稱 聲稱 據說 聽說 網傳 社群 貼文 文章 網路 可以 能夠 已經 而且 並且 但是 因為 所以 如果 ' +
    '所有 全部 任何 任何人 每個 一定 絕對 完全 有效 影響 導致 造成 提升 降低 增加 減少 改善 我們 你們 他們 這個 那個 這項 一項 某項 ' +
    '沒有 不是 就是 還有 以及 對於 大家 趕快 轉發 分享 生效 超過 不到 至少').split(' '));

  const SEARCH_SITES = [
    { name: '台灣事實查核中心', url: q => `https://tfc-taiwan.org.tw/?s=${q}` },
    { name: 'MyGoPen', url: q => `https://www.mygopen.com/search?q=${q}` },
    { name: 'Cofacts 真的假的', url: q => `https://cofacts.tw/search?type=messages&q=${q}` },
    { name: 'Google 事實查核', url: q => `https://toolbox.google.com/factcheck/explorer/search/${q}` },
    { name: 'Google 學術搜尋', url: q => `https://scholar.google.com/scholar?q=${q}` },
    { name: '政府網站', url: q => `https://www.google.com/search?q=${q}%20site%3Agov.tw` }
  ];

  const RELATIONSHIPS = {
    supports: '支持這項主張',
    contradicts: '與主張矛盾',
    context: '缺少重要脈絡',
    outdated: '資訊已過時'
  };

  function splitSentences(text) {
    return text
      .replace(/\r/g, '')
      // Break after sentence-ending marks, keeping any closing quote with its sentence.
      .replace(/([。！？!?；;]+[」』”"）)]*)/g, '$1\n')
      // An English full stop only ends a sentence before a space, so 3.5 stays whole.
      .replace(/(\.)\s+(?=\S)/g, '$1\n')
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
  }

  function cleanClaim(sentence) {
    return sentence
      .replace(/^[「『“"（(\s]+/, '')
      .replace(/[」』”"）)。\s]+$/, '')
      .trim();
  }

  function findFlags(text) {
    return RULES.filter(rule => {
      const target = rule.ignore ? text.replace(rule.ignore, ' ') : text;
      return rule.patterns.some(pattern => pattern.test(target));
    }).map(rule => rule.id);
  }

  function isOpinion(text, flags) {
    return OPINION.test(text) && !flags.some(id => HARD_SIGNS.includes(id));
  }

  function keywords(text) {
    if (typeof Intl === 'undefined' || !Intl.Segmenter) return text.slice(0, 20);
    const words = [...new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(text)]
      .filter(part => part.isWordLike)
      .map(part => part.segment)
      .filter(word => word.length > 1 && !/^\d+$/.test(word) && !STOPWORDS.has(word));
    return [...new Set(words)].slice(0, MAX_KEYWORDS).join(' ') || text.slice(0, 20);
  }

  function extractClaims(text) {
    const seen = new Set();
    const candidates = splitSentences(text)
      .filter(sentence => !/[？?][」』”"）)]*$/.test(sentence))
      .map(cleanClaim)
      .filter(sentence => sentence.length >= MIN_LENGTH && !seen.has(sentence) && seen.add(sentence))
      .map((sentence, order) => {
        const flags = findFlags(sentence);
        const weight = RULES.filter(rule => flags.includes(rule.id)).reduce((sum, rule) => sum + rule.weight, 0);
        return { order, weight, text: sentence, flags, opinion: isOpinion(sentence, flags), query: keywords(sentence), evidence: [] };
      });
    // "Forward this now!" is pressure, not a claim. Report it, but don't ask for evidence.
    const pressure = candidates.some(claim => claim.flags.includes('pressure'));
    const checkable = candidates.filter(claim => claim.flags.join() !== 'pressure');
    const kept = [...checkable]
      .sort((a, b) => b.weight - a.weight || a.order - b.order)
      .slice(0, MAX_CLAIMS)
      .sort((a, b) => a.order - b.order)
      .map(({ order, weight, ...claim }) => claim);
    return { claims: kept, skipped: checkable.length - kept.length, pressure };
  }

  function claimStatus(claim) {
    if (claim.opinion) return { status: 'OPINION', label: '主觀意見' };
    const found = new Set(claim.evidence.map(item => item.relationship));
    if (!found.size) return { status: 'UNVERIFIED', label: '尚無證據' };
    if (found.has('supports') && found.has('contradicts')) return { status: 'MISLEADING', label: '來源不一致' };
    if (found.has('contradicts')) return { status: 'CONTRADICTED', label: '證據矛盾' };
    if (found.has('context')) return { status: 'MISLEADING', label: '脈絡不全' };
    if (found.has('supports')) return { status: 'SUPPORTED', label: '證據支持' };
    return { status: 'OUTDATED', label: '資訊過時' };
  }

  function searchLinks(query) {
    const q = encodeURIComponent(query.trim());
    return SEARCH_SITES.map(site => ({ name: site.name, url: site.url(q) }));
  }

  // Returns a normalized http(s) address, or '' if the text is not one.
  function webAddress(value) {
    try {
      const url = new URL(value.trim());
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function toMarkdown(report) {
    const lines = ['# ClaimLens 查核筆記', ''];
    if (report.sourceUrl) lines.push(`原文：${report.sourceUrl}`, '');
    report.claims.forEach((claim, index) => {
      lines.push(`## ${index + 1}. ${claim.text}`, '', `狀態：${claimStatus(claim).label}`, '');
      for (const item of claim.evidence) {
        lines.push(`- [${RELATIONSHIPS[item.relationship]}] ${item.title}${item.url ? ` ${item.url}` : ''}`);
        if (item.excerpt) lines.push(`  ${item.excerpt}`);
      }
      if (claim.evidence.length) lines.push('');
    });
    lines.push('狀態由查核者加入的來源決定，不代表絕對真偽。');
    return lines.join('\n');
  }

  const api = { extractClaims, splitSentences, findFlags, keywords, claimStatus, searchLinks, webAddress, toMarkdown, RULES, RELATIONSHIPS, MAX_CLAIMS };
  if (isNode) module.exports = api;
  else root.ClaimLensEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
