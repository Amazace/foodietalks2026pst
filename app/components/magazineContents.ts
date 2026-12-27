import type { PDFDocumentProxy } from "pdfjs-dist";

export type Layout = { spread: boolean; toc: number; early: boolean };

// Zero-based left contents leaf. The printed folio of this leaf is 2.
export async function detectLayout(pdf: PDFDocumentProxy): Promise<Layout> {
  const sample = await pdf.getPage(Math.min(3, pdf.numPages));
  const spread =
    sample.view[2] - sample.view[0] > sample.view[3] - sample.view[1];
  const fallback = {
    spread,
    toc: 3,
    early: pdf.numPages === (spread ? 91 : 182),
  };
  for (const n of spread ? [3, 2, 4] : [4, 3, 5, 2, 6, 7]) {
    if (n > pdf.numPages) continue;
    const page = await pdf.getPage(n);
    const { items } = await page.getTextContent();
    const text = items
      .map((i) => ("str" in i ? i.str : ""))
      .join("")
      .replace(/\s/g, "");
    if (text.includes("忠順美") && text.includes("豬芙蕾")) {
      return {
        spread,
        toc: spread ? 2 * n - 3 : n - 1,
        early:
          !text.includes("關東煮") &&
          text.includes("156") &&
          !text.includes("160"),
      };
    }
  }
  return fallback;
}

// Left and right halves of the original B5 contents spread.
export function contents(early: boolean) {
  const rows: [string, number][] = [
    ["第一章 早餐", 8],
    ["忠順美", 10],
    ["三三活力早餐", 14],
    ["豬芙蕾", 20],
    ["第二章 午餐", 34],
    ["巧味豬腳", 36],
    ["基本麵食館", 42],
    ["Baksa 手工窯烤披薩", 48],
    ["第三章 下午茶", 70],
    ["豆荳先生", 72],
    ["豆花日嚐", 76],
    ["政大茶亭", 80],
    ["純地瓜球", 84],
    ["客家仙草", 88],
    ["第四章 晚餐", 122],
    ["首思義義式餐坊", 124],
    ["滿豐牛肉麵", 128],
    ["老味道鍋物", 132],
    ["徙巷小餐酒", 136],
    ["敘緣小館", 140],
    ["第五章 宵夜", 146],
    ["健康滷味", 148],
    ["捲毛蜜汁燒烤", 152],
  ];
  if (!early) rows.push(["咚｜關東煮麻辣燙", 156]);
  rows.push(["BAR Trace 軌跡", early ? 156 : 160]);
  const specials: [string, number][] = [
    ["今日想喝點什麼？", 28],
    ["來去木柵市場煮一煮", 58],
    ["為什麼要到貓空喝茶？", 94],
    ["探訪七十年手工麵線老店", early ? 164 : 168],
  ];
  return [
    rows.map(([name, folio], i) => ({
      name,
      folio,
      x: 9,
      y: (early ? 55 : 45) + 25 * i,
      w: 83,
      h: 25,
    })),
    specials.map(([name, folio], i) => ({
      name,
      folio,
      x: i % 2 ? 7 : 49,
      y: [184, 296, 418, 530][i],
      w: 44,
      h: 87,
    })),
  ];
}
