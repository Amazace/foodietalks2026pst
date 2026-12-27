"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { places, topics, slides } from "./data/editorial";
import { meals } from "./data/guideShops";
const Book = dynamic(() => import("./components/MagazineFlipbook"), {
  ssr: false,
  loading: () => <p>正在準備木柵篇…</p>,
});
type Place = (typeof places)[number];
const pad = (n: number) => String(n).padStart(2, "0");
const photo = (src: string) => "/journal/" + src + ".jpeg";
const links = [
  ["food-guide", "飲食指南"],
  ["food-map", "美食地圖"],
  ["features", "深度特輯"],
  ["about", "關於我們"],
];
const paths = {
  heart:
    "M12 21S2 15 2 8.5A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 3.5C22 15 12 21 12 21Z",
  book: "M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14",
  right: "M3 12h18m-7-7 7 7-7 7",
  left: "M21 12H3m7 7-7-7 7-7",
  pin: "M12 22Q4 13 4 9a8 8 0 0 1 16 0q0 4-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  menu: "M2 7h20M2 16h20",
  close: "M4 4l16 16M20 4 4 20",
  dice: "M6 2h12q4 0 4 4v12q0 4-4 4H6q-4 0-4-4V6q0-4 4-4M7 7h.5M16 7h.5M12 12h.5M7 17h.5M16 17h.5",
};
function I({ n }: { n: keyof typeof paths }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[n]} />
    </svg>
  );
}
function Brand() {
  return (
    <a href="#home" className="brand">
      <svg
        viewBox="0 0 64 55"
        width="45"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <path d="M3 27Q32 32 61 27Q57 48 32 48Q7 48 3 27ZM22 52h20M8 23q14-4 37-1M25 19q-7-4 3-11M35 17q-6-5 2-14M43 20q-6-4 3-11M45 26 60 8M51 26 63 14" />
      </svg>
      <span>
        食話食說<small>FOODIE TALKS</small>
      </span>
    </a>
  );
}
function Section({ label, title }: { label: string; title: string }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <h2>{title}</h2>
    </div>
  );
}
function go(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
}
function saveLocal(key: string, val: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}
function Sheet({
  title,
  close,
  children,
  kind = "",
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  kind?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={kind}
      onScroll={(e) => {
        const a = e.currentTarget;
        a.style.setProperty(
          "--progress",
          (100 * a.scrollTop) / Math.max(1, a.scrollHeight - a.clientHeight) +
            "%",
        );
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <button className="circle x" aria-label="關閉" onClick={close}>
          <I n="close" />
        </button>
        {kind.includes("article") && <div className="progress" />}
        {children}
      </div>
    </dialog>
  );
}
function Gallery({ shop: s }: { shop: Place }) {
  const [i, set] = useState(0),
    [large, expand] = useState(false);
  const touch = useRef<number[]>([]);
  const count = s.images.length;
  const move = useCallback(
    (d: number) => set((k) => (k + d + count) % count),
    [count],
  );
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [move]);
  const pic = <img src={s.images[i]} alt={s.imageAlts[i]} draggable={false} />;
  const controls = (
    <div className="row galleryBar">
      <button aria-label="上一張照片" onClick={() => move(-1)}>
        <I n="left" />
      </button>
      <span aria-live="polite">
        {s.imageAlts[i]}　{pad(i + 1)} / {pad(count)}
      </span>
      <button aria-label="下一張照片" onClick={() => move(1)}>
        <I n="right" />
      </button>
    </div>
  );
  return (
    <div
      className="gallery"
      onTouchStart={(e) => {
        touch.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        const a = e.changedTouches[0],
          dx = a.clientX - touch.current[0];
        if (
          Math.abs(dx) > 44 &&
          Math.abs(dx) > Math.abs(a.clientY - touch.current[1])
        )
          move(dx < 0 ? 1 : -1);
      }}
    >
      <button
        className="bigpic"
        aria-label="放大照片"
        onClick={() => expand(true)}
      >
        {pic}
      </button>
      {controls}
      {large && (
        <Sheet title="照片放大" close={() => expand(false)} kind="lightbox">
          <div className="enlarged">
            {pic}
            {controls}
          </div>
        </Sheet>
      )}
    </div>
  );
}
function Maps({ list, open }: { list: Place[]; open: (s: Place) => void }) {
  const [zoom, scale] = useState(1),
    drag = useRef<number[]>([]);
  return (
    <div className="mapBox">
      <div className="row">
        <small>拖曳地圖，點選編號查看店家</small>
        <div>
          <button
            aria-label="縮小地圖"
            onClick={() => scale(Math.max(1, zoom - 0.5))}
          >
            −
          </button>
          <button onClick={() => scale(1)}>{zoom * 100}%</button>
          <button
            aria-label="放大地圖"
            onClick={() => scale(Math.min(3, zoom + 0.5))}
          >
            ＋
          </button>
        </div>
      </div>
      <div
        className="mapScroll"
        onPointerDown={(e) => {
          if (
            e.pointerType !== "mouse" ||
            (e.target as HTMLElement).closest("button")
          )
            return;
          const t = e.currentTarget;
          drag.current = [t.scrollLeft + e.clientX, t.scrollTop + e.clientY];
          t.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const t = e.currentTarget;
          if (t.hasPointerCapture(e.pointerId) && e.pointerType === "mouse")
            t.scrollTo(
              drag.current[0] - e.clientX,
              drag.current[1] - e.clientY,
            );
        }}
      >
        <div
          style={{
            width: zoom * 100 + "%",
            minWidth: zoom * 800,
            position: "relative",
          }}
        >
          <img
            draggable={false}
            src="/image/foodmapmuzha.png"
            alt="木柵手繪美食地圖"
          />
          {list.map((s) => (
            <button
              key={s.id}
              className="pin"
              style={{ left: s.x + "%", top: s.y + "%" }}
              aria-label={s.name}
              title={s.name}
              onClick={() => open(s)}
            >
              {s.id}
            </button>
          ))}
        </div>
      </div>
      <div className="locations">
        {list.map((s) => (
          <button key={s.id} onClick={() => open(s)}>
            {pad(s.id)}　{s.name}
          </button>
        ))}
      </div>
    </div>
  );
}
export default function Page() {
  const [slide, view] = useState(0),
    [paused, pause] = useState(false),
    [menu, show] = useState(false),
    [scrolled, stuck] = useState(false);
  const [meal, filter] = useState("全部"),
    [q, query] = useState(""),
    [mode, change] = useState("精選"),
    [idx, at] = useState(0);
  const [favs, save] = useState<number[]>([]),
    [only, limit] = useState(false),
    [story, open] = useState<Place | null>(null),
    [topic, feature] = useState(-1),
    [page, read] = useState<number | null>(null);
  const [pick, choose] = useState(false),
    [time, when] = useState("全部"),
    [draw, result] = useState<Place | null>(null),
    [type, prefer] = useState("都可以");
  const [font, resize] = useState(18),
    [copied, copy] = useState(false),
    [resume, last] = useState(false);
  function refreshResume() {
    try {
      last(Number(localStorage.getItem("ft-last")) > 0);
    } catch {}
  }
  const active = slides[slide],
    t = topics[topic],
    modal = !!story || !!t || pick || page !== null;

  const navigate = useCallback((id: string) => {
    show(false);
    if (id === "food-map") {
      change("地圖");
      at(0);
    }
    if (id === "food-guide") {
      limit(false);
      change("精選");
      at(0);
    }
    go(id);
  }, []);
  useEffect(() => {
    try {
      save(JSON.parse(localStorage.getItem("ft-likes") || "[]"));
      refreshResume();
    } catch {}
    function route() {
      const id = location.hash.slice(1),
        [key, n] = id.split("-");
      if (key === "shop" && places[+n - 1]) open(places[+n - 1]);
      else if (key === "feature" && topics[+n - 1]) feature(+n - 1);
      else if (key === "read" && +n >= 1 && +n <= 186)
        read(+n === 1 ? -1 : +n - 2);
      else if (id) navigate(id);
    }
    function scroll() {
      stuck(window.scrollY > 60);
    }
    route();
    scroll();
    window.addEventListener("scroll", scroll);
    window.addEventListener("hashchange", route);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("hashchange", route);
    };
  }, [navigate]);
  useEffect(() => {
    if (
      paused ||
      modal ||
      scrolled ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(() => view((x) => (x + 1) % 5), 9000);
    return () => clearInterval(timer);
  }, [paused, modal, scrolled]);
  function like(i: number) {
    const next = favs.includes(i) ? favs.filter((x) => x !== i) : [...favs, i];
    save(next);
    saveLocal("ft-likes", next);
    if (only) at(0);
  }
  function heart(i: number) {
    return (
      <button
        aria-pressed={favs.includes(i)}
        className="circle heart"
        aria-label={
          (favs.includes(i) ? "取消收藏" : "收藏") + places[i - 1].name
        }
        onClick={() => like(i)}
      >
        <I n="heart" />
      </button>
    );
  }
  function close() {
    open(null);
    feature(-1);
    choose(false);
    if (/^#(shop|feature|read)-/.test(location.hash))
      history.replaceState(null, "", location.pathname);
  }
  async function share(id: string) {
    const link = location.href.split("#")[0] + "#" + id;
    try {
      await navigator.clipboard.writeText(link);
      copy(true);
      setTimeout(() => copy(false), 1500);
    } catch {
      prompt("複製連結", link);
    }
  }
  function reset() {
    limit(false);
    filter("全部");
    query("");
    at(0);
  }
  const list = places.filter(
    (s) =>
      (!only || favs.includes(s.id)) &&
      (meal === "全部" || s.meal === meal) &&
      [s.name, s.address, s.description, s.dish]
        .join("")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const featured = mode === "精選";
  const group = featured ? list.slice(idx, idx + 6) : list;
  const pool = places.filter(
    (s) =>
      !s.closed &&
      (time === "全部" || time === s.meal) &&
      (type === "都可以" ||
        (type === "甜點飲品"
          ? [3, 7, 8, 9, 10, 11, 17].includes(s.id)
          : ![3, 7, 8, 9, 10, 11, 17].includes(s.id))),
  );
  function roll() {
    const options =
      pool.length > 1 ? pool.filter((s) => s.id !== draw?.id) : pool;
    result(options[Math.floor(Math.random() * options.length)]);
  }
  function picker() {
    choose(true);
    result(null);
    when("全部");
    prefer("都可以");
  }
  function advance(n: number) {
    view((n + 5) % 5);
    pause(true);
  }
  return (
    <>
      <header className={"top " + (scrolled || menu ? "solid" : "")}>
        <Brand />
        <nav className={menu ? "opened" : ""}>
          {links.map(([id, name]) => (
            <a key={id} href={"#" + id} onClick={() => navigate(id)}>
              {name}
            </a>
          ))}
          <a href="#publication" onClick={() => show(false)}>
            雜誌檔案室
          </a>
        </nav>
        <div className="actions">
          <button
            className="saved"
            aria-label="查看收藏"
            onClick={() => {
              reset();
              limit(true);
              change("全部店家");
              show(false);
              go("food-guide");
            }}
          >
            <I n="heart" />
            {favs.length > 0 && <sup>{favs.length}</sup>}
          </button>
          <button className="read" onClick={() => read(-1)}>
            <I n="book" />
            閱讀雜誌
          </button>
          <button
            className="mobile"
            aria-label="切換選單"
            aria-expanded={menu}
            onClick={() => show(!menu)}
          >
            <I n={menu ? "close" : "menu"} />
          </button>
        </div>
      </header>
      <main>
        <section id="home" className="hero" data-plate={slide}>
          <div aria-hidden="true" className="hills" />
          <div className="arch">
            <div key={slide} className="back">
              <img alt={active[1]} src={photo(active[0])} />
            </div>
          </div>
          <div className="headcopy">
            <div className="issue">
              VOL. 01 <i /> TAIPEI　/　MUZHA
            </div>
            <h1>
              食話食說<span>木柵篇</span>
            </h1>
            <div className="script">Foodie Talks</div>
            <p>一場關於美食，也關於這座城市的對話。</p>
            <div className="buttons">
              <a
                href="#food-guide"
                className="btn white"
                onClick={() => navigate("food-guide")}
              >
                探索木柵 <I n="right" />
              </a>
              <button className="textBtn" onClick={picker}>
                <I n="dice" />
                今天吃什麼？
              </button>
            </div>
          </div>
          <div className="footrail">
            <div className="slider">
              <button
                className="circle"
                aria-label="上一張封面"
                onClick={() => advance(slide - 1)}
              >
                <I n="left" />
              </button>
              <span>{pad(slide + 1)}</span>
              <div className="tracks">
                {slides.map((x, i) => (
                  <button
                    aria-label={"封面 " + x[1]}
                    key={i}
                    className={i === slide ? "on" : ""}
                    aria-current={i === slide ? "true" : undefined}
                    onClick={() => advance(i)}
                  />
                ))}
              </div>
              05
              <button
                className="circle"
                aria-label="下一張封面"
                onClick={() => advance(slide + 1)}
              >
                <I n="right" />
              </button>
              <button
                aria-label={paused ? "播放輪播" : "暫停輪播"}
                onClick={() => pause(!paused)}
              >
                {paused ? "▷" : "Ⅱ"}
              </button>
            </div>
            <button className="credit" onClick={() => read(+active[3])}>
              <I n="pin" />
              {active[1]}
              <span>／　{active[2]}</span>　↗
            </button>
          </div>
        </section>
        <section className="intro wrap">
          <div>
            <div className="eyebrow">EDITOR’S LETTER　／　編輯序</div>
            <h2>
              一方水土，
              <br />
              養一方人。
            </h2>
            <p>
              同樣的一粒米經過歲月的淬鍊，也能化為各形各色的盤中食，滿足百樣人的舌頭。
            </p>
            <button className="line" onClick={() => read(4)}>
              讀編輯序　↗
            </button>
          </div>
          <div className="collage">
            <img src={photo("32-04")} alt="木柵市場的攤販" loading="lazy" />
            <img
              src={places[4].images[0]}
              alt="熱騰騰的窯烤披薩"
              loading="lazy"
            />
            <em>Muzha, Taipei</em>
          </div>
        </section>
        <section id="food-guide" className="guide">
          <div className="wrap">
            <div className="row heading">
              <Section label="01　/　FOOD GUIDE" title="木柵飲食指南" />
              <button className="btn" onClick={picker}>
                <I n="dice" />
                今天吃什麼？
              </button>
            </div>
            <div className="filters">
              <div className="tabs">
                {meals.map((m) => (
                  <button
                    key={m}
                    aria-pressed={meal === m}
                    onClick={() => {
                      filter(m);
                      at(0);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <label className="search">
                <I n="search" />
                <input
                  value={q}
                  placeholder="搜尋店名、餐點、路名"
                  aria-label="搜尋店家"
                  onChange={(e) => {
                    query(e.target.value);
                    at(0);
                  }}
                />
              </label>
            </div>
            <div id="food-map" className="row switches">
              <button
                className="likes"
                aria-pressed={only}
                onClick={() => {
                  limit(!only);
                  at(0);
                }}
              >
                <I n="heart" />
                {only ? "取消篩選" : "我的收藏"} · {favs.length}
              </button>
              <div className="tabs">
                {["精選", "全部店家", "地圖"].map((m) => (
                  <button
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => {
                      change(m);
                      at(0);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div id="shop-list" />
            {!list.length ? (
              <div className="empty">
                {only && !favs.length
                  ? "還沒有收藏。點一下店家照片上的愛心，就能把它收進來。"
                  : "沒有符合條件的店家。"}{" "}
                <button className="line" onClick={reset}>
                  查看全部店家
                </button>
              </div>
            ) : mode === "地圖" ? (
              <Maps list={list} open={open} />
            ) : (
              <>
                <div className="cards">
                  {group.map((s) => (
                    <article key={s.id} data-time={s.meal}>
                      <button className="card" onClick={() => open(s)}>
                        <div className="frame">
                          <img
                            loading="lazy"
                            src={s.images[0]}
                            alt={s.imageAlts[0]}
                          />
                          <span>{s.closed ? "已歇業" : s.meal}</span>
                        </div>
                        <div className="row">
                          <small>
                            NO. {pad(s.id)}　 /　P. {s.folio}
                          </small>
                          <I n="right" />
                        </div>
                        <h3>{s.name}</h3>
                        <p>{s.description}</p>
                      </button>
                      {heart(s.id)}
                    </article>
                  ))}
                </div>
                {featured && list.length > 6 && (
                  <div className="pages">
                    <button
                      className="circle"
                      disabled={!idx}
                      aria-label="上一組店家"
                      onClick={() => {
                        at(idx - 6);
                        go("food-map");
                      }}
                    >
                      <I n="left" />
                    </button>
                    {idx + 1} – {Math.min(idx + 6, list.length)}　/　
                    {list.length}
                    <button
                      className="circle"
                      disabled={idx + 6 >= list.length}
                      aria-label="下一組店家"
                      onClick={() => {
                        at(idx + 6);
                        go("food-map");
                      }}
                    >
                      <I n="right" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
        <section id="features" className="features">
          <div className="wrap">
            <Section label="02　/　SPECIAL FEATURES" title="味道背後的木柵" />
            <div className="stories">
              {topics.map((a, i) => (
                <button key={i} onClick={() => feature(i)}>
                  <img loading="lazy" src={photo(a.img)} alt="" />
                  <div>
                    <small>
                      特輯 {pad(i + 1)}　／　{a.tag}
                    </small>
                    <h3>{a.name}</h3>
                    <p>{a.lead}</p>
                  </div>
                  <b aria-hidden="true">↗</b>
                  <em aria-hidden="true">0{i + 1}</em>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section id="publication" className="pub">
          <div className="wrap">
            <button className="cover" onClick={() => read(-1)}>
              <img
                src="/journal/cover.jpg"
                loading="lazy"
                alt="打開食話食說木柵篇封面"
              />
            </button>
            <div>
              <Section
                label="03　/　THE PRINT ISSUE"
                title="把木柵，翻開來。"
              />
              <p>
                《食話食說》木柵篇　 VOL. 01
                <br />
                20 間店家　・　5 個飲食時段　・　4 篇特輯
              </p>
              <div className="buttons">
                <button className="btn white" onClick={() => read(-1)}>
                  <I n="book" />
                  翻閱雜誌
                </button>
                <button className="line" onClick={() => read(2)}>
                  瀏覽目次 ↗
                </button>
                {resume && (
                  <button className="line" onClick={() => read(-2)}>
                    繼續上次閱讀 ↗
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
        <section id="about" className="wrap about">
          <div>
            <Section
              label="04　/　BEHIND THE MAGAZINE"
              title="一本雜誌的誕生"
            />
            <p>
              我們從最熟悉的木柵出發，沿著一日五餐的時間軸，走進早餐店、菜市場與深夜攤位。回到編輯桌，再把訪談錄音、照片和試吃筆記編成一本雜誌。
            </p>
            <p>
              從 2026 年 1
              月的修訂版一刷，到市集裡讀者翻過的書頁，再到眼前這份線上指南，這場關於木柵的對話仍在繼續。
            </p>
            <button className="line" onClick={() => read(182)}>
              完整出版資訊 ↗
            </button>
          </div>
          <div className="team">
            <h3>
              編輯團隊　<i>Credits</i>
            </h3>
            {[
              ["主編", "陳桔澎"],
              ["副編", "張迎鳳"],
              ["文字編輯", "廖奇典、王振驊、李昱靜、陳桔澎、張迎鳳"],
              ["採訪", "王振驊、廖奇典、李昱靜、陳桔澎、張迎鳳"],
              ["攝影", "王振驊、廖奇典、陳桔澎、張迎鳳"],
              ["圖繪", "廖奇典、王振驊"],
              ["封面設計", "廖奇典"],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                {v}
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <span>© 2026 NCCU USR　・　食話食說編輯團隊</span>
        <a href="mailto:foodietalks114@gmail.com">foodietalks114@gmail.com</a>
        <a href="#home">回到頂端 ↑</a>
      </footer>
      {pick && (
        <Sheet title="今天吃什麼" close={close} kind="picker">
          <div className="inner">
            <Section label="FOOD PICKER" title="今天吃什麼？" />
            <p>選個時段和口味，從木柵的採訪名單裡抽一家。</p>
            {[meals, ["都可以", "正餐小吃", "甜點飲品"]].map((arr, i) => (
              <div className="tabs" key={i}>
                {arr.map((m) => (
                  <button
                    key={m}
                    aria-pressed={(i ? type : time) === m}
                    onClick={() => {
                      i ? prefer(m) : when(m);
                      result(null);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            ))}
            {draw && (
              <button
                key={draw.id}
                className="draw"
                onClick={() => {
                  choose(false);
                  open(draw);
                }}
              >
                <img src={draw.images[0]} alt="" />
                <div>
                  <h3>{draw.name}</h3>
                  <p>{draw.dish}</p>查看店家詳情 ↗
                </div>
              </button>
            )}
            <button
              className="btn"
              onClick={
                pool.length
                  ? roll
                  : () => {
                      when("全部");
                      prefer("都可以");
                    }
              }
            >
              <I n="dice" />
              {pool.length
                ? draw
                  ? "再抽一次"
                  : "幫我選一家"
                : "沒有符合店家，重設條件"}
            </button>
            <p>依刊物分類推薦，出發前請確認營業狀況。</p>
          </div>
        </Sheet>
      )}
      {story && (
        <Sheet key={story.id} title={story.name} close={close} kind="article">
          <div className="inner">
            <div className="eyebrow">
              SHOP {pad(story.id)}　／　{story.meal}　／　P. {story.folio}
            </div>
            <h2>{story.name}</h2>
            <p className="lede">{story.description}</p>
            <div className="buttons">
              {heart(story.id)}
              <button
                className="line"
                onClick={() => share("shop-" + story.id)}
              >
                {copied ? "已複製" : "分享故事"}
              </button>
              <button className="line" onClick={() => read(story.folio)}>
                雜誌原頁 ↗
              </button>
              <button
                aria-label="調整字級"
                onClick={() => resize(font === 22 ? 16 : font + 2)}
              >
                字級 {font}
              </button>
            </div>
            <Gallery shop={story} />
            <div className="fact">
              <h3>{story.closed ? "已歇業 · 店家紀錄" : story.dish}</h3>
              <p>
                {story.address}
                <br />
                {story.hours}
              </p>
              {!story.closed && (
                <div className="buttons">
                  <a
                    href={
                      "https://www.google.com/maps/search/?api=1&query=" +
                      encodeURIComponent(story.address + " " + story.name)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <I n="pin" />
                    開啟地圖 ↗
                  </a>
                  {/\d/.test(story.phone) && (
                    <a href={"tel:" + story.phone.replace(/\D/g, "")}>
                      {story.phone}
                    </a>
                  )}
                </div>
              )}
              <small>資料依採訪紀錄，營業時間請以店家最新公告為準。</small>
            </div>
            <div className="prose" style={{ fontSize: font }}>
              {story.story.map((p, i) => (
                <div key={i}>
                  <p>{p}</p>
                  {(i === 1 || i === 5) && story.images[i === 1 ? 1 : 2] && (
                    <figure>
                      <img
                        loading="lazy"
                        src={story.images[i === 1 ? 1 : 2]}
                        alt={story.imageAlts[i === 1 ? 1 : 2]}
                      />
                      <figcaption>
                        {story.imageAlts[i === 1 ? 1 : 2]}
                      </figcaption>
                    </figure>
                  )}
                </div>
              ))}
            </div>
            <div className="row end">
              <button onClick={() => open(places[(story.id + 18) % 20])}>
                ← 上一間
              </button>
              <button className="line" onClick={close}>
                返回指南
              </button>
              <button onClick={() => open(places[story.id % 20])}>
                下一間 →
              </button>
            </div>
          </div>
        </Sheet>
      )}
      {t && (
        <Sheet
          title={t.name}
          close={close}
          kind={`article featureStory theme-${topic}`}
        >
          <img src={photo(t.img)} alt="" className="wide" />
          <div className="inner">
            <Section label={"特輯導讀　/　" + t.tag} title={t.name} />
            <p className="lede">{t.lead}</p>
            <div className="buttons">
              <button className="btn" onClick={() => read(t.p)}>
                閱讀全文　P.{t.p} ↗
              </button>
              <button
                className="line"
                onClick={() => share("feature-" + (topic + 1))}
              >
                {copied ? "已複製" : "分享特輯"}
              </button>
            </div>
            <div className="prose">
              {t.body.map(([img, title, body]) => (
                <div key={img}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <img src={photo(img)} alt={title} loading="lazy" />
                </div>
              ))}
            </div>
            <button className="btn" onClick={() => read(t.p)}>
              翻閱雜誌全文 <I n="book" />
            </button>
          </div>
        </Sheet>
      )}
      {page !== null && (
        <Sheet
          title="食話食說閱讀器"
          kind="bookDialog"
          close={() => {
            read(null);
            refreshResume();
            if (location.hash.startsWith("#read-"))
              history.replaceState(null, "", location.pathname);
          }}
        >
          <div className="magazine-reader-overlay">
            <Book
              start={page}
              onClose={() => {
                read(null);
                refreshResume();
                if (location.hash.startsWith("#read-"))
                  history.replaceState(null, "", location.pathname);
              }}
            />
          </div>
        </Sheet>
      )}
    </>
  );
}
