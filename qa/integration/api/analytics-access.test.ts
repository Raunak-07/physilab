import express from "express";
import request from "supertest";
import { expect, test, vi } from "vitest";
vi.mock("../../../server/src/reporting/services/StudentAnalyticsService", () => ({ studentAnalytics: vi.fn(async (id: string) => ({ id })) }));
vi.mock("../../../server/src/reporting/services/FacultyAnalyticsService", () => ({ facultyAnalytics: vi.fn(async (f) => f) }));
vi.mock("../../../server/src/reporting/services/ReportGenerationService", () => ({}));
import { analyticsRouter } from "../../../server/src/reporting/api/routes";

function app(user?: { id: string; role: string }) {
  const a = express();
  a.use((req, _res, next) => { Object.assign(req, { user }); next(); });
  a.use(analyticsRouter(async () => ["s1"]));
  return request(a);
}
test("anonymous is rejected", async () => {
  expect((await app().get("/analytics/student")).status).toBe(401);
});
test("student cannot read another student", async () => {
  expect((await app({ id: "s1", role: "STUDENT" }).get("/analytics/student?studentId=s2")).status).toBe(403);
});
test("student cannot open faculty analytics", async () => {
  expect((await app({ id: "s1", role: "STUDENT" }).get("/analytics/faculty")).status).toBe(403);
});
test("faculty is limited to own students", async () => {
  const r = await app({ id: "f1", role: "FACULTY" }).get("/analytics/faculty?studentId=s2");
  expect(r.body.studentIds).toEqual([]);
});
test("bad date is rejected", async () => {
  expect((await app({ id: "f1", role: "FACULTY" }).get("/analytics/faculty?from=abc")).status).toBe(400);
});
