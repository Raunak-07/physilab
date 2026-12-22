import { Router, type Request, type Response, type NextFunction } from "express";
import type { Filters } from "../services/data";
import { studentAnalytics } from "../services/StudentAnalyticsService";
import { facultyAnalytics } from "../services/FacultyAnalyticsService";
import { buildReport, toCsv, toPdf, toXlsx } from "../services/ReportGenerationService";

type User = { id: string; role: "STUDENT" | "FACULTY" | "ADMIN" };
/** returns the student ids a faculty member may see */
export type Scope = (facultyId: string) => Promise<string[]>;

export function analyticsRouter(scope: Scope, router = Router(), ...guard: any[]) {
  const user = (req: Request) => {
    const u = (req as any).user;
    return u && ({ id: u.id, role: String(u.role).toUpperCase() } as User);
  };
  const handle = (fn: (req: Request, res: Response, u: User) => Promise<unknown>) =>
    (req: Request, res: Response, next: NextFunction) => {
      const u = user(req);
      if (!u) return void res.status(401).json({ error: "Unauthorized" });
      fn(req, res, u).catch(next);
    };

  async function filters(u: User, q: Record<string, unknown>): Promise<Filters | null> {
    const date = (v: unknown) => v ? new Date(String(v)) : undefined;
    const from = date(q.from), to = date(q.to);
    const experimentId = q.experimentId ? String(q.experimentId) : undefined;
    const status = q.status ? String(q.status) : undefined;
    if ([from, to].some((d) => d && isNaN(+d))) return null;
    if (status && !["PENDING", "EVALUATED"].includes(status)) return null;
    const wanted = q.studentId ? String(q.studentId) : undefined;
    let studentIds = u.role === "STUDENT" ? [u.id] : u.role === "FACULTY" ? await scope(u.id) : undefined;
    if (wanted) studentIds = !studentIds || studentIds.includes(wanted) ? [wanted] : [];
    return { studentIds, experimentId, from, to, status: status as Filters["status"] };
  }

  router.get("/analytics/student", ...guard, handle(async (req, res, u) => {
    const f = await filters(u, req.query);
    if (!f) return res.status(400).json({ error: "Invalid filter" });
    const id = u.role === "STUDENT" ? u.id : String(req.query.studentId ?? "");
    if (!id || (f.studentIds && !f.studentIds.includes(id))) return res.status(403).json({ error: "Forbidden" });
    res.json(await studentAnalytics(id, f));
  }));

  router.get(["/analytics/faculty", "/analytics/class"], ...guard, handle(async (req, res, u) => {
    if (u.role === "STUDENT") return res.status(403).json({ error: "Forbidden" });
    const f = await filters(u, req.query);
    if (!f) return res.status(400).json({ error: "Invalid filter" });
    res.json(await facultyAnalytics(f));
  }));

  router.post("/reports/generate", ...guard, handle(async (req, res, u) => {
    const body = req.body ?? {};
    const f = await filters(u, body);
    if (!f || !["csv", "xlsx", "pdf"].includes(body.format)) return res.status(400).json({ error: "Invalid request" });
    const report = await buildReport(f);
    const file = body.format === "csv" ? toCsv(report) : body.format === "xlsx" ? await toXlsx(report) : await toPdf(report);
    res.attachment(`report.${body.format}`).send(file);
  }));
  return router;
}
