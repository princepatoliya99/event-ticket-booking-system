import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();
  const { user, logout } = useAuth();
  const isLoggedIn = !!user;
  const isAdmin = user?.role === "admin";
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4" aria-label="Main">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-brand-600">
          Ticket<span className="text-slate-900 dark:text-white">Hub</span>
        </Link>
        <div className="hidden items-center gap-6 md:flex">
          <NavLink to="/" className="text-sm font-medium hover:text-brand-600">Events</NavLink>
          {isLoggedIn && <NavLink to="/bookings" className="text-sm font-medium hover:text-brand-600">My Bookings</NavLink>}
          {isAdmin && <NavLink to="/admin" className="text-sm font-medium hover:text-brand-600">Admin</NavLink>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggle} aria-label="Toggle dark mode" className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
            {dark ? "Light" : "Dark"}
          </button>
          {!isLoggedIn ? (
            <Link to="/login" className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Log in</Link>
          ) : (
            <button onClick={() => { logout(); window.location.href = "/"; }} className="rounded-full bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-white">Log out</button>
          )}
          <button onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open} className="rounded-md p-2 md:hidden">Menu</button>
        </div>
      </nav>
      {open && (
        <div className="border-t border-slate-200 px-4 py-3 md:hidden dark:border-slate-800">
          <Link to="/" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium">Events</Link>
          {isLoggedIn && <Link to="/bookings" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium">My Bookings</Link>}
          {isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="block py-2 text-sm font-medium">Admin</Link>}
        </div>
      )}
    </header>
  );
}
