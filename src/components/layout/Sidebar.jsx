import { useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardCheck,
  Users,
  Settings2,
  UserCog,
  MoreHorizontal,
  X,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Events", icon: CalendarDays },
  { label: "Attendance", icon: ClipboardCheck },
  { label: "OC Members", icon: Users },
  { label: "PDF Report Settings", icon: Settings2 },
];

const roleLabels = {
  campus_director: "Campus Director",
  deputy_campus_director: "Deputy Campus Director",
  events_operations_manager: "Events & Operations Manager",
};

const moreNavigation = [
  { label: "PDF Report Settings", icon: Settings2 },
  { label: "User Management", icon: UserCog },
];

function Sidebar({ activePage, onNavigate, role }) {
  const [moreOpen, setMoreOpen] = useState(false);

  const roleLabel = roleLabels[role] || "Authorized User";

  let visibleNavigation = [...navigation];

  if (role === "events_operations_manager") {
    visibleNavigation = navigation.filter(
      (item) => item.label === "Attendance",
    );
  }

  if (role === "campus_director") {
    visibleNavigation.push({
      label: "User Management",
      icon: UserCog,
    });
  }

  const primaryNavigation = visibleNavigation.filter((item) =>
    ["Dashboard", "Events", "Attendance", "OC Members"].includes(item.label),
  );

  const extraNavigation = moreNavigation.filter((item) =>
    visibleNavigation.some((visible) => visible.label === item.label),
  );

  function handleNavigate(page) {
    onNavigate(page);
    setMoreOpen(false);
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="glass-sidebar hidden w-[220px] shrink-0 flex-col rounded-2xl p-3 sm:p-4 lg:sticky lg:top-5 lg:flex lg:h-[calc(100vh-40px)]">
        <div className="mb-8 flex items-center justify-center px-2 pt-3 lg:mb-12">
          <img
            src="/images/hult-prize-logo.png"
            alt="EF Hult Prize at KhEC"
            className="h-auto w-full max-w-[170px] object-contain"
          />
        </div>

        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-subtle">
          Workspace
        </div>

        <nav className="flex flex-col gap-1.5">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.label;

            return (
              <button
                key={item.label}
                onClick={() => handleNavigate(item.label)}
                className={`nav-item flex justify-start whitespace-nowrap px-3 text-sm ${
                  isActive ? "active" : ""
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden flex-col gap-4 lg:flex">
          <div className="mb-4 border-t border-white/10" />

          <p className="px-4 text-[10px] font-semibold uppercase tracking-wider text-subtle">
            Signed in as
          </p>

          <div className="flex items-center gap-3 px-2 pb-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-heritage/15 text-sm font-bold text-heritage">
              {roleLabel.charAt(0)}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Authorized User</p>
              <p className="text-xs text-muted">{roleLabel}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#111722]/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around gap-1">
          {primaryNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.label;

            return (
              <button
                key={item.label}
                onClick={() => handleNavigate(item.label)}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition ${
                  isActive ? "text-heritage" : "text-muted hover:text-gallery"
                }`}
              >
                <Icon size={21} strokeWidth={1.8} />
                <span className="w-full whitespace-nowrap text-center text-[10px] font-medium">
                  {item.label === "Dashboard"
                    ? "Home"
                    : item.label === "OC Members"
                      ? "Members"
                      : item.label === "Attendance"
                        ? "Attend."
                        : item.label}
                </span>
              </button>
            );
          })}

          {extraNavigation.length > 0 && (
            <button
              onClick={() => setMoreOpen((previous) => !previous)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition ${
                moreOpen ||
                extraNavigation.some((item) => item.label === activePage)
                  ? "text-heritage"
                  : "text-muted hover:text-gallery"
              }`}
            >
              {moreOpen ? (
                <X size={21} strokeWidth={1.8} />
              ) : (
                <MoreHorizontal size={21} strokeWidth={1.8} />
              )}
              <span className="text-[10px] font-medium">More</span>
            </button>
          )}
        </div>

        {moreOpen && extraNavigation.length > 0 && (
          <>
            <button
              aria-label="Close menu"
              className="fixed inset-0 -z-10 bg-black/30"
              onClick={() => setMoreOpen(false)}
            />

            <div className="absolute right-3 bottom-full mb-3 w-60 overflow-hidden rounded-2xl border border-white/10 bg-[#1C2635] p-2 shadow-2xl">
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-subtle">
                More options
              </p>

              {extraNavigation.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.label;

                return (
                  <button
                    key={item.label}
                    onClick={() => handleNavigate(item.label)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      isActive
                        ? "bg-heritage/10 text-heritage"
                        : "text-gallery hover:bg-white/5"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </nav>
    </>
  );
}

export default Sidebar;
