# 食話食說 Foodie Talks 木柵篇 V6

閱讀雜誌與翻閱雜誌一律從封面開啟。只有「繼續上次閱讀」會載入上次閱讀的位置。
這份 Next.js 專案可獨立產生靜態網站。完整完稿、店家照片、字體及手繪地圖均收錄在 public。請確認出版及攝影授權後再對外公開。不要將專案壓縮檔當作網頁上傳。

## 本機預覽

使用 Node.js 20 與 npm，解壓後在 package.json 所在目錄執行以下指令。

    npm ci --ignore-scripts
    npm run dev

## 建置

執行 npm run build。靜態成品位於 out。可在 out 目錄執行 python -m http.server 8000 預覽。原站網址取決於 Vercel 專案設定，請保留既有正式專案。建議先用預覽分支檢查網站，再合併至正式分支。

## 內容維護

- app/data/guideShops.ts 管理店名、分類、照片與說明。app/data/guideStories.ts 與 guideShops.ts 保留原採訪文字。
- app/data/shops.ts 管理地址、營業時間與地圖位置。沿用原站採訪資訊，沒有即時查詢。已終止營業的店家保留訪談並排除抽選。
- app/data/editorial.ts 管理特輯導讀、封面與紙本頁碼。app/components/magazineContents.ts 管理目次熱區。
- public/muzha.pdf 是 FINAL 4 雙頁壓縮完稿。封底與封面在第一個跨頁。更換版本時需同步重建 public/thumb、校對目次和跨頁偏移。
- 保留 #home、#food-guide、#food-map、#shop-list、#publication。#shop-15、#feature-3 與 #read-96 分別定位店家、特輯與電子頁序。
- 收藏、書籤與閱讀進度只存在個別瀏覽器和網域，私人預覽與正式站的紀錄不共用。
