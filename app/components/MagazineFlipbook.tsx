"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { contents, detectLayout, type Layout } from "./magazineContents";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

const PDF_URL = "/muzha.pdf";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

type FlipBookHandle = {
  pageFlip: () => {
    turnToPage: (index: number) => void;
    flipNext: () => void;
    flipPrev: () => void;
  };
};

type MagazineFlipbookProps = {
  onClose: () => void;
  // -2 explicitly resumes, -1 opens the cover, 0 and above target folios.
  start: number;
};

const PAGE_RATIO = 1.414;
const MAX_PAGE_WIDTH = 500;

export default function MagazineFlipbook({
  onClose,
  start,
}: MagazineFlipbookProps) {
  const [thumbs, showThumbs] = useState(false);
  const [single, setSingle] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [marked, setMarked] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [numPages, setNumPages] = useState(0);
  const [loadProgress, setLoadProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);

  const [pageWidth, setPageWidth] = useState(300);
  const [pageHeight, setPageHeight] = useState(424);
  const [renderPixelRatio, setRenderPixelRatio] = useState(1.5);
  const [isMobile, setIsMobile] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const [error, setError] = useState("");

  const bookRef = useRef<FlipBookHandle | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // 根據實際閱讀器空間等比例計算尺寸
  const updateSize = useCallback(() => {
    const wrap = wrapRef.current;
    const viewport = viewportRef.current;

    if (!wrap || !viewport) return;

    const mobile = single || viewport.clientWidth <= 768;

    const availableWidth = Math.max(0, viewport.clientWidth - 12);

    const availableHeight = Math.max(0, viewport.clientHeight - 12);

    if (!availableWidth || !availableHeight) return;

    const pageCount = mobile ? 1 : 2;

    const widthFromScreen = availableWidth / pageCount;

    const widthFromHeight = availableHeight / PAGE_RATIO;

    const width = Math.max(
      1,
      Math.floor(Math.min(widthFromScreen, widthFromHeight, MAX_PAGE_WIDTH)),
    );

    const height = Math.floor(width * PAGE_RATIO);

    setIsMobile(mobile);
    setPageWidth(width);
    setPageHeight(height);
    setIsReady(true);
  }, [single]);

  useEffect(() => {
    const updateDisplay = () => {
      updateSize();

      const deviceRatio = window.devicePixelRatio || 1;

      // 最低 2 倍，最高 3 倍
      // 避免高解析度螢幕產生模糊，
      // 同時限制記憶體使用量。
      const ratio = Math.min(3, Math.max(2, deviceRatio));

      setRenderPixelRatio(ratio);
    };

    updateDisplay();

    const observer = new ResizeObserver(updateDisplay);
    if (viewportRef.current) observer.observe(viewportRef.current);
    window.addEventListener("resize", updateDisplay);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateDisplay);
    };
  }, [updateSize]);

  const [layout, setLayout] = useState<Layout>({
    spread: false,
    toc: 3,
    early: false,
  });
  const sections = contents(layout.early);
  const { toc, spread } = layout;
  const [returnTo, setReturnTo] = useState(0);
  const atContents =
    currentPage === toc ||
    currentPage === toc + 1 ||
    (!isMobile && currentPage + 1 === toc);
  function jump(index: number) {
    if (index < 0 || index >= numPages) return;
    showThumbs(false);
    bookRef.current?.pageFlip()?.turnToPage(index);
    viewportRef.current?.scrollTo(0, 0);
  }

  async function onDocumentLoadSuccess(
    pdf: Parameters<typeof detectLayout>[0],
  ) {
    const detected = await detectLayout(pdf).catch(() => ({
      spread: false,
      toc: 3,
      early: false,
    }));
    setLayout(detected);
    setNumPages(detected.spread ? pdf.numPages * 2 : pdf.numPages);
    let leaf = start === -1 ? 0 : detected.toc + start - 2;
    try {
      if (start === -2) leaf = Number(localStorage.getItem("ft-last") || 0);
      setMarked(JSON.parse(localStorage.getItem("ft-marks") || "[]"));
    } catch {}
    setCurrentPage(
      leaf >= 0 && leaf < (detected.spread ? pdf.numPages * 2 : pdf.numPages)
        ? leaf
        : 0,
    );
    setLoadProgress(100);
    setError("");
  }

  useEffect(() => {
    if (numPages && currentPage > 0)
      try {
        localStorage.setItem("ft-last", String(currentPage));
      } catch {}
  }, [numPages, currentPage]);
  function toggleMark() {
    const next = marked.includes(currentPage)
      ? marked.filter((i) => i !== currentPage)
      : [...marked, currentPage].sort((a, b) => a - b);
    setMarked(next);
    try {
      localStorage.setItem("ft-marks", JSON.stringify(next));
    } catch {}
  }
  const pageName = (i: number) =>
    i === 0
      ? "封面"
      : i === numPages - 1
        ? "封底"
        : i < toc
          ? "卷首 " + i
          : "P." + (i - toc + 2);
  function onDocumentLoadError(error: Error) {
    console.error("[PDF 載入失敗]", error);

    setError("Sorry...目前雜誌電子版暫時無法載入。請確認您的網路連線。");
  }

  // 鍵盤左右方向鍵翻頁
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;

      if (
        target?.tagName === "SELECT" ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === "ArrowRight") {
        bookRef.current?.pageFlip().flipNext();
      }

      if (event.key === "ArrowLeft") {
        bookRef.current?.pageFlip().flipPrev();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="magazine-book-wrap" ref={wrapRef}>
      {numPages > 0 && (
        <div className="tools">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.namedItem(
                "folio",
              ) as HTMLInputElement;
              jump(Number(input.value) + toc - 2);
              input.value = "";
            }}
          >
            <input
              type="number"
              name="folio"
              min="1"
              max="183"
              placeholder="頁碼"
              required
              aria-label="印刷頁碼"
            />
            <button>前往</button>
          </form>
          <button onClick={() => jump(0)}>封面</button>
          <button aria-expanded={thumbs} onClick={() => showThumbs(!thumbs)}>
            {thumbs ? "收起縮圖" : "縮圖"}
          </button>
          <button className="desk" onClick={() => setSingle(!single)}>
            {single ? "雙頁" : "單頁"}
          </button>
          <button onClick={() => setZoom(!zoom)}>
            {zoom ? "縮小" : "放大"}
          </button>
          <button onClick={toggleMark}>
            {marked.includes(currentPage) ? "移除書籤" : "＋書籤"}
          </button>
          {marked.length > 0 && (
            <select
              aria-label="書籤"
              value=""
              onChange={(e) => jump(+e.target.value)}
            >
              <option value="" disabled>
                書籤
              </option>
              {marked.map((i) => (
                <option key={i} value={i}>
                  {pageName(i)}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={async () => {
              const url =
                location.href.split("#")[0] + "#read-" + (currentPage + 1);
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              } catch {
                window.prompt("複製頁面連結", url);
              }
            }}
          >
            {copied ? "已複製" : "分享"}
          </button>
          <button
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen();
              else if (document.fullscreenEnabled)
                wrapRef.current?.parentElement
                  ?.requestFullscreen()
                  .catch(() => window.open(PDF_URL));
              else window.open(PDF_URL);
            }}
          >
            全螢幕
          </button>
        </div>
      )}
      {thumbs && (
        <div className="thumbs" aria-label="頁面縮圖">
          {Array.from({ length: numPages }, (_, i) => (
            <button
              key={i}
              aria-current={i === currentPage}
              onClick={() => jump(i)}
            >
              <img loading="lazy" src={"/thumb/" + i + ".jpg"} alt="" />
              {pageName(i)}
            </button>
          ))}
        </div>
      )}
      <div
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest("button")) setZoom(!zoom);
        }}
        className={"magazine-book-viewport" + (zoom ? " zoomed" : "")}
        ref={viewportRef}
      >
        {error ? (
          <div className="reader-error" role="alert">
            <p>{error}</p>

            <a href={PDF_URL} target="_blank" rel="noreferrer">
              直接開啟雜誌 PDF
            </a>
          </div>
        ) : (
          <Document
            file={PDF_URL}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            onSourceError={(error) => {
              console.error("[PDF 來源錯誤]", error);
            }}
            onLoadProgress={({ loaded, total }) => {
              if (total > 0) {
                setLoadProgress(
                  Math.min(99, Math.round((loaded / total) * 100)),
                );
              }
            }}
            loading={
              <div className="reader-progress">
                <p>正在載入雜誌…… {loadProgress}%</p>

                <div
                  className="reader-progress-track"
                  role="progressbar"
                  aria-label="雜誌下載進度"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={loadProgress}
                >
                  <div
                    className="reader-progress-fill"
                    style={{
                      width: `${loadProgress}%`,
                    }}
                  />
                </div>

                <p className="reader-progress-note">正在準備雜誌檔案，請稍候</p>
              </div>
            }
            error={
              <p className="reader-error">
                PDF 載入失敗，請確認檔案網址與格式。
              </p>
            }
          >
            {numPages > 0 && isReady && (
              <HTMLFlipBook
                key={`${zoom}-${pageWidth}-${pageHeight}-${isMobile}-${numPages}`}
                ref={bookRef}
                width={pageWidth}
                height={pageHeight}
                size="fixed"
                minWidth={1}
                maxWidth={MAX_PAGE_WIDTH}
                minHeight={1}
                maxHeight={Math.ceil(MAX_PAGE_WIDTH * PAGE_RATIO)}
                showCover={true}
                mobileScrollSupport={false}
                useMouseEvents={!zoom}
                clickEventForward={true}
                drawShadow={true}
                flippingTime={700}
                usePortrait={isMobile}
                startPage={currentPage}
                className="magazine-flipbook"
                style={{
                  margin: "0 auto",
                  maxWidth: isMobile ? pageWidth : pageWidth * 2,
                }}
                startZIndex={0}
                autoSize={true}
                maxShadowOpacity={0.35}
                showPageCorners={true}
                disableFlipByClick={false}
                swipeDistance={30}
                onFlip={(event: { data: number }) => {
                  setCurrentPage(event.data);
                }}
              >
                {Array.from({ length: numPages }, (_, index) => {
                  const shouldRender = Math.abs(index - currentPage) <= 3;

                  return (
                    <div
                      className="magazine-page"
                      key={index}
                      data-page-number={index + 1}
                    >
                      {shouldRender ? (
                        <Page
                          className={
                            spread ? (index % 2 ? "ft-left" : "ft-right") : ""
                          }
                          pageNumber={
                            spread
                              ? index === numPages - 1
                                ? 1
                                : Math.ceil(index / 2) + 1
                              : index + 1
                          }
                          width={spread ? 2 * pageWidth : pageWidth}
                          devicePixelRatio={renderPixelRatio}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                          loading={<div className="page-loading" />}
                          onRenderError={(error) => {
                            console.error(
                              `[PDF 第 ${index + 1} 頁] 繪製失敗`,
                              error,
                            );
                          }}
                        />
                      ) : (
                        <div className="page-loading" />
                      )}
                      {shouldRender &&
                        sections[index - toc]?.map(
                          ({ name, folio, x, y, w, h }) => (
                            <button
                              type="button"
                              key={folio}
                              className="ft-toc-link"
                              aria-label={name + "，第 " + folio + " 頁"}
                              title={name + " · P." + folio}
                              style={{
                                left: x + "%",
                                top: y / 7.285 + "%",
                                width: w + "%",
                                height: h / 7.285 + "%",
                              }}
                              onClick={() => {
                                setReturnTo(index - toc);
                                jump(toc + folio - 2);
                              }}
                            />
                          ),
                        )}
                    </div>
                  );
                })}
              </HTMLFlipBook>
            )}
          </Document>
        )}
      </div>

      {numPages > 0 && !error && (
        <p className="reader-page-count" aria-live="polite">
          {atContents
            ? "點選篇名或頁碼，直接閱讀"
            : currentPage === 0
              ? "封面 · 點選「目次」快速選篇"
              : currentPage === numPages - 1
                ? "封底"
                : currentPage < toc
                  ? "卷首"
                  : "印刷頁碼 " +
                    (currentPage - toc + 2) +
                    " · 電子版 " +
                    (currentPage + 1) +
                    " / " +
                    numPages}
        </p>
      )}

      <div className="reader-page-controls">
        <button
          type="button"
          onClick={() => bookRef.current?.pageFlip().flipPrev()}
          aria-label="上一頁"
        >
          ← 上一頁
        </button>

        {numPages > toc + 1 && (
          <button
            type="button"
            className="ft-toc-return"
            onClick={() => jump(toc + (isMobile && !atContents ? returnTo : 0))}
          >
            目次
          </button>
        )}
        <button
          type="button"
          className="reader-exit-button"
          onClick={onClose}
          aria-label="離開電子雜誌閱讀器"
        >
          離開
        </button>

        <button
          type="button"
          onClick={() => bookRef.current?.pageFlip().flipNext()}
          aria-label="下一頁"
        >
          下一頁 →
        </button>
      </div>
    </div>
  );
}
