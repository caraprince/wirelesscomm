# wirelesscomm

無線通訊鏈路 3D 教材。先看整條鏈路的全景，再點選任一站，先看給初學者的動畫，再看原理、公式，以及標上公式符號的互動 3D 圖。中英文可以隨時切換。

An interactive 3D lesson on the wireless link, in Chinese and English: https://caraprince.github.io/wirelesscomm/?lang=en

線上版：https://caraprince.github.io/wirelesscomm/

## 內容

| 區段 | 站 |
|---|---|
| 發射端 | 編碼與交錯、調變、脈衝成形、OFDM、多重存取、天線陣列 |
| 無線通道 | 鏈路預算、陰影衰落、小尺度衰落、Doppler、延遲擴散 |
| 接收端 | 分集、等化與 Viterbi、偵測與錯誤率、容量 |
| 系統與新技術 | 細胞規劃、MIMO 與大規模 MIMO、NOMA、毫米波、D2D |
| 綜合 | 整條鏈串題：從發射功率算到錯誤率 |

點公式裡的符號，3D 圖上對應的位置會亮起；反過來點圖上的標籤也可以。

## 修改

原始檔在 `src/`，不要直接改 `index.html`。改好後執行（只需要 Python）：

```powershell
python src/build.py
```

| 檔案 | 內容 |
|---|---|
| `src/js/stages-tx.js`、`stages-ch.js`、`stages-rx.js`、`stages-sys.js` | 各站的文字、公式、參數和 3D 圖 |
| `src/js/anim.js` | 每一站開頭的動畫，字幕中英文寫在一起 |
| `src/js/lang-en.js` | 其餘文字的英文對照 |
| `src/js/lang.js` | 語言切換 |
| `src/js/pano.js` | 全景和整條鏈串題 |
| `src/js/math.js` | 計算 |
| `src/js/g3d.js` | 3D 小工具和配色 |
| `src/js/app.js` | 操作介面 |
| `src/js/stats.js` | Google Analytics，只在本站網址啟用；架自己的版本時請換成自己的 ID 和網址 |
| `src/style.css`、`src/template.html` | 版面 |
| `src/blogger-embed.html` | 嵌進 Blogger 的程式碼 |

網址後面可以直接指定某一站，例如 `#fading/out`；加上 `?lang=en` 或 `?lang=zh` 可以指定語言。沒有指定時，瀏覽器的語言清單裡有中文就用中文，否則用英文；使用者切換過就記住選擇。

改中文字句時，`src/js/lang-en.js` 裡對應的那一條也要一起改，否則英文版會顯示中文。

## 授權

Copyright 2026 caraprince

本專案的程式碼、文字和圖形採 [Apache License 2.0](LICENSE) 授權，著作權聲明見 [NOTICE](NOTICE)。

內含的 three.js 和 KaTeX 採 MIT License，條款見 [THIRD-PARTY.md](THIRD-PARTY.md)。參考的課本不在本專案內，也不受這份授權涵蓋。
