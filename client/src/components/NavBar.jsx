// client/src/components/NavBar.jsx
//
// Base (unprefixed) classes target mobile first (Section 4.5).
// md: and lg: prefixes layer on enhancements for larger viewports —
// never the reverse.
//
// Section 1.2's breakpoint model: below lg: the navigation shows only
// icons; from lg: upward it also shows the full text labels.
//
// The brand mark is /favicon.svg — literally the same file the browser
// loads as the tab icon (Lecture 8, Exercise 1), so the two can never
// drift apart.
//
// Lecture 22: the links depend on who is signed in. Signed out: Feed,
// Log in, Register. Signed in: Feed, Write, the user's name, Log out.
// The label is one span that is screen-reader-only below lg: and visible
// from lg: up, so each link has exactly one accessible name.

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth-context";

const ICONS = {
  feed: <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />,
  write: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5z"
    />
  ),
  login: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
    />
  ),
  register: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 19a6 6 0 0 0-12 0M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M16 11h6"
    />
  ),
  logout: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
    />
  ),
};

const SIGNED_OUT = [
  { to: "/", label: "Feed", icon: ICONS.feed },
  { to: "/login", label: "Log in", icon: ICONS.login },
  { to: "/register", label: "Register", icon: ICONS.register },
];

const SIGNED_IN = [
  { to: "/", label: "Feed", icon: ICONS.feed },
  { to: "/write", label: "Write", icon: ICONS.write },
];

const itemClass = "flex min-h-[44px] items-center gap-2 rounded px-3 text-sm";

function Icon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
    >
      {children}
    </svg>
  );
}

export function NavBar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const links = user ? SIGNED_IN : SIGNED_OUT;

  function handleLogout() {
    signOut();
    navigate("/");
  }

  return (
    <nav className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
      <NavLink to="/" className="flex items-center gap-2">
        <img src="/favicon.svg" alt="" width="24" height="24" className="h-6 w-6" />
        <span className="text-lg font-bold">Inkwell</span>
      </NavLink>

      <div className="flex flex-wrap items-center gap-1 lg:gap-4">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `${itemClass} ${isActive ? "font-semibold text-indigo-600" : "text-gray-600"}`
            }
          >
            <Icon>{icon}</Icon>
            {/* Icon-only on mobile; the label joins it at lg: (Section 1.2). */}
            <span className="sr-only lg:not-sr-only">{label}</span>
          </NavLink>
        ))}

        {user && (
          <>
            <span className="px-3 text-sm text-gray-600">Signed in as {user.displayName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className={`${itemClass} text-gray-600`}
            >
              <Icon>{ICONS.logout}</Icon>
              <span className="sr-only lg:not-sr-only">Log out</span>
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
