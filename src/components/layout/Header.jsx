import { LogOut } from "lucide-react";

const roleLabels = {
  campus_director: "Campus Director",
  deputy_campus_director: "Deputy Campus Director",
  events_operations_manager: "Events & Operations Manager",
};

function Header({ role, onLogout, activePage }) {
  const roleLabel = roleLabels[role] || "Authorized User";

  return (
    <header className="flex min-h-[60px] items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
      <div className="flex flex-col gap-3">
        {/* Mobile branding */}
        <img
          src="/images/hult-prize-logo.png"
          alt="EF Hult Prize"
          className="h-auto w-[112px] object-contain lg:hidden"
        />

        {/* Desktop breadcrumb */}
        <p className="hidden type-caption text-muted lg:block">
          EF Hult Prize <span className="mx-1 text-subtle">/</span> Workspace
        </p>

        <h2 className="text-lg font-bold tracking-tight">{activePage}</h2>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold">Authorized User</p>
          <p className="text-xs text-muted">{roleLabel}</p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-heritage/25 bg-heritage/10 text-sm font-bold text-heritage">
          {roleLabel.charAt(0)}
        </div>

        <button
          type="button"
          onClick={onLogout}
          title="Sign out"
          aria-label="Sign out"
          className="glass-button flex items-center justify-center gap-2 px-3 py-2 text-sm"
        >
          <LogOut size={17} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
