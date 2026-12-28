# ClaimLens Local

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**繁體中文** | [English](README.en.md)

**查主張，看證據。**

**[開啟線上示範](https://steventeng2022.github.io/claimlens-local/)**

ClaimLens 幫你在分享貼文或文章之前先查一查。貼上文字，它會拆出主張、指出該確認的地方，並帶你到事實查核網站。你加入找到的來源，它就整理成報告。

全部在瀏覽器內執行，不需要 API 金鑰、帳號、伺服器或 AI 模型，也不會上傳你的文字。

這是 [ClaimLens](https://github.com/steventeng2022/claimlens) 的無 API 版本；原版使用 OpenAI API 搜尋證據。

## 功能

- 把文字拆成最多八項主張，並把主觀意見分開。
- 標出八種警訊，例如來源不明、絕對說法、因果關係，每一種都附上該確認的問題。
- 建議搜尋字詞，並連到台灣事實查核中心、MyGoPen、Cofacts、Google 事實查核、Google 學術搜尋與政府網站。
- 依你加入的來源決定主張狀態：證據支持、證據矛盾、脈絡不全、資訊過時或尚無證據。
- 可把報告複製成 Markdown，瀏覽器會保留最近 12 份。

ClaimLens 不判定真假。警訊代表「值得查證」，不代表「這是假的」。

## 開始使用

用瀏覽器開啟 `index.html` 即可，不必安裝或建置。點選示範案例可以看到完整報告。

執行測試需要 Node.js 20 以上：

```bash
npm test
```

## 運作方式

| 檔案 | 用途 |
| --- | --- |
| `rules.js` | 警訊規則，以清單撰寫，方便新增 |
| `engine.js` | 拆句、套用規則、計算狀態與搜尋連結，不含頁面程式 |
| `app.js` | 頁面：顯示、表單與儲存的報告 |
| `test/` | 規則與分析引擎的測試 |

**新增警訊：**在 `rules.js` 加一筆規則，並在 `test/rules.test.js` 加上例句。規則沒有例句時，測試會失敗。

## 限制

- 規則比對的是用詞，不是語意，會漏掉一些主張，也會標到無害的句子。準確率尚未量測。
- 無法從網址讀取網頁內容，請直接貼上文字。
- 點開搜尋連結時，搜尋字詞會送到該網站。頁面也會從 Google Fonts 載入字型。
- 報告只存在同一個瀏覽器裡。

## 參與貢獻

歡迎回報問題、改善文件與提交 PR，詳見 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 授權

原創程式碼與文件採用 [MIT License](LICENSE)，© 2026 steventeng2022。散布時保留版權與授權聲明。

字型與連結的來源維持各自的授權與條款。
