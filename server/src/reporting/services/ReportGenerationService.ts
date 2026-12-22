import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { getSessions, sessionDetail, type Filters } from "./data";
import { average, best } from "./StatisticsService";
import { scores } from "./PerformanceTrackingService";

export async function buildReport(f: Filters) {
  const rows = await getSessions(f);
  const detail = new Map((await sessionDetail(rows.map((r) => r.id))).map((d) => [d.id, d]));
  return {
    generatedAt: new Date().toISOString(),
    statistics: { sessions: rows.length, average: average(scores(rows)), best: best(scores(rows)) },
    records: rows.map((r) => ({
      Student: r.student, Email: r.email, Experiment: r.experiment, Attempt: r.attempt,
      Date: r.date.toISOString(), Status: r.status, Marks: r.score ?? "", Feedback: r.feedback ?? "",
      Readings: detail.get(r.id)!.readings.map((x: any) => JSON.stringify(x.measured)).join("; "),
      Calculations: detail.get(r.id)!.calculations.map((x: any) => JSON.stringify(x.output)).join("; "),
    })),
  };
}
type Report = Awaited<ReturnType<typeof buildReport>>;

// prefix formula-like text so spreadsheets do not execute it
const cell = (v: unknown) => /^[=+\-@\t\r]/.test(String(v)) && typeof v === "string" ? `'${v}` : String(v);
export function toCsv(r: Report) {
  if (!r.records.length) return "No records\n";
  const q = (v: unknown) => `"${cell(v).replace(/"/g, '""')}"`;
  return "\ufeff" + [Object.keys(r.records[0]), ...r.records.map(Object.values)].map((l) => l.map(q).join(",")).join("\r\n");
}
export async function toXlsx(r: Report) {
  const book = new ExcelJS.Workbook(), sheet = book.addWorksheet("Report");
  if (r.records.length) {
    sheet.columns = Object.keys(r.records[0]).map((k) => ({ header: k, key: k, width: 22 }));
    r.records.forEach((x) => sheet.addRow(x));
  }
  return Buffer.from(await book.xlsx.writeBuffer());
}
export function toPdf(r: Report) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 }), chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c)).on("end", () => resolve(Buffer.concat(chunks))).on("error", reject);
    doc.fontSize(16).text("Virtual Physics Lab Report").fontSize(10)
      .text(`Generated: ${r.generatedAt}`)
      .text(`Sessions: ${r.statistics.sessions}  Average: ${r.statistics.average ?? "-"}  Best: ${r.statistics.best ?? "-"}`);
    for (const rec of r.records) {
      doc.moveDown();
      for (const [k, v] of Object.entries(rec)) doc.text(`${k}: ${v}`);
    }
    doc.end();
  });
}
