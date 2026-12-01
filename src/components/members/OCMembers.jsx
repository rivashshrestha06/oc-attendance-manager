import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  UserRound,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

function OCMembers() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [crn, setCrn] = useState("");
  const [post, setPost] = useState("");
  const [saving, setSaving] = useState(false);

  async function fetchMembers() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("oc_members")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      setError(error.message);
    } else {
      setMembers(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchMembers();
  }, []);

  function openAddForm() {
    setEditingId(null);
    setName("");
    setCrn("");
    setPost("");
    setError("");
    setShowForm(true);
  }

  function openEditForm(member) {
    setEditingId(member.id);
    setName(member.name);
    setCrn(member.crn || "");
    setPost(member.post);
    setError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setName("");
    setCrn("");
    setPost("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim() || !post.trim()) return;

    setSaving(true);
    setError("");

    const memberData = {
      name: name.trim(),
      crn: crn.trim(),
      post: post.trim(),
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("oc_members")
        .update(memberData)
        .eq("id", editingId);
    } else {
      result = await supabase.from("oc_members").insert([memberData]);
    }

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    closeForm();
    await fetchMembers();
    setSaving(false);
  }

  async function handleDelete(member) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${member.name}?`,
    );

    if (!confirmed) return;

    setError("");

    const { error } = await supabase
      .from("oc_members")
      .delete()
      .eq("id", member.id);

    if (error) {
      setError(error.message);
      return;
    }

    await fetchMembers();
  }

  const filteredMembers = members.filter((member) => {
    const query = search.toLowerCase();

    return (
      member.name.toLowerCase().includes(query) ||
      (member.crn || "").toLowerCase().includes(query) ||
      member.post.toLowerCase().includes(query)
    );
  });

  return (
    <div className="mt-10">
      {/* Page heading */}
      <section className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky">
            Workspace · People
          </p>

          <h1 className="type-display">
            OC <span className="text-heritage">Members</span>
          </h1>

          <p className="type-body max-w-lg text-muted">
            Manage your Organizing Committee members and their assigned posts.
          </p>
        </div>

        <button onClick={openAddForm} className="glass-button w-full sm:w-auto">
          <Plus size={17} />
          Add Member
        </button>
      </section>

      {/* Member statistics */}
      <section className="mt-10 border-y border-white/10 py-6">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-heritage/10 p-3 text-heritage">
            <Users size={21} />
          </div>

          <div>
            <p className="type-caption text-muted">Registered OC Members</p>

            <p className="type-stat">{members.length}</p>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="mt-8">
        <div className="relative max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, CRN or post..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-sky/50"
          />
        </div>
      </section>

      {/* Add / Edit form */}
      {showForm && (
        <section className="glass-panel mt-6 rounded-2xl p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="type-section">
                {editingId ? "Edit Member" : "Add New Member"}
              </h2>

              <p className="type-caption mt-1 text-muted">
                Enter the member's name and assigned post.
              </p>
            </div>

            <button
              onClick={closeForm}
              className="rounded-lg p-2 text-muted transition hover:bg-white/5 hover:text-white"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-muted">
                Full Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter member name"
                required
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-muted">
                College Roll Number (CRN)
              </label>

              <input
                type="text"
                value={crn}
                onChange={(e) => setCrn(e.target.value)}
                placeholder="Enter college roll number"
                required
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-muted">
                Post
              </label>

              <input
                type="text"
                value={post}
                onChange={(e) => setPost(e.target.value)}
                placeholder="e.g. Events Team"
                required
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />
            </div>

            <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="glass-button justify-center disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Member"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Error message */}
      {error && (
        <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Members list */}
      <section className="mt-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="type-section">Committee Directory</h2>

            <p className="type-caption mt-1 text-muted">
              {filteredMembers.length} members displayed
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-muted">
            Loading committee members...
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-5 text-center">
            <div className="mb-4 text-muted/70">
              <UserRound size={30} strokeWidth={1.4} />
            </div>

            <h3 className="font-semibold">
              {search ? "No members found" : "No members added yet"}
            </h3>

            <p className="type-caption mt-2 max-w-xs text-muted">
              {search
                ? "Try searching with a different name or post."
                : "Start building your committee directory by adding your first member."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/10">
            {filteredMembers.map((member, index) => (
              <div
                key={member.id}
                className={`flex items-center justify-between gap-3 px-4 py-4 sm:px-5 ${
                  index !== filteredMembers.length - 1
                    ? "border-b border-white/10"
                    : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky/10 text-sm font-bold text-sky">
                    {member.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gallery">
                      {member.name}
                    </p>

                    <p className="mt-1 text-xs text-sky">
                      CRN: {member.crn || "Not assigned"}
                    </p>

                    <p className="mt-1 truncate text-xs text-muted">
                      {member.post}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => openEditForm(member)}
                    className="rounded-lg p-2.5 text-muted transition hover:bg-sky/10 hover:text-sky"
                    aria-label={`Edit ${member.name}`}
                    title="Edit member"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => handleDelete(member)}
                    className="rounded-lg p-2.5 text-muted transition hover:bg-red-400/10 hover:text-red-300"
                    aria-label={`Delete ${member.name}`}
                    title="Delete member"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default OCMembers;
