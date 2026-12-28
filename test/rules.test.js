const test = require('node:test');
const assert = require('node:assert/strict');
const { findFlags, RULES } = require('../engine.js');

// For each rule: sentences that should show the sign, and sentences that should not.
const CASES = {
  number: { yes: ['記憶力提升 40%', '產量增加三倍', '影響兩萬人'], no: ['政策於 10 月 1 日生效', '這項政策已經取消'] },
  'vague-source': { yes: ['最新研究已證實這件事', '專家警告不要食用', '網傳這家店要關門'], no: ['他正在讀研究所', '地球是平的'] },
  cause: { yes: ['喝茶能讓人長壽', '這種食物會導致過敏'], no: ['這家店在台北'] },
  date: { yes: ['政策於 10 月 1 日生效', '該法於 2024 年通過', '公告日期為 2026-05-01'], no: ['影響 200 萬人'] },
  absolute: { yes: ['對所有人都安全', '絕對不會漲價'], no: ['多數人不受影響'] },
  comparison: { yes: ['台灣最高的山', '台灣是全球第一的生產國', '今年比去年更熱'], no: ['這座山很高'] },
  recency: { yes: ['最新規定如下', '政府日前宣布'], no: ['該法於 2024 年通過'] },
  pressure: { yes: ['趕快告訴家人', '請轉發給朋友'], no: ['這家店在台北'] }
};

for (const rule of RULES) {
  test(`rule: ${rule.id}`, () => {
    const cases = CASES[rule.id];
    assert.ok(cases, `add test cases for the rule "${rule.id}"`);
    assert.ok(rule.label && rule.ask, 'a rule needs a label and a question');
    for (const text of cases.yes) assert.ok(findFlags(text).includes(rule.id), `should flag: ${text}`);
    for (const text of cases.no) assert.ok(!findFlags(text).includes(rule.id), `should not flag: ${text}`);
  });
}
