"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const nav = [
  { href: "/", label: "Dashboard", short: "00" },
  { href: "/body", label: "Body", short: "01" },
  { href: "/performance", label: "Performance", short: "02" },
  { href: "/agence", label: "Agence", short: "03" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      setTime(`${hh}:${mm}`);
    };
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className="fixed top-0 left-0 h-screen w-56 border-r border-line bg-panel flex flex-col">
      <div className="p-6">
        <div className="font-mono text-bone text-lg font-bold tracking-tight">JARVIS</div>
        <div className="font-mono text-dim text-[10px] uppercase tracking-widest mt-1">
          Personal OS
        </div>
      </div>

      <nav className="flex-1 px-3 mt-2 space-y-1">
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? "bg-line2 text-bone"
                  : "text-muted hover:bg-panel2 hover:text-bone"
              }`}
            >
              <span className="font-mono text-[10px] text-dim group-hover:text-muted">
                {item.short}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-line">
        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ok pulse-dot" />
            <span className="text-muted">Local</span>
          </div>
          <span className="font-mono text-muted">{time}</span>
        </div>
      </div>
    </aside>
  );
}
