# 夜市彈珠霸

彈珠檯加拉霸機，可以直接在手機瀏覽器玩。純娛樂，沒有儲值或下注。

![遊戲畫面](screenshot.jpg)

## 玩法

- 按住畫面往下拉，放開發射。每輪三顆，不用等落袋就能射下一顆。
- 落在哪一格，就得那格的分數，並把那格的圖案塞進轉輪。同一輪再進同一格，分數加倍。
- 三顆打完，按三下停住三個轉輪。結果依塞出來的機率隨機決定。
- 兩個相同 3 倍，三連線 10 倍以上。星星是百搭，可以當任何圖案。
- 連線會點亮燈泡，集滿六顆就是「夜市大放送」，左右滑動可以傾斜檯面。
- 一局六攤，每過一攤選一個零件裝到檯子上。

## 在本機執行

沒有建置步驟，用任何靜態伺服器開啟即可：

```
python3 -m http.server
```

## 檔案

- `rules.js` 規則與分數，`physics.js` 彈珠物理，`main.js` 畫面與流程，`fx.js` 粒子，`audio.js` 音效。
- `lib/vendor.js` 是打包好的 [three.js](https://threejs.org/) 與 [planck.js](https://piqnt.com/planck.js/)（皆為 MIT 授權），打包來源是 `tools/vendor.js`。
- `tools/tune.mjs` 用模擬估計中獎率和過關率（需要 Node.js 與 `planck`）。
- 畫面以 OpenAI 圖像模型生成後裁切調整，配樂由程式合成。

## 新增主題

複製 `themes/night-market/`，換掉同檔名的圖和 `theme.js` 裡的文字與顏色，再修改 `main.js` 載入的主題路徑。
