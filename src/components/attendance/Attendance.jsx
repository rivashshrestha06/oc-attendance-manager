import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, CalendarDays, Download } from "lucide-react";
import { generateAttendancePDF } from "../../lib/generateAttendancePDF";
import { supabase } from "../../lib/supabase";

function Attendance() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [participants, setParticipants] = useState([]);
  const [guests, setGuests] = useState([]);
  const [guestAttendance, setGuestAttendance] = useState({});

  const [participantsLoading, setParticipantsLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPost, setSelectedPost] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);
  const attendanceRequestId = useRef(0);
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

  async function fetchParticipants(
    eventId,
    requestId = attendanceRequestId.current,
  ) {
    setParticipantsLoading(true);
    setAttendanceError("");
    setParticipants([]);
    setAttendanceRecords({});

    const { data, error } = await supabase
      .from("event_participants")
      .select(
        `
        id,
        member_id,
        attendance_status,
        comment,
        oc_members (
          id,
          name,
          crn,
          post
        )
      `,
      )
      .eq("event_id", eventId);
    if (requestId !== attendanceRequestId.current) return;
    if (error) {
      setAttendanceError(error.message);
    } else {
      setParticipants(data || []);

      const records = {};

      (data || []).forEach((participant) => {
        records[participant.id] = {
          status: participant.attendance_status,
          comment: participant.comment || "",
        };
      });

      setAttendanceRecords(records);
    }

    setParticipantsLoading(false);
  }

  async function fetchGuests(eventId, requestId = attendanceRequestId.current) {
    setGuests([]);
    setGuestAttendance({});

    const { data, error } = await supabase
      .from("event_guests")
      .select("id, name, attendance_status")
      .eq("event_id", eventId);
    if (requestId !== attendanceRequestId.current) return;
    if (error) {
      setAttendanceError(error.message);
      return;
    }

    setGuests(data || []);

    const records = {};

    (data || []).forEach((guest) => {
      records[guest.id] = guest.attendance_status;
    });

    setGuestAttendance(records);
  }

  function updateAttendance(participantId, field, value) {
    setAttendanceRecords((previous) => ({
      ...previous,
      [participantId]: {
        status: previous[participantId]?.status || "pending",
        comment: previous[participantId]?.comment || "",
        ...previous[participantId],
        [field]: value,
      },
    }));
  }

  function updateGuestAttendance(guestId, status) {
    setGuestAttendance((previous) => ({
      ...previous,
      [guestId]: status,
    }));
  }

  async function handleSaveAttendance() {
    if (!selectedEvent) return;

    setSavingAttendance(true);
    setAttendanceError("");

    try {
      const participantUpdates = participants.map((participant) => {
        const record = attendanceRecords[participant.id];

        return {
          id: participant.id,
          attendance_status: record?.status || "pending",
          comment: record?.comment || "",
        };
      });

      const guestUpdates = guests.map((guest) => ({
        id: guest.id,
        attendance_status: guestAttendance[guest.id] || "pending",
      }));

      const { error } = await supabase.rpc("save_event_attendance", {
        p_event_id: selectedEvent.id,
        p_participants: participantUpdates,
        p_guests: guestUpdates,
      });

      if (error) {
        throw error;
      }

      await Promise.all([
        fetchParticipants(selectedEvent.id),
        fetchGuests(selectedEvent.id),
      ]);
    } catch (err) {
      setAttendanceError(err.message);
    } finally {
      setSavingAttendance(false);
    }
  }

  async function handleExportPDF() {
    if (!selectedEvent) return;

    setExportingPDF(true);
    setAttendanceError("");

    try {
      await generateAttendancePDF(selectedEvent);
    } catch (err) {
      setAttendanceError(err.message || "Failed to generate PDF.");
    } finally {
      setExportingPDF(false);
    }
  }
  const availablePosts = [
    ...new Set(
      participants
        .map((participant) => participant.oc_members?.post)
        .filter(Boolean),
    ),
  ].sort();

  const filteredParticipants = participants.filter((participant) => {
    const name = participant.oc_members?.name || "";
    const post = participant.oc_members?.post || "";
    const status = attendanceRecords[participant.id]?.status || "pending";

    const matchesName = name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPost = selectedPost === "all" || post === selectedPost;

    const matchesStatus = selectedStatus === "all" || status === selectedStatus;

    return matchesName && matchesPost && matchesStatus;
  });
  useEffect(() => {
    fetchEvents();
  }, []);

  return (
    <div className="mt-10">
      <section className="flex flex-col gap-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky">
          Workspace · Records
        </p>

        <h1 className="type-display">
          Manage <span className="text-heritage">Attendance</span>
        </h1>

        <p className="type-body max-w-lg text-muted">
          Record and manage attendance for your organizing committee events.
        </p>
      </section>

      <section className="mt-10 border-y border-white/10 py-6">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-heritage/10 p-3 text-heritage">
            <ClipboardCheck size={21} />
          </div>

          <div>
            <p className="type-caption text-muted">Available Events</p>
            <p className="type-stat">{events.length}</p>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="type-section">Select an Event</h2>

        {loading ? (
          <p className="py-10 text-center text-sm text-muted">
            Loading events...
          </p>
        ) : error ? (
          <p className="mt-5 text-sm text-red-300">{error}</p>
        ) : events.length === 0 ? (
          <p className="mt-5 text-sm text-muted">
            No events available. Create an event first.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <article
                key={event.id}
                onClick={() => {
                  const requestId = ++attendanceRequestId.current;

                  setSelectedEvent(event);
                  fetchParticipants(event.id, requestId);
                  fetchGuests(event.id, requestId);
                }}
                className={`glass-card cursor-pointer rounded-2xl p-5 transition ${
                  selectedEvent?.id === event.id
                    ? "border border-heritage/50 bg-heritage/[0.06]"
                    : "hover:border-white/20"
                }`}
              >
                <h3 className="font-semibold text-gallery">{event.title}</h3>

                {selectedEvent?.id === event.id && (
                  <p className="mt-2 text-xs font-semibold text-heritage">
                    Selected Event
                  </p>
                )}

                <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <CalendarDays size={15} className="text-sky" />
                  {event.event_date}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <section className="mt-10">
          {/* OC Attendance */}

          {/* OC Attendance */}
          <div className="mb-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-sky">
              Attendance Sheet
            </p>

            <h2 className="type-section">{selectedEvent.title}</h2>

            <p className="type-caption mt-1 text-muted">
              Expected OC members for this event.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSaveAttendance}
                disabled={
                  savingAttendance ||
                  exportingPDF ||
                  participantsLoading ||
                  (participants.length === 0 && guests.length === 0)
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-heritage px-5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingAttendance ? "Saving..." : "Save Attendance"}
              </button>

              <button
                type="button"
                onClick={handleExportPDF}
                disabled={
                  exportingPDF || savingAttendance || participantsLoading
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-sky/20 px-5 text-sm font-semibold text-sky transition hover:bg-sky/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={16} />
                {exportingPDF ? "Generating PDF..." : "Export PDF"}
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          {!participantsLoading && participants.length > 0 && (
            <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search member name..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
              />

              <select
                value={selectedPost}
                onChange={(e) => setSelectedPost(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1C2635] px-4 py-3 text-sm text-gallery outline-none focus:border-heritage/60"
              >
                <option value="all">All Posts</option>
                {availablePosts.map((post) => (
                  <option key={post} value={post}>
                    {post}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1C2635] px-4 py-3 text-sm text-gallery outline-none focus:border-heritage/60"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
              </select>
            </div>
          )}

          {participantsLoading ? (
            <p className="py-10 text-center text-sm text-muted">
              Loading expected members...
            </p>
          ) : participants.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 px-5 py-8 text-center text-sm text-muted">
              No OC members were assigned to this event.
            </p>
          ) : filteredParticipants.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 px-5 py-8 text-center text-sm text-muted">
              No members match your search or filters.
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-white/10">
              {filteredParticipants.map((participant) => (
                <div
                  key={participant.id}
                  className="border-b border-white/5 px-4 py-4 last:border-b-0"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gallery">
                        {participant.oc_members?.name || "Unknown member"}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {participant.oc_members?.crn} ·{" "}
                        {participant.oc_members?.post}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {["pending", "present", "absent", "late"].map(
                        (status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() =>
                              updateAttendance(participant.id, "status", status)
                            }
                            className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                              attendanceRecords[participant.id]?.status ===
                              status
                                ? status === "pending"
                                  ? "bg-white/10 text-gallery"
                                  : status === "present"
                                    ? "bg-emerald-400/15 text-emerald-300"
                                    : status === "absent"
                                      ? "bg-red-400/15 text-red-300"
                                      : "bg-amber-400/15 text-amber-300"
                                : "border border-white/10 text-muted hover:bg-white/5"
                            }`}
                          >
                            {status}
                          </button>
                        ),
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={attendanceRecords[participant.id]?.comment || ""}
                    onChange={(e) =>
                      updateAttendance(
                        participant.id,
                        "comment",
                        e.target.value,
                      )
                    }
                    placeholder="Optional comment (e.g. informed in advance)"
                    className="mt-3 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Invited Guest Attendance */}
          <div className="mt-10">
            <div className="mb-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-sky">
                Guest Records
              </p>

              <h3 className="type-section">Invited Guests</h3>

              <p className="type-caption mt-1 text-muted">
                Guests invited to this event. Their attendance is tracked
                separately from OC members.
              </p>
            </div>

            {guests.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/15 px-5 py-8 text-center text-sm text-muted">
                No invited guests for this event.
              </p>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/10">
                {guests.map((guest) => (
                  <div
                    key={guest.id}
                    className="flex flex-col gap-3 border-b border-white/5 px-4 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="text-sm font-semibold text-gallery">
                      {guest.name}
                    </p>

                    <div className="flex gap-2">
                      {["pending", "present", "absent"].map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() =>
                            updateGuestAttendance(guest.id, status)
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                            guestAttendance[guest.id] === status
                              ? status === "pending"
                                ? "bg-white/10 text-gallery"
                                : status === "present"
                                  ? "bg-emerald-400/15 text-emerald-300"
                                  : "bg-red-400/15 text-red-300"
                              : "border border-white/10 text-muted hover:bg-white/5"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {attendanceError && (
            <p className="mt-5 text-sm text-red-300">{attendanceError}</p>
          )}
        </section>
      )}
    </div>
  );
}

export default Attendance;
