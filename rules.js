// Warning signs ClaimLens looks for in a sentence. To add one, add an entry here
// and a matching case in test/rules.test.js.
//
//   id        stable name, saved in reports
//   label     short text shown on the claim card
//   ask       what the reader should check when this sign appears
//   patterns  the sign is present if any pattern matches
//   ignore    optional: text removed before matching, to avoid false hits
//   weight    how strongly this sign suggests the sentence is worth checking
(function (root) {
  const DATE = /(?:民國\s*)?\d{1,4}\s*年(?:\s*\d{1,2}\s*月)?(?:\s*\d{1,2}\s*[日號])?|\d{1,2}\s*月(?:\s*\d{1,2}\s*[日號])?|\d{4}[\/-]\d{1,2}(?:[\/-]\d{1,2})?/;

  const RULES = [
    {
      id: 'number', label: '具體數字', weight: 3,
      ask: '這個數字出自哪裡？計算的對象、期間和基準是什麼？',
      ignore: new RegExp(DATE.source, 'g'),
      patterns: [/\d/, /百分之/, /[一二三四五六七八九十兩幾數]+\s*(?:成|倍|萬|億)/]
    },
    {
      id: 'vague-source', label: '來源不明', weight: 3,
      ask: '是哪一份研究、哪一位專家？找得到原始出處嗎？',
      patterns: [
        /(?:研究|專家|科學家|醫師|醫生|學者|網友|外媒|媒體|報導|調查)[^，。]{0,6}(?:證實|指出|顯示|發現|表示|認為|警告|建議)/,
        /科學證實|據說|聽說|有人說|網傳|消息人士/
      ]
    },
    {
      id: 'cause', label: '因果關係', weight: 2,
      ask: '來源證明了因果，還是只觀察到兩件事同時出現？',
      patterns: [/導致|造成|引發|引起|使得|[能會]讓|可以讓|降低|提升|改善|預防|治療|治癒|有效/]
    },
    {
      id: 'date', label: '日期', weight: 2,
      ask: '日期正確嗎？後來有沒有更新、延期或取消？',
      patterns: [DATE]
    },
    {
      id: 'absolute', label: '絕對說法', weight: 2,
      ask: '有沒有例外？來源是否真的涵蓋所有情況？',
      patterns: [/所有|全部|每個人|任何人|一定|絕對|必定|百分之百|100\s*[%％]|完全|從來|永遠|唯一|根治|零風險/]
    },
    {
      id: 'comparison', label: '排名或比較', weight: 2,
      ask: '和誰比較？用的是同一個標準和同一段期間嗎？',
      patterns: [/最[高大多低少強快長]|全[球國台]第一|排名第|首度|史上|歷年/, /比[^，。]{1,12}(?:更|還要?|[高低多少])/]
    },
    {
      id: 'recency', label: '時間模糊', weight: 1,
      ask: '「最新」或「最近」是指什麼時候？這是不是舊聞？',
      patterns: [/最新|最近|近日|日前|昨[天日]|今[天日年]|剛剛|即將/]
    },
    {
      id: 'pressure', label: '催促轉傳', weight: 0,
      ask: '內容在催你轉傳或製造緊張，先查完再分享。',
      patterns: [/趕快|快轉|轉發|轉傳|分享出去|不轉不是|被刪|媒體不敢|緊急通知/]
    }
  ];

  // A sentence with one of these, and none of the signs in HARD_SIGNS, is treated as an opinion.
  const OPINION = /我覺得|我認為|個人認為|我喜歡|我討厭|真的很|好看|好吃|好聽|太棒|應該要/;
  const HARD_SIGNS = ['number', 'vague-source', 'cause', 'date'];

  const api = { RULES, OPINION, HARD_SIGNS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ClaimLensRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
