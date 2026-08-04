"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun,
  Moon,
  Command,
  LayoutDashboard,
  PlayCircle,
  LineChart,
  History,
  Search,
  Menu,
  X,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { PulseBar } from "./PulseBar";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/interview/setup", label: "Start Interview" },
  { href: "/interview/history", label: "History" },
  { href: "/progress", label: "Progress" },
];

const COMMANDS = [
  { label: "Go to Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Start New Interview", href: "/interview/setup", icon: PlayCircle },
  { label: "View Interview History", href: "/interview/history", icon: History },
  { label: "View Progress", href: "/progress", icon: LineChart },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const commandOpen = useStore((s) => s.commandOpen);
  const setCommandOpen = useStore((s) => s.setCommandOpen);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      }
      if (e.key === "Escape") setCommandOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  const filtered = COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--ink)]/70 backdrop-blur-xl">
        <nav className="mx-auto max-w-7xl px-5 md:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <PulseBar bars={5} seed={3} height={22} />
            <span className="font-display font-semibold tracking-tight text-[var(--text)]">
              Prepr<span className="text-gradient">.ai</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium transition-colors",
                  pathname === l.href
                    ? "text-[var(--text)] bg-white/5"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center gap-2 rounded-full border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--violet)]/50 transition-colors"
              aria-label="Open command palette"
            >
              <Search size={13} />
              Quick actions
              <kbd className="ml-1 flex items-center gap-0.5 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">
                <Command size={10} /> K
              </kbd>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="relative h-10 w-10 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--violet)]/50 transition-colors overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ y: 12, opacity: 0, rotate: -40 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  exit={{ y: -12, opacity: 0, rotate: 40 }}
                  transition={{ duration: 0.25 }}
                  className="absolute"
                >
                  {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                </motion.span>
              </AnimatePresence>
            </button>

            <Link
              href="/interview/setup"
              className="hidden md:inline-flex h-10 items-center rounded-full bg-[var(--violet)] px-5 text-sm font-medium text-white hover:bg-[var(--violet-hi)] transition-colors"
            >
              Start Interview
            </Link>

            <button
              className="md:hidden h-10 w-10 flex items-center justify-center text-[var(--text)]"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-[var(--line)]"
            >
              <div className="flex flex-col p-4 gap-1">
                {NAV_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-3 rounded-xl text-sm text-[var(--text)] hover:bg-white/5"
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {commandOpen && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-start justify-center pt-[14vh] px-4 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="w-full max-w-lg rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
                <Search size={16} className="text-[var(--muted)]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type a command or search..."
                  className="flex-1 bg-transparent outline-none text-sm text-[var(--text)] placeholder:text-[var(--muted)]"
                />
                <kbd className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                  ESC
                </kbd>
              </div>
              <div className="p-2 max-h-72 overflow-y-auto">
                {filtered.length === 0 && (
                  <p className="px-3 py-6 text-center text-sm text-[var(--muted)]">
                    No commands found.
                  </p>
                )}
                {filtered.map((c) => (
                  <button
                    key={c.href}
                    onClick={() => {
                      setCommandOpen(false);
                      setQuery("");
                      router.push(c.href);
                    }}
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--text)] hover:bg-white/5 transition-colors text-left"
                  >
                    <c.icon size={16} className="text-[var(--violet)]" />
                    {c.label}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
