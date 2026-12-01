import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { UserPlus, LoaderCircle, ShieldCheck, RefreshCw } from "lucide-react";

const roles = [
  {
    value: "deputy_campus_director",
    label: "Deputy Campus Director",
  },
  {
    value: "events_operations_manager",
    label: "Events & Operations Manager",
  },
];

const roleLabels = {
  campus_director: "Campus Director",
  deputy_campus_director: "Deputy Campus Director",
  events_operations_manager: "Events & Operations Manager",
};

function UserManagement() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("deputy_campus_director");

  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [users, setUsers] = useState([]);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [listError, setListError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setListError("");

    try {
      const { data, error } = await supabase.functions.invoke("create-user", {
        body: { action: "list" },
      });

      if (error) {
        let errorMessage = error.message;

        try {
          if (error.context?.json) {
            const errorData = await error.context.json();
            errorMessage = errorData.error || errorMessage;
          }
        } catch {
          // Keep the original error message.
        }

        throw new Error(errorMessage);
      }

      if (!data || !Array.isArray(data.users)) {
        throw new Error("Invalid account list response.");
      }

      setUsers(data.users);
    } catch (error) {
      setListError(error.message || "Unable to load accounts.");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("create-user", {
        body: {
          action: "create",
          email: email.trim().toLowerCase(),
          password,
          role,
        },
      });

      if (error) {
        let errorMessage = error.message;

        try {
          if (error.context?.json) {
            const errorData = await error.context.json();
            errorMessage = errorData.error || errorMessage;
          }
        } catch {
          // Keep the original error message.
        }

        throw new Error(errorMessage);
      }

      if (!data?.user) {
        throw new Error(data?.error || "Account creation failed.");
      }

      setMessage(`Account created successfully for ${data.user.email}.`);
      setMessageType("success");

      setEmail("");
      setPassword("");
      setRole("deputy_campus_director");

      await loadUsers();
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-heritage">
          Administration
        </p>

        <h2 className="text-2xl font-bold tracking-tight">User Management</h2>

        <p className="text-sm text-muted">
          Create accounts and manage access to the application.
        </p>
      </div>

      {/* Account creation */}
      <div className="glass-card max-w-2xl rounded-2xl p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-heritage/15 text-heritage">
            <UserPlus size={21} />
          </div>

          <div>
            <h3 className="font-semibold">Create New Account</h3>
            <p className="text-xs text-muted">
              Set the user's login credentials and permissions.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-5">
          <div>
            <label
              htmlFor="user-email"
              className="mb-2 block text-sm font-medium"
            >
              Email Address
            </label>

            <input
              id="user-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              autoComplete="off"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition focus:border-heritage"
            />
          </div>

          <div>
            <label
              htmlFor="user-password"
              className="mb-2 block text-sm font-medium"
            >
              Password
            </label>

            <input
              id="user-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition focus:border-heritage"
            />

            <p className="mt-2 text-xs text-muted">
              You will assign this password to the account holder.
            </p>
          </div>

          <div>
            <label
              htmlFor="user-role"
              className="mb-2 block text-sm font-medium"
            >
              Account Role
            </label>

            <select
              id="user-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C2635] px-4 py-3 text-sm outline-none transition focus:border-heritage"
            >
              {roles.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {message && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                messageType === "success"
                  ? "border-green-500/20 bg-green-500/10 text-green-400"
                  : "border-red-500/20 bg-red-500/10 text-red-400"
              }`}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-heritage px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus size={17} />
                Create Account
              </>
            )}
          </button>
        </form>
      </div>

      {/* Account list */}
      <div className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">Registered Accounts</h3>
            <p className="mt-1 text-xs text-muted">
              {users.length} account{users.length !== 1 ? "s" : ""} registered
            </p>
          </div>

          <button
            type="button"
            onClick={loadUsers}
            disabled={loadingUsers}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loadingUsers ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {listError ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {listError}
          </div>
        ) : loadingUsers ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
            <LoaderCircle size={17} className="animate-spin" />
            Loading accounts...
          </div>
        ) : users.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No registered accounts found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-muted">
                  <th className="px-3 py-3 font-medium">Email Address</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Created On</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.user_id}
                    className="border-b border-white/5 last:border-0"
                  >
                    <td className="px-3 py-4 font-medium">{user.email}</td>

                    <td className="px-3 py-4">
                      <span className="rounded-lg bg-white/5 px-2.5 py-1.5 text-xs">
                        {roleLabels[user.role] || user.role}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-xs text-muted">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Information */}
      <div className="flex max-w-2xl gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-sky" />

        <div>
          <p className="text-sm font-medium">Account permissions</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Only the Campus Director can create and view accounts. New accounts
            are automatically confirmed and receive permissions associated with
            their assigned role.
          </p>
        </div>
      </div>
    </div>
  );
}

export default UserManagement;
