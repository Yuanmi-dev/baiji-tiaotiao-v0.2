# 白雞跳跳 v0.2

短局蓄力跳躍的可試玩雛形。公開示範：https://yuanmi-dev.github.io/baiji-tiaotiao-v0.2/

儲存庫：https://github.com/Yuanmi-dev/baiji-tiaotiao-v0.2  
這是 GitHub Pages 示範站，不是正式官網，也不會部署到 yuanmi.tw。v0.1 在上一層目錄的 `index.html`，請不要覆蓋它。

## 架構

以 `index.html` 為主（vanilla JS；玩法、物理與 UI 仍由原本的 Canvas 2D 負責），背景圖在 `assets/bg/`，音效與配樂在 `assets/audio/`。

### 3D 畫面（Sculta 建模）

- 世界畫面改為 Three.js 3D 場景：`assets/baiji3d.js`（ES module）在原本的 2D 畫布後方放入 WebGL 畫布，每一幀讀取遊戲狀態來擺放角色、跳台與背景；物理、關卡、每日種子、天氣、存檔與 UI 流程不變。2D 畫布只疊天氣粒子、蓄力條、分數與選單卡片。
- 3D 模型由 Sculta 建置，`.sculta` 原始檔與 `.glb` 都在 `assets/models/`：
  - `baiji-chick`：圓滾滾白雞（紅雞冠、黃嘴、小翅膀、小腳、黑豆眼）。蓄力時壓扁、起跳拉伸、落地彈一下，跑步時雙腳交替、翅膀輕拍。
  - `baiji-platforms`：五款可調寬度的跳台（草皮小島、木樁、奶油小凳、圓石台、野餐墊方塊），每款分成左端蓋、中段、右端蓋，中段依平台寬度拉伸，端蓋保持圓角。
  - `baiji-decor`：果樹、小屋、白色籬笆、灌木、三種小花與草叢，放在跳台後方當背景。
- 鏡頭為斜側上方的透視 2.5D，水平距離判斷與原本一致。月球／火星等天氣以天空色調、光線與材質換色區分。
- Three.js r170 只放必要檔案在 `vendor/`（`three.module.min.js`、`addons/loaders/GLTFLoader.js`、`addons/utils/BufferGeometryUtils.js`、`LICENSE`），以相對路徑 importmap 載入，GitHub Pages 子路徑可直接使用。
- 載入期間顯示「載入 3D 場景中…」；若 WebGL 不可用或 `.glb` 載入失敗，會自動退回原本的 2D 畫面，不會黑屏。
- 重新產生模型：在 `assets/models/` 內執行 `npx -y sculta-3d eval --strict --scene --out X.glb < X.sculta`。

玩法、每日種子、天氣物理、畫面、音效與廣告呼叫點都在同一份遊戲文件裡（Ad Placement API 規定廣告標籤與遊戲畫布要在同一份文件）。

- 邏輯解析度 390×844，實際畫面依高度縮放並橫向延伸。
- 物理以固定 60 tick 模擬；關卡由台北時間（Asia/Taipei）日期種子決定，同一天同一關。
- 廣告採廣告平台的 Ad Placement API（H5 遊戲廣告）預埋 `adBreak` / `adConfig`。尚無廣告帳號時不要填 publisher id；預設 `CFG.ADS_ENABLED` 為關閉，開啟時走 `data-adbreak-test="on"` 測試模式。沒有廣告、被擋或回呼失敗時，遊戲會照常進行。

## 怎麼玩

按住蓄力、放開起跳。角色自動向前跑，跑到台邊仍按著會以當前力道自動起跳。觸控、滑鼠、空白鍵／上鍵都可用。右上角可關震動與聲音（聲音狀態存在 `localStorage` 鍵 `baijiMute.v02`；預設音量較低，第一次點擊後才解鎖 Web Audio）。月球與火星關卡仍用原本的程序地形，其他天氣會在同一組背景上加色調。

死掉後可再點重來；若測試廣告流程有開，也可「看廣告接續目前分數」（每局限一次，從最近安全平台重生並重跑倒數）。

## CFG 重要參數

都寫在 `index.html` 開頭的 `CFG` 物件：

| 參數 | 說明 |
| --- | --- |
| `GRAVITY`、`JUMP_VY_MIN`／`MAX`、`FALL_GRAVITY_MUL` | 重力與起跳；目前不要隨便改滯空手感 |
| `CHARGE_MS`、`RUN_SPEED` | 蓄滿時間、跑速 |
| `RAMP_PLATFORMS`、`REACTION_S`、`MIN_PLATFORM_LEN_FOR_CHARGE` | 前段暖身：前 6 台要夠長，才能反應並蓄滿 |
| `COUNTDOWN_S` | 開始與重開前的倒數 |
| `ADS_ENABLED` | 是否啟用廣告呼叫。正式投放前請保持 `false` |
| `ADS_TEST_MODE` | `true` 時加上 `data-adbreak-test="on"`，只顯示測試廣告 |
| `ADS_CLIENT` | 日後填入 `ca-pub-…`。現在請留空 |
| `ADS_INTERSTITIAL_EVERY` | 每完成 N 局，下一次倒數前插一次 interstitial（預設 3） |

