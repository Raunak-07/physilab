import http from "k6/http";
import { check, sleep } from "k6";
export const options = { vus: 50, duration: "1m",
  thresholds: { http_req_duration: ["p(95)<500"], http_req_failed: ["rate<0.01"] } };
export default function () {
  check(http.get(`${__ENV.API_URL || "http://localhost:5000"}/health`), { ok: (r) => r.status === 200 });
  sleep(1);
}
