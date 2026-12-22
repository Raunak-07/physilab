import React, { createContext, useContext, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

const card = "bg-[var(--c)] border border-[var(--b)] rounded-xl p-5 max-w-md mx-auto my-6 space-y-3";
const inp = "w-full rounded-lg border border-[var(--b)] bg-[var(--c)] px-3 py-2";
const btn = "rounded-lg bg-blue-700 text-white px-4 py-2 text-sm font-medium hover:bg-blue-800";

let refreshing: Promise<boolean> | null = null;
const send = (path: string, method: string, body?: unknown) => fetch("/api" + path, {
  method, credentials: "same-origin",
  headers: { "Content-Type": "application/json", "X-Requested-With": "physlab" },
  body: body ? JSON.stringify(body) : undefined
});
export async function api(path: string, method = "GET", body?: unknown): Promise<any> {
  let res = await send(path, method, body);
  if (res.status === 401 && path !== "/auth/login") {
    refreshing ??= send("/auth/refresh", "POST").then(r => r.ok).finally(() => { refreshing = null; });
    if (await refreshing) res = await send(path, method, body);
    if (res.status === 401) window.dispatchEvent(new Event("expired"));
  }
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message ?? "Request failed");
  return data?.data ?? { message: data?.message };
}

const Ctx = createContext<any>(null);
export const useAuth = () => useContext(Ctx);
export const home = (u: any) => u.role === "ADMIN" ? "/admin" : u.role === "FACULTY" ? "/faculty" : "/student";
export function AuthProvider({ children }: any) {
  const [user, setUser] = useState<any>(undefined);
  useEffect(() => {
    const out = () => setUser(null);
    const check = () => api("/auth/me").then(d => setUser(d.user)).catch(out);
    window.addEventListener("expired", out);
    check();
    const t = setInterval(check, 60_000);
    return () => { clearInterval(t); window.removeEventListener("expired", out); };
  }, []);
  return <Ctx.Provider value={{ user, setUser }}>{children}</Ctx.Provider>;
}
export function Guard({ any, children }: { any: string[]; children: any }) {
  const { user } = useAuth();
  if (user === undefined) return <p className="p-6">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!any.some(p => user.permissions.includes(p))) return <Navigate to={home(user)} replace />;
  return children;
}

function Form({ title, fields, action, submit, initial = {}, optional = [], children }: any) {
  const [v, set] = useState<any>(initial), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    try { setMsg(await action(v) ?? ""); } catch (x: any) { setMsg(x.message); }
    setBusy(false);
  };
  return <form className={card} onSubmit={go}><h1 className="text-2xl font-semibold">{title}</h1>
    {[...fields, ...optional].map(([k, l, type = "text", options]: any) => <label key={k} className={type === "checkbox" ? "flex gap-2 text-sm" : "block text-sm"}>
      {type !== "checkbox" && l}
      {type === "select" ? <select className={inp} value={v[k]} onChange={e => set({ ...v, [k]: e.target.value })}>{options.map((o: string) => <option key={o}>{o}</option>)}</select>
        : <input required={type !== "checkbox"} className={type === "checkbox" ? "" : inp} type={type} checked={type === "checkbox" ? !!v[k] : undefined} value={type === "checkbox" ? undefined : v[k] ?? ""} onChange={e => set({ ...v, [k]: type === "checkbox" ? e.target.checked : e.target.value })} />}
      {type === "checkbox" && l}
    </label>)}
    <button disabled={busy} className={btn}>{busy ? "Please wait…" : submit}</button>
    <p role="status">{msg}</p>{children}</form>;
}
const EMAIL = ["email", "Email", "email"], PW = ["password", "Password", "password"];
const PERSON = [["fullName", "Full name"], EMAIL, ["memberId", "Student or faculty ID"], ["institution", "Institution"], ["department", "Department"]];

export function Login() {
  const { user, setUser } = useAuth(), go = useNavigate();
  if (user) return <Navigate to={home(user)} replace />;
  return <Form title="Log in" submit="Log in" fields={[EMAIL, PW]} optional={[["remember", "Remember me", "checkbox"]]} action={async (v: any) => {
    const d = await api("/auth/login", "POST", { email: v.email, password: v.password, remember: !!v.remember });
    setUser(d.user); go(home(d.user));
  }}><Link className="underline mr-4" to="/register">Register</Link><Link className="underline mr-4" to="/forgot">Forgot password?</Link><Link className="underline mr-4" to="/resend">Resend verification</Link></Form>;
}
export const Register = () => <Form title="Create account" submit="Create account" initial={{ role: "STUDENT" }}
  fields={[...PERSON, PW, ["confirmPassword", "Confirm password", "password"], ["role", "Role", "select", ["STUDENT", "FACULTY"]]]}
  action={async (v: any) => (await api("/auth/register", "POST", v)).message}><p className="text-sm">10+ characters with upper case, lower case and a number.</p><Link className="underline" to="/login">Log in</Link></Form>;
