const test = require('node:test');
const assert = require('node:assert/strict');
const { extractClaims, splitSentences, keywords, claimStatus, searchLinks, webAddress, toMarkdown, MAX_CLAIMS } = require('../engine.js');

const claimWith = (...relationships) => ({ text: 'x', flags: [], evidence: relationships.map(relationship => ({ title: 't', relationship })) });

test('splits on Chinese and English sentence endings but keeps decimals whole', () => {
  assert.deepEqual(splitSentences('體溫升高 3.5 度。很危險！'), ['體溫升高 3.5 度。', '很危險！']);
  assert.deepEqual(splitSentences('It rose 3.5 percent. It then fell.'), ['It rose 3.5 percent.', 'It then fell.']);
  assert.deepEqual(splitSentences('他說：「會漲價。」大家很驚訝。'), ['他說：「會漲價。」', '大家很驚訝。']);
});

test('skips questions, repeats and very short pieces', () => {
  const { claims } = extractClaims('你相信嗎？地球是平的。地球是平的。對。');
  assert.deepEqual(claims.map(claim => claim.text), ['地球是平的']);
});

test('marks opinions, unless the sentence also states something checkable', () => {
  const [opinion, mixed] = extractClaims('我覺得這部電影很好看。我覺得房價去年漲了 20%。').claims;
  assert.equal(opinion.opinion, true);
  assert.equal(mixed.opinion, false);
});

test('reports sharing pressure without listing it as a claim', () => {
  const result = extractClaims('地球是平的。趕快轉發給家人。');
  assert.equal(result.pressure, true);
  assert.deepEqual(result.claims.map(claim => claim.text), ['地球是平的']);
});

test('keeps the most checkable sentences in their original order and counts the rest', () => {
  const plain = Array.from({ length: MAX_CLAIMS }, (_, i) => `第${'甲乙丙丁戊己庚辛'[i]}間店在台北市區。`).join('');
  const { claims, skipped } = extractClaims(plain + '研究證實喝茶能讓壽命增加 10 年。');
  assert.equal(claims.length, MAX_CLAIMS);
  assert.equal(skipped, 1);
  assert.match(claims.at(-1).text, /^研究證實/);
});

test('search words keep the topic and drop filler', () => {
  const words = keywords('最新研究已證實，每天喝兩杯咖啡能讓記憶力提升 40%');
  assert.match(words, /咖啡/);
  assert.doesNotMatch(words, /最新|研究|證實|提升/);
});

test('status comes only from the sources added', () => {
  const status = (...relationships) => claimStatus(claimWith(...relationships)).status;
  assert.equal(status(), 'UNVERIFIED');
  assert.equal(status('supports'), 'SUPPORTED');
  assert.equal(status('contradicts', 'context'), 'CONTRADICTED');
  assert.equal(status('supports', 'context'), 'MISLEADING');
  assert.equal(status('outdated'), 'OUTDATED');
  assert.equal(status('supports', 'outdated'), 'SUPPORTED');
  assert.equal(claimStatus(claimWith('supports', 'contradicts')).label, '來源不一致');
  assert.equal(claimStatus({ ...claimWith(), opinion: true }).status, 'OPINION');
});

test('search links encode the query', () => {
  for (const { url } of searchLinks('咖啡 & 茶')) {
    assert.ok(url.startsWith('https://'));
    assert.ok(url.includes(encodeURIComponent('咖啡 & 茶')));
  }
});

test('only web addresses are accepted as sources', () => {
  assert.equal(webAddress(' https://example.com/a '), 'https://example.com/a');
  assert.equal(webAddress('javascript:alert(1)'), '');
  assert.equal(webAddress('not a url'), '');
});

test('the copied report lists each claim, its status and its sources', () => {
  const text = toMarkdown({ sourceUrl: 'https://example.com/post', claims: [
    { text: '地球是平的', flags: [], evidence: [{ title: '太空總署', url: 'https://example.com/earth', relationship: 'contradicts', excerpt: '地球是圓的' }] }
  ] });
  assert.match(text, /原文：https:\/\/example\.com\/post/);
  assert.match(text, /地球是平的[\s\S]*狀態：證據矛盾[\s\S]*太空總署 https:\/\/example\.com\/earth[\s\S]*地球是圓的/);
});
