import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Input from "../components/Input";
import Button from "../components/Button";
import { api, apiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";

function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (mode === "register" && !name.trim()) errs.name = "Name is required.";
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Enter a valid email.";
    if (password.length < 6) errs.password = "Password must be at least 6 characters.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { email, password } : { name, email, password };
      const res = await api.post(url, body);
      login(res.data.token, res.data.user);
      toast(mode === "login" ? "Welcome back!" : "Account created — welcome!");
      navigate(res.data.user.role === "admin" ? "/admin" : "/");
    } catch (err) { toast(apiError(err), "err"); } finally { setLoading(false); }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-extrabold text-center">{mode === "login" ? "Log in" : "Create your account"}</h1>
      {params.get("expired") && <p className="mt-3 rounded-xl bg-amber-100 p-3 text-sm text-amber-800">Your session expired — please log in again.</p>}
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-card bg-white p-6 shadow-soft dark:bg-slate-900">
        {mode === "register" && <div><label className="text-sm font-medium">Name</label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prince" />{errors.name && <p className="text-xs text-red-600">{errors.name}</p>}</div>}
        <div><label className="text-sm font-medium">Email</label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />{errors.email && <p className="text-xs text-red-600">{errors.email}</p>}</div>
        <div><label className="text-sm font-medium">Password</label>
          <div className="flex gap-2"><Input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /><button type="button" onClick={() => setShow((s) => !s)} className="shrink-0 rounded-xl border px-3 text-sm" aria-label="Show or hide password">{show ? "Hide" : "Show"}</button></div>
          {errors.password && <p className="text-xs text-red-600">{errors.password}</p>}</div>
        <Button className="w-full" disabled={loading}>{loading ? "Please wait…" : mode === "login" ? "Log in" : "Register"}</Button>
        <p className="text-center text-sm text-slate-500">{mode === "login" ? <>No account? <Link to="/register" className="text-brand-600 underline">Register</Link></> : <>Already have an account? <Link to="/login" className="text-brand-600 underline">Log in</Link></>}</p>
      </form>
    </div>
  );
}
export function LoginPage() { return <AuthForm mode="login" />; }
export function RegisterPage() { return <AuthForm mode="register" />; }