const Email = ({ title, path }: { title: string; path: string }) => <Form key={path} title={title} submit="Send link" fields={[EMAIL]} action={async (v: any) => (await api(path, "POST", v)).message} />;
export const Forgot = () => <Email title="Forgot password" path="/auth/forgot-password" />;
export const Resend = () => <Email title="Resend verification" path="/auth/resend-verification" />;
const linkToken = () => new URLSearchParams(location.hash.slice(1)).get("token");
export function Verify() {
  const [token] = useState(linkToken);
  return <Form title="Verify email" submit="Verify my email" fields={[]} action={async () => (await api("/auth/verify-email", "POST", { token })).message}><Link className="underline" to="/login">Log in</Link></Form>;
}
export function Reset() {
  const [token] = useState(linkToken);
  return <Form title="Set new password" submit="Save password" fields={[PW]} action={async (v: any) => (await api("/auth/reset-password", "POST", { token, password: v.password })).message}><Link className="underline" to="/login">Log in</Link></Form>;
}
export function Logout() {
  const { setUser } = useAuth(), go = useNavigate();
  useEffect(() => { api("/auth/logout", "POST").catch(() => {}).finally(() => { setUser(null); go("/login"); }); }, []);
  return <p>Signing out…</p>;
}
export function Account() {
  const { user, setUser } = useAuth();
  return <><div className={card}><h1 className="text-2xl font-semibold">{user.fullName}</h1><p>{user.email}<br />{user.role}, ID {user.memberId}<br />{user.department}, {user.institution}</p>
    <button className={btn} onClick={() => api("/auth/logout-all", "POST").then(() => setUser(null))}>Log out of all devices</button></div>
    <Form title="Change password" submit="Change password" fields={[["currentPassword", "Current password", "password"], ["password", "New password", "password"]]} action={async (v: any) => (await api("/auth/change-password", "POST", v)).message} /></>;
}
export function Admin() {
  const [users, setUsers] = useState<any[]>([]), [log, setLog] = useState<any[]>([]), [msg, setMsg] = useState("");
  const load = () => Promise.all([api("/users"), api("/admin/audit")]).then(([u, a]) => { setUsers(u); setLog(a); }).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const act = (path: string, method: string, body: unknown) => api(path, method, body).then(() => { setMsg("Saved"); load(); }).catch(e => setMsg(e.message));
  return <><h1 className="text-2xl font-semibold mb-3">Administration</h1><p role="status">{msg}</p>
    <div className="overflow-x-auto"><table className="w-full text-sm text-left"><tbody>{users.map(u => <tr key={u.id} className="border-t border-[var(--b)]">
      <td className="p-2">{u.fullName}<br />{u.email}</td><td className="p-2">{u.accountStatus}</td>
      <td className="p-2"><select aria-label="Role" className={inp} value={u.role} onChange={e => act(`/users/${u.id}/role`, "PATCH", { role: e.target.value })}>{["STUDENT", "FACULTY", "ADMIN"].map(r => <option key={r}>{r}</option>)}</select></td>
      <td className="p-2"><button className="underline" onClick={() => act(`/users/${u.id}/status`, "PATCH", { status: u.accountStatus === "ACTIVE" ? "DEACTIVATED" : "ACTIVE" })}>{u.accountStatus === "ACTIVE" ? "Deactivate" : "Activate"}</button></td>
      <td className="p-2">{u.role === "STUDENT" && <select aria-label="Assign faculty" className={inp} value="" onChange={e => act(`/users/${u.id}/faculty`, "PUT", { facultyId: e.target.value })}><option value="">Assign faculty</option>{users.filter(f => f.role === "FACULTY").map(f => <option key={f.id} value={f.id}>{f.fullName}</option>)}</select>}</td>
    </tr>)}</tbody></table></div>
    <Form title="Create account" submit="Create account" initial={{ role: "STUDENT" }} fields={[...PERSON, ["role", "Role", "select", ["STUDENT", "FACULTY", "ADMIN"]]]} action={async (v: any) => { await api("/users", "POST", v); load(); return "Account created and password link sent"; }} />
    <h2 className="font-semibold mt-4">Recent activity</h2>{log.map(l => <p key={l.id} className="text-sm">{new Date(l.createdAt).toLocaleString()} {l.event}</p>)}</>;
}
