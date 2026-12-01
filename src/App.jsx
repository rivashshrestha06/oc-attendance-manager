import { lazy, Suspense } from "react";

const OCMembers = lazy(() => import("./components/members/OCMembers"));
const Events = lazy(() => import("./components/events/Events"));
const Attendance = lazy(() => import("./components/attendance/Attendance"));
const PDFReportSettings = lazy(
  () => import("./components/settings/PDFReportSettings"),
);
const UserManagement = lazy(() => import("./components/users/UserManagement"));
import {
  CalendarDays,
  ClipboardCheck,
  Users,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import { supabase } from "./lib/supabase";
import Login from "./components/auth/Login";
import { useEffect, useState, useRef } from "react";
function Dashboard({ role }) {
  const [activePage, setActivePage] = useState(
    role === "events_operations_manager" ? "Attendance" : "Dashboard",
  );
  const [dashboardLoading, setDashboardLoading] = useState(true);

  const [dashboardStats, setDashboardStats] = useState({
    members: 0,
    events: 0,
    attendanceRate: 0,
    attendanceRecords: 0,
  });

  const [recentEvents, setRecentEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [memberAttendance, setMemberAttendance] = useState([]);
  async function fetchDashboardData() {
    setDashboardLoading(true);

    const [membersResult, eventsResult, attendanceResult] = await Promise.all([
      supabase.from("oc_members").select("id, name").order("name"),

      supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: false }),

      supabase
        .from("event_participants")
        .select("member_id, attendance_status"),
    ]);

    if (membersResult.error || eventsResult.error || attendanceResult.error) {
      console.error(
        "Dashboard data error:",
        membersResult.error || eventsResult.error || attendanceResult.error,
      );

      setDashboardLoading(false);
      return;
    }

    const events = eventsResult.data || [];
    const attendance = attendanceResult.data || [];

    const markedAttendance = attendance.filter(
      (record) => record.attendance_status !== "pending",
    );

    const attended = markedAttendance.filter(
      (record) =>
        record.attendance_status === "present" ||
        record.attendance_status === "late",
    );

    const attendanceRate =
      markedAttendance.length > 0
        ? Math.round((attended.length / markedAttendance.length) * 100)
        : 0;

    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kathmandu",
    });

    const upcoming = events
      .filter((event) => event.event_date >= today)
      .sort((a, b) => a.event_date.localeCompare(b.event_date));

    setDashboardStats({
      members: membersResult.data?.length || 0,
      events: events.length,
      attendanceRate,
      attendanceRecords: markedAttendance.length,
    });

    setRecentEvents(events.slice(0, 3));
    setUpcomingEvents(upcoming.slice(0, 3));
    const individualAttendance = (membersResult.data || []).map((member) => {
      const memberRecords = attendance.filter(
        (record) =>
          record.member_id === member.id &&
          record.attendance_status !== "pending",
      );

      const attendedCount = memberRecords.filter(
        (record) =>
          record.attendance_status === "present" ||
          record.attendance_status === "late",
      ).length;

      return {
        id: member.id,
        name: member.name,
        percentage:
          memberRecords.length > 0
            ? Math.round((attendedCount / memberRecords.length) * 100)
            : null,
        totalRecords: memberRecords.length,
      };
    });

    setMemberAttendance(individualAttendance);
    setDashboardLoading(false);
  }
  useEffect(() => {
    if (activePage === "Dashboard") {
      fetchDashboardData();
    }
  }, [activePage]);
  return (
    <main className="relative min-h-screen p-3 pb-24 sm:p-4 sm:pb-24 lg:p-5 text-gallery">
      {/* Ambient background */}
      <div className="ambient-orb left-[-120px] top-[100px] bg-heritage" />
      <div className="ambient-orb bottom-[-120px] right-[5%] bg-sky" />

      <div className="relative z-10 flex w-full flex-col gap-4 lg:flex-row lg:gap-7">
        <Sidebar
          activePage={activePage}
          onNavigate={(page) => {
            if (
              role !== "events_operations_manager" &&
              (page !== "User Management" || role === "campus_director")
            ) {
              setActivePage(page);
            }
          }}
          role={role}
        />

        <section className="min-w-0 flex-1 pl-0 lg:pl-4">
          <Header
            role={role}
            activePage={activePage}
            onLogout={() => supabase.auth.signOut()}
          />
          <Suspense
            fallback={
              <div className="mt-10 flex min-h-[300px] items-center justify-center">
                <p className="type-body text-muted">Loading section...</p>
              </div>
            }
          >
            {activePage === "Dashboard" ? (
              <div className="mt-10">
                {/* Welcome section */}
                <section className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
                  <div className="flex max-w-3xl flex-col gap-8">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-sky">
                      Organizing Committee · 2026/27
                    </p>

                    <h1 className="text-[clamp(2.1rem,4vw,3.5rem)] font-semibold leading-[1.25] tracking-[-0.045em]">
                      OC{" "}
                      <span className="text-heritage">Attendance Manager</span>
                    </h1>

                    <p className="max-w-xl text-[clamp(0.9rem,1.15vw,1.05rem)] leading-[1.9] text-muted">
                      Your workspace for managing committee events, attendance
                      and member records.
                    </p>
                  </div>
                </section>

                {/* Statistics strip */}
                <section className="mt-12 border-y border-white/10 py-6">
                  <div className="grid grid-cols-3 divide-x divide-white/10">
                    <StatItem
                      label="OC Members"
                      value={dashboardLoading ? "..." : dashboardStats.members}
                      icon={<Users size={17} />}
                    />

                    <StatItem
                      label="Total Events"
                      value={dashboardLoading ? "..." : dashboardStats.events}
                      icon={<CalendarDays size={17} />}
                    />

                    <StatItem
                      label="Attendance"
                      value={
                        dashboardLoading
                          ? "..."
                          : `${dashboardStats.attendanceRate}%`
                      }
                      icon={<ClipboardCheck size={17} />}
                    />
                  </div>
                </section>

                {/* Main content */}
                <section className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
                  {/* Recent events */}
                  <div>
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="type-section">Recent Events</h2>

                        <p className="type-caption mt-1 text-muted">
                          Your latest committee activities
                        </p>
                      </div>

                      <button className="flex items-center gap-2 text-sm font-semibold text-sky transition hover:text-white">
                        View all
                        <ArrowUpRight size={16} />
                      </button>
                    </div>

                    <div
                      className={`mt-6 flex min-h-[220px] flex-col rounded-xl border border-dashed border-white/15 px-4 py-8 sm:min-h-[260px] sm:px-6 ${
                        !dashboardLoading && recentEvents.length > 0
                          ? "items-stretch justify-start text-left"
                          : "items-center justify-center text-center"
                      }`}
                    >
                      {dashboardLoading ? (
                        <p className="text-sm text-[#A6A9B5]">
                          Loading events...
                        </p>
                      ) : recentEvents.length === 0 ? (
                        <p className="text-sm text-[#A6A9B5]">
                          No events available yet.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {recentEvents.map((event) => (
                            <div
                              key={event.id}
                              className="flex items-center justify-between gap-4"
                            >
                              <div>
                                <p className="font-medium text-[#F4F2F5]">
                                  {event.title}
                                </p>
                                <p className="text-xs text-[#A6A9B5]">
                                  {new Date(
                                    event.event_date + "T00:00:00",
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                              <span className="text-xs text-[#A6A9B5]">
                                {event.venue || "Venue not specified"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Attendance overview */}
                  <div>
                    <h2 className="type-section">Attendance Overview</h2>

                    <p className="type-caption mt-1 text-muted">
                      Committee participation summary
                    </p>

                    <div className="mt-6 space-y-5">
                      <div className="flex items-start gap-4 border-b border-white/10 pb-5">
                        <div className="rounded-lg bg-sky/10 p-3 text-sky">
                          <ClipboardCheck size={19} />
                        </div>

                        <div>
                          <p className="font-semibold">Attendance records</p>

                          <p className="type-caption mt-1 text-muted">
                            {dashboardLoading
                              ? "Loading attendance records..."
                              : `${dashboardStats.attendanceRecords} attendance records marked`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 border-b border-white/10 pb-5">
                        <div className="rounded-lg bg-heritage/10 p-3 text-heritage">
                          <Clock3 size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">Upcoming activities</p>

                          <div className="type-caption mt-1 text-muted">
                            {dashboardLoading ? (
                              <p>Loading upcoming activities...</p>
                            ) : upcomingEvents.length === 0 ? (
                              <p>No upcoming events scheduled.</p>
                            ) : (
                              <div className="space-y-3">
                                {upcomingEvents.map((event) => (
                                  <div key={event.id}>
                                    <p className="font-medium text-[#F4F2F5]">
                                      {event.title}
                                    </p>

                                    <p>
                                      {new Date(
                                        event.event_date + "T00:00:00",
                                      ).toLocaleDateString()}
                                      {event.event_time
                                        ? ` · ${event.event_time.slice(0, 5)}`
                                        : ""}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-1">
                        {dashboardLoading
                          ? "Calculating attendance insights..."
                          : dashboardStats.attendanceRecords === 0
                            ? "Attendance insights will appear once records are marked."
                            : `${dashboardStats.attendanceRate}% overall attendance across ${dashboardStats.attendanceRecords} marked records.`}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Footer */}
                {/* Individual Attendance */}
                <section className="mt-12">
                  <div className="mb-5">
                    <h2 className="type-section">Individual Attendance</h2>
                    <p className="type-caption mt-1 text-muted">
                      Attendance performance of each OC member
                    </p>
                  </div>

                  {dashboardLoading ? (
                    <p className="text-sm text-muted">
                      Loading individual attendance...
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {memberAttendance.map((member) => (
                        <div
                          key={member.id}
                          className="glass-card rounded-xl p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="min-w-0 truncate text-sm font-semibold text-gallery">
                              {member.name}
                            </p>

                            <span className="shrink-0 text-sm font-bold text-sky">
                              {member.percentage === null
                                ? "No records"
                                : `${member.percentage}%`}
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-muted">
                            {member.totalRecords === 0
                              ? "No marked attendance yet"
                              : `${member.totalRecords} marked attendance records`}
                          </p>

                          {member.percentage !== null && (
                            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-heritage transition-all"
                                style={{
                                  width: `${member.percentage}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
                <footer className="mt-16 border-t border-white/10 py-5">
                  <p className="type-caption text-subtle">
                    OC Attendance Manager
                    <span className="mx-2">·</span>
                    EF Hult Prize at KhEC
                    <span className="mx-2">·</span>
                    2026/27
                  </p>
                </footer>
              </div>
            ) : activePage === "OC Members" ? (
              <OCMembers />
            ) : activePage === "Events" ? (
              <Events />
            ) : activePage === "Attendance" ? (
              <Attendance />
            ) : activePage === "PDF Report Settings" ? (
              <PDFReportSettings />
            ) : activePage === "User Management" &&
              role === "campus_director" ? (
              <UserManagement />
            ) : (
              <div className="mt-10">
                <h1 className="type-page">{activePage}</h1>
                <p className="type-body mt-3 text-muted">
                  This section is coming soon.
                </p>
              </div>
            )}
          </Suspense>
        </section>
      </div>
    </main>
  );
}

function App() {
  const [authStatus, setAuthStatus] = useState("checking");
  const [userRole, setUserRole] = useState(null);

  const authStatusRef = useRef("checking");
  const verifiedUserIdRef = useRef(null);
  const verificationInProgressRef = useRef(null);

  useEffect(() => {
    let active = true;

    const validRoles = [
      "campus_director",
      "deputy_campus_director",
      "events_operations_manager",
    ];

    function updateAuthStatus(status) {
      authStatusRef.current = status;
      setAuthStatus(status);
    }

    async function verifyUserRole(session) {
      if (!session) {
        verifiedUserIdRef.current = null;
        setUserRole(null);
        updateAuthStatus("signed-out");
        return;
      }

      const userId = session.user?.id;

      if (!userId) {
        verifiedUserIdRef.current = null;
        setUserRole(null);
        updateAuthStatus("signed-out");
        return;
      }

      // Skip verification if this user is already authorized.
      if (
        verifiedUserIdRef.current === userId &&
        authStatusRef.current === "authorized"
      ) {
        return;
      }

      // Prevent duplicate verification requests.
      if (verificationInProgressRef.current === userId) {
        return;
      }

      verificationInProgressRef.current = userId;

      if (verifiedUserIdRef.current !== userId) {
        setUserRole(null);
        updateAuthStatus("checking");
      }

      try {
        const { data, error } = await supabase.rpc("current_user_role");

        if (!active) return;

        if (error) {
          console.error("Role verification error:", error);

          verifiedUserIdRef.current = null;
          setUserRole(null);
          updateAuthStatus("error");
          return;
        }

        if (validRoles.includes(data)) {
          verifiedUserIdRef.current = userId;
          setUserRole(data);
          updateAuthStatus("authorized");
        } else {
          verifiedUserIdRef.current = null;
          setUserRole(null);

          await supabase.auth.signOut();

          if (active) {
            updateAuthStatus("denied");
          }
        }
      } finally {
        if (verificationInProgressRef.current === userId) {
          verificationInProgressRef.current = null;
        }
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        verifiedUserIdRef.current = null;
        setUserRole(null);
        updateAuthStatus("signed-out");
        return;
      }

      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        Promise.resolve().then(() => {
          if (active) {
            verifyUserRole(session);
          }
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      verificationInProgressRef.current = null;
    };
  }, []);

  if (authStatus === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center text-gallery">
        <p className="type-body text-muted">Verifying account permissions...</p>
      </main>
    );
  }

  if (authStatus === "signed-out") {
    return <Login />;
  }

  if (authStatus === "denied") {
    return (
      <main className="flex min-h-screen items-center justify-center p-5 text-gallery">
        <div className="glass-panel max-w-md rounded-2xl p-8 text-center">
          <h1 className="type-page">Access denied</h1>
          <p className="type-body mt-3 text-muted">
            Your account does not have an assigned role. Please contact the
            Campus Director.
          </p>
          <button
            onClick={() => supabase.auth.signOut()}
            className="glass-button mt-6 w-full justify-center"
          >
            Return to login
          </button>
        </div>
      </main>
    );
  }

  if (authStatus === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center p-5 text-gallery">
        <div className="glass-panel max-w-md rounded-2xl p-8 text-center">
          <h1 className="type-page">Unable to verify access</h1>
          <p className="type-body mt-3 text-muted">
            Something went wrong while checking your account permissions. Please
            refresh the page or check your connection.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="glass-button mt-6 w-full justify-center"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return <Dashboard role={userRole} />;
}

function StatItem({ label, value, icon }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 px-2 sm:gap-3 sm:px-6 lg:px-9">
      <div className="flex flex-wrap items-center gap-1.5 text-muted sm:gap-2">
        {icon}
        <span className="type-caption">{label}</span>
      </div>

      <p className="type-stat">{value}</p>
    </div>
  );
}

export default App;
