import { useEffect, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  MapPin,
  Clock3,
  X,
  Trash2,
  Pencil,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [members, setMembers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState(null);
  const [editingEventId, setEditingEventId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [venue, setVenue] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [guestName, setGuestName] = useState("");
  const [guests, setGuests] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");
  async function fetchEvents() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setEvents(data || []);
    }

    setLoading(false);
  }

  async function fetchMembers() {
    const { data, error } = await supabase
      .from("oc_members")
      .select("id, name, crn, post")
      .order("name", { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setMembers(data || []);
  }

  useEffect(() => {
    fetchEvents();
    fetchMembers();
  }, []);

  function toggleMember(memberId) {
    setSelectedMembers((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId],
    );
  }

  function handleAddGuest() {
    const trimmedName = guestName.trim();

    if (!trimmedName) return;

    setGuests((previous) => [...previous, trimmedName]);
    setGuestName("");
  }

  function handleRemoveGuest(indexToRemove) {
    setGuests((previous) =>
      previous.filter((_, index) => index !== indexToRemove),
    );
  }

  function openCreateForm() {
    setTitle("");
    setDescription("");
    setEventDate("");
    setEventTime("");
    setVenue("");
    setSelectedMembers([]);
    setGuestName("");
    setGuests([]);
    setMemberSearch("");
    setError("");
    setShowForm(true);
  }
  async function openEditForm(event) {
    setError("");

    const [participantsResult, guestsResult] = await Promise.all([
      supabase
        .from("event_participants")
        .select("member_id")
        .eq("event_id", event.id),

      supabase.from("event_guests").select("name").eq("event_id", event.id),
    ]);

    if (participantsResult.error || guestsResult.error) {
      setError(
        participantsResult.error?.message || guestsResult.error?.message,
      );
      return;
    }

    setEditingEventId(event.id);

    setTitle(event.title);
    setDescription(event.description || "");
    setEventDate(event.event_date);
    setEventTime(event.event_time || "");
    setVenue(event.venue || "");

    setSelectedMembers(
      participantsResult.data.map((participant) => participant.member_id),
    );

    setGuests(guestsResult.data.map((guest) => guest.name));

    setGuestName("");
    setMemberSearch("");
    setShowForm(true);
  }
  function closeCreateForm() {
    setShowForm(false);
    setEditingEventId(null);
    setError("");
    setEditingEventId(null);
  }

  async function handleCreateEvent(e) {
    e.preventDefault();
    setError("");

    if (!title.trim() || !eventDate) {
      setError("Event title and date are required.");
      return;
    }

    setSaving(true);

    let createdEventId = null;

    try {
      // 1. Create the event
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .insert([
          {
            title: title.trim(),
            description: description.trim() || null,
            event_date: eventDate,
            event_time: eventTime || null,
            venue: venue.trim() || null,
          },
        ])
        .select("id")
        .single();

      if (eventError) throw eventError;

      createdEventId = eventData.id;

      // 2. Save expected OC members
      if (selectedMembers.length > 0) {
        const participants = selectedMembers.map((memberId) => ({
          event_id: createdEventId,
          member_id: memberId,
        }));

        const { error: participantError } = await supabase
          .from("event_participants")
          .insert(participants);

        if (participantError) throw participantError;
      }

      // 3. Save external guests separately
      if (guests.length > 0) {
        const guestRecords = guests.map((name) => ({
          event_id: createdEventId,
          name,
        }));

        const { error: guestError } = await supabase
          .from("event_guests")
          .insert(guestRecords);

        if (guestError) throw guestError;
      }

      // 4. Close form and refresh events
      setShowForm(false);
      await fetchEvents();
    } catch (err) {
      // Remove the event if saving its related records failed
      if (createdEventId) {
        const { error: rollbackError } = await supabase
          .from("events")
          .delete()
          .eq("id", createdEventId);

        if (rollbackError) {
          setError(
            `${err.message}. Cleanup also failed: ${rollbackError.message}`,
          );
        } else {
          setError(err.message);
        }
      } else {
        setError(
          err.message || "Something went wrong while creating the event.",
        );
      }
    } finally {
      setSaving(false);
    }
  }
  async function handleUpdateEvent(e) {
    e.preventDefault();

    if (!editingEventId) return;

    setSaving(true);
    setError("");

    // Fetch existing participants and guests
    const [participantsResult, guestsResult] = await Promise.all([
      supabase
        .from("event_participants")
        .select("member_id")
        .eq("event_id", editingEventId),

      supabase
        .from("event_guests")
        .select("id, name")
        .eq("event_id", editingEventId),
    ]);

    if (participantsResult.error || guestsResult.error) {
      setError(
        participantsResult.error?.message || guestsResult.error?.message,
      );
      setSaving(false);
      return;
    }

    // Update event details
    const { error: eventError } = await supabase
      .from("events")
      .update({
        title,
        description,
        event_date: eventDate,
        event_time: eventTime || null,
        venue,
      })
      .eq("id", editingEventId);

    if (eventError) {
      setError(eventError.message);
      setSaving(false);
      return;
    }

    // Reconcile OC participants
    const existingMemberIds = participantsResult.data.map(
      (participant) => participant.member_id,
    );

    const membersToAdd = selectedMembers.filter(
      (memberId) => !existingMemberIds.includes(memberId),
    );

    const membersToRemove = existingMemberIds.filter(
      (memberId) => !selectedMembers.includes(memberId),
    );

    if (membersToRemove.length > 0) {
      const { error } = await supabase
        .from("event_participants")
        .delete()
        .eq("event_id", editingEventId)
        .in("member_id", membersToRemove);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    }

    if (membersToAdd.length > 0) {
      const { error } = await supabase.from("event_participants").insert(
        membersToAdd.map((memberId) => ({
          event_id: editingEventId,
          member_id: memberId,
        })),
      );

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    }

    // Reconcile invited guests while preserving existing attendance
    const remainingExistingGuests = [...guestsResult.data];
    const guestsToAdd = [];

    guests.forEach((guestName) => {
      const existingIndex = remainingExistingGuests.findIndex(
        (guest) => guest.name === guestName,
      );

      if (existingIndex !== -1) {
        remainingExistingGuests.splice(existingIndex, 1);
      } else {
        guestsToAdd.push(guestName);
      }
    });

    const guestsToRemove = remainingExistingGuests.map((guest) => guest.id);

    if (guestsToRemove.length > 0) {
      const { error } = await supabase
        .from("event_guests")
        .delete()
        .eq("event_id", editingEventId)
        .in("id", guestsToRemove);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    }

    if (guestsToAdd.length > 0) {
      const { error } = await supabase.from("event_guests").insert(
        guestsToAdd.map((name) => ({
          event_id: editingEventId,
          name,
        })),
      );

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    }

    setShowForm(false);
    setEditingEventId(null);
    setSaving(false);

    await fetchEvents();
  }
  async function handleDeleteEvent(eventId, eventTitle) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${eventTitle}"?\n\nThis will also permanently delete all attendance records and guest records associated with this event.`,
    );

    if (!confirmed) return;

    setDeletingEventId(eventId);
    setError("");

    try {
      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", eventId);

      if (error) throw error;

      await fetchEvents();
    } catch (err) {
      setError(`Unable to delete event: ${err.message}`);
    } finally {
      setDeletingEventId(null);
    }
  }
  return (
    <div className="mt-10">
      {/* Page heading */}
      <section className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky">
            Workspace · Activities
          </p>

          <h1 className="type-display">
            Manage <span className="text-heritage">Events</span>
          </h1>

          <p className="type-body max-w-lg text-muted">
            Create events, manage expected participants, and keep track of your
            committee activities.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="glass-button w-full sm:w-auto"
        >
          <CalendarPlus size={17} />
          Create Event
        </button>
      </section>

      {/* Event statistics */}
      <section className="mt-10 border-y border-white/10 py-6">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-heritage/10 p-3 text-heritage">
            <CalendarDays size={21} />
          </div>

          <div>
            <p className="type-caption text-muted">Total Events</p>

            <p className="type-stat">{events.length}</p>
          </div>
        </div>
      </section>

      {/* Create Event Form */}
      {showForm && (
        <section className="glass-panel mt-8 rounded-2xl p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="type-section">
                {editingEventId ? "Edit Event" : "Create New Event"}
              </h2>
              <p className="type-caption mt-1 text-muted">
                Enter the basic details of your event.
              </p>
            </div>

            <button
              type="button"
              onClick={closeCreateForm}
              className="rounded-lg p-2 text-muted transition hover:bg-white/5 hover:text-white"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form
            onSubmit={editingEventId ? handleUpdateEvent : handleCreateEvent}
            className="grid gap-5 sm:grid-cols-2"
          >
            {/* Event Title */}
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-muted">
                Event Title
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. OC Orientation"
                required
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-muted">
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the event..."
                rows={3}
                className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />
            </div>

            {/* Date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-muted">
                Event Date
              </label>

              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition focus:border-heritage/60"
              />
            </div>

            {/* Time */}
            <div>
              <label className="mb-2 block text-sm font-medium text-muted">
                Event Time
              </label>

              <input
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition focus:border-heritage/60"
              />
            </div>

            {/* Venue */}
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-muted">
                Venue
              </label>

              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Block B, Room B402"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />
            </div>

            {/* Expected OC Members */}
            <div className="sm:col-span-2">
              <div className="mb-3">
                <label className="block text-sm font-medium text-muted">
                  Expected OC Members
                </label>

                <p className="type-caption mt-1 text-muted">
                  Select the committee members expected to attend this event.
                </p>
              </div>

              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search by name, CRN or post..."
                className="mb-4 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />

              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs text-muted">
                  {selectedMembers.length} of {members.length} selected
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedMembers(members.map((member) => member.id))
                  }
                  className="text-xs font-semibold text-sky transition hover:text-white"
                >
                  Select All
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5">
                {members
                  .filter((member) =>
                    `${member.name} ${member.crn} ${member.post}`
                      .toLowerCase()
                      .includes(memberSearch.toLowerCase()),
                  )
                  .map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-white/[0.04]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(member.id)}
                        onChange={() => toggleMember(member.id)}
                        className="h-4 w-4 accent-pink-500"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gallery">
                          {member.name}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {member.crn} · {member.post}
                        </p>
                      </div>
                    </label>
                  ))}

                {members.filter((member) =>
                  `${member.name} ${member.crn} ${member.post}`
                    .toLowerCase()
                    .includes(memberSearch.toLowerCase()),
                ).length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-muted">
                    No members found.
                  </p>
                )}
              </div>
            </div>

            {/* External Guests */}
            <div className="sm:col-span-2">
              <div className="mb-3">
                <label className="block text-sm font-medium text-muted">
                  External Guests
                </label>

                <p className="type-caption mt-1 text-muted">
                  Add guests who are not part of the organizing committee.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddGuest();
                    }
                  }}
                  placeholder="Enter guest name..."
                  className="w-full flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
                />

                <button
                  type="button"
                  onClick={handleAddGuest}
                  disabled={!guestName.trim()}
                  className="glass-button justify-center disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Add Guest
                </button>
              </div>

              {guests.length > 0 && (
                <div className="mt-4 space-y-2">
                  {guests.map((guest, index) => (
                    <div
                      key={`${guest}-${index}`}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                    >
                      <span className="text-sm text-gallery">{guest}</span>

                      <button
                        type="button"
                        onClick={() => handleRemoveGuest(index)}
                        className="rounded-lg p-1.5 text-muted transition hover:bg-red-400/10 hover:text-red-300"
                        aria-label={`Remove ${guest}`}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {guests.length === 0 && (
                <p className="mt-3 text-xs text-muted/70">
                  No external guests added.
                </p>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeCreateForm}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="glass-button justify-center disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? editingEventId
                    ? "Saving Changes..."
                    : "Creating..."
                  : editingEventId
                    ? "Save Changes"
                    : "Create Event"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Events directory */}
      <section className="mt-8">
        <div className="mb-5">
          <h2 className="type-section">Events Directory</h2>

          <p className="type-caption mt-1 text-muted">
            All events registered in your workspace.
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-muted">
            Loading events...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        ) : events.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-5 text-center">
            <div className="mb-4 text-muted/70">
              <CalendarDays size={30} strokeWidth={1.4} />
            </div>

            <h3 className="font-semibold">No events created yet</h3>

            <p className="type-caption mt-2 max-w-xs text-muted">
              Your created events will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <article key={event.id} className="glass-card rounded-2xl p-5">
                <div className="min-w-0">
                  <h3 className="text-lg font-bold leading-snug tracking-tight text-gallery">
                    {event.title}
                  </h3>

                  {event.description && (
                    <p className="mt-4 pt-2 text-[13px] leading-6 text-muted/90">
                      {event.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 space-y-3 border-t border-white/5 pt-2 text-xs text-muted">
                  <div className="flex items-center gap-2">
                    <CalendarDays size={15} className="text-sky" />
                    {event.event_date}
                  </div>

                  {event.event_time && (
                    <div className="flex items-center gap-2">
                      <Clock3 size={15} className="text-sky" />
                      {event.event_time}
                    </div>
                  )}

                  {event.venue && (
                    <div className="flex items-center gap-2">
                      <MapPin size={15} className="text-sky" />
                      {event.venue}
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-white/5 pt-4">
                  <button
                    type="button"
                    onClick={() => openEditForm(event)}
                    disabled={saving || deletingEventId === event.id}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-sky/20 px-3 text-xs font-semibold text-sky transition hover:bg-sky/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Pencil size={14} />
                    Edit Event
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(event.id, event.title)}
                    disabled={deletingEventId === event.id || saving}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-red-400/20 px-3 text-xs font-semibold text-red-300 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    {deletingEventId === event.id
                      ? "Deleting..."
                      : "Delete Event"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Events;