## URL 參數

可組合使用，例如 `?weather=ice&debug=1&fakead=1`。

| 參數 | 說明 |
| --- | --- |
| `weather` | 強制天氣，如 `moon`、`ice`、`tailwind`、`storm` |
| `tod` | 強制時段視覺（`dawn`／`morning`／`noon`／`golden`／`sunset`／`dusk`／`night`），不改物理 |
| `fx` | 畫面品質：`high`／`medium`／`low`，不改物理 |
| `debug` | `1` 時顯示調參資訊（種子、蓄力、跳高、缺口） |
| `fakead` | `1` 時用本機模擬廣告流程，不向 Google 發請求；建議搭配 `debug=1` |
| `ads` | `1` 強制開啟廣告呼叫（仍受測試模式與空的 client 限制）；`0` 強制關閉 |

## 部署

1. 先 `git pull --rebase`，再改檔，一般 `git push`，不要 force push。
2. 把 `index.html`（以及 README、run-log）提交到本儲存庫的 `main`。GitHub Pages 由此分支發布。
3. 不要部署到 yuanmi.tw 或其他正式網域，除非另行決定。
4. 本機預覽可用 `python3 -m http.server 8000`，瀏覽器打開 `http://localhost:8000/`。測試廣告流程請用 `http://localhost:8000/?debug=1&fakead=1`。

要換成正式 AdSense 時：申請並通過 AdSense／H5 遊戲廣告、取得 `ca-pub-` 編號，填入 `CFG.ADS_CLIENT`，將 `ADS_ENABLED` 設為 `true`，並在確定可投放後把 `ADS_TEST_MODE` 改為 `false`（同時不要再輸出 `data-adbreak-test="on"`）。網域要加到 AdSense 網站，且廣告標籤必須與遊戲在同一份文件（若用 iframe 包住遊戲，標籤要放在 iframe 內，並加上 `allow="autoplay"`）。

驗證紀錄見 `run-log.md`。

## 2026-12-22 場景豐富度、貼地修正與介面統一

**新玩法（都不改「按住蓄力、放開起跳」）**
- 彈簧台（粉紅圓墊）：從上面起跳初速 ×1.3，下一座自動接長距離缺口。
- 浮雲台（移動）：平台以基準高度上下漂浮，白雞跟著走；缺口以基準高度計算。
- 易碎台（沙色裂紋）：落地約 0.45 秒後碎裂，白雞用當下蓄力自動起跳，所以落地就要按住；坡道段不出現，寬度限制在 110–150。
- 金蛋：沿「落在下一座正中央」的跳躍弧線放置，吃到加分並有音效與浮字。
- 完美落點 Fever：落在平台中線 ±22% 內算完美，連續 3 次進入 Fever，期間完美加分加倍，有 FEVER 標籤、畫面邊緣光暈、白雞光環與音效。
- 8 個關卡各有天氣與機制組合（見 `assets/modes.js` 的 `LEVELS`）；無盡與每日挑戰（台北日期種子）混合所有機制。
- 逆風很強時蓄滿反而飛得更近，生成缺口時會用 `canLandOn(prev, next, 10)` 驗證落點離平台邊緣至少 10 px，不通過就縮短缺口。

**樹木房子飄在半空的修正**
原因是景物底部放在固定高度，下方沒有與景物同深度的地面，前景草帶又更低更靠前，鏡頭一轉就看起來懸空。現在是連續草地，景物底部一律貼 `GROUND_Y`，每個景物都有接觸陰影，山丘拉高，`DEATH_Y` 降到 770 讓掉下去也落在草地上。`window.__BAIJI3D__.debugDecor()` 會列出每個景物與地面的間距（實測在 −0.06 到 +0.02 之間（單位為場景座標，不到 1 px））。

**介面**
介面版型與「綠燈放行」一致（圓角、陰影、字型、安全區），保留白雞的粉彩色。首頁是由下往上的蜿蜒關卡地圖（`assets/levelmap.js`），頂列只有標題、總星數、聲音；節點點開底部小視窗；頂端兩個終點站是無盡模式與每日挑戰（通關第 8 關後開放）。遊戲中的 HUD 膠囊、暫停視窗與過關／失敗視窗都用同一套樣式，失敗視窗一鍵「馬上重來」。樣式在 `assets/ui.css`、關卡與 DOM 在 `assets/modes.js`。存檔鍵 `baijiStore.v03`。

測試：390×844 的 Playwright，8 關用內建機器人全部通關，主控台與頁面錯誤 0；地圖捲動、節點小視窗、上鎖提示、暫停、失敗重來、過關下一關、無盡與每日都測過。截圖見 `screenshots/`。v0.1 未改。
