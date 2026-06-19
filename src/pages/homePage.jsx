import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ClipboardList,
  CircleCheckBig,
  FileText,
  LayoutDashboard,
  MessageSquare,
  LogOut,
  UserCircle2,
  BedDouble,
  Stethoscope,
  Bell,
  Sparkles,
  LoaderCircle,
  Sun,
  Moon,
  Search,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useDoctorDashboard, useDoctorSummaryQuery } from "../repos/doctorRepo";
import ChatWorkspace from "../components/ChatWorkspace";
import { useChatWorkspace } from "../hooks/useChatWorkspace";
import DoctorAgendaPanel from "../components/DoctorAgendaPanel";
import { useMyDoctorAgenda } from "../repos/doctorRepo";
import DoctorVacationsPanel from "../components/DoctorVacationsPanel";
import {formatMediaTimestamp} from "../components/PatientProfileCard";

export default function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { data, isLoading, isError } = useDoctorDashboard();
  const { data: agendaData, isLoading: agendaLoading } = useMyDoctorAgenda();
  const [theme, setTheme] = useState("dark");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [summarySearch, setSummarySearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const chatWorkspace = useChatWorkspace({ isChatOpen: activeTab === "chat" });

  useEffect(() => {
    const savedTheme = localStorage.getItem("medics-theme");
    const nextTheme = savedTheme === "light" ? "light" : "dark";

    setTheme(nextTheme);
    if (nextTheme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, []);

  useEffect(() => {
    if (location.state?.openChat) {
      setActiveTab("chat");
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.openSchedule) {
      setActiveTab("appointments");
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.openSummary) {
      setActiveTab("summary");
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const doctorName = useMemo(() => {
    if (!user) return "Doctor";
    return user.attributes.first_name;
  }, [user]);

  const stats = {
    today_appointments: data?.data?.today_appointments ?? 0,
    pending_appointments: data?.data?.pending_appointments ?? 0,
    completed_today: data?.data?.completed_today ?? 0,
  };

  const agenda = agendaData?.data?.attributes?.agenda ?? [];

  const { data: summaryData, isLoading: summaryLoading } = useDoctorSummaryQuery(summarySearch);

  const nextAppointment = useMemo(() => {
    const flattenedAppointments = agenda.flatMap((day) =>
      (day.booked_appointments ?? []).map((appointment) => ({
        ...appointment,
        full_date: day.full_date,
        day_name: day.day_name,
        day_number: day.day_number,
        month_name: day.month_name,
      })),
    );

    return flattenedAppointments.find((appointment) => appointment.status === "pending") ?? flattenedAppointments[0] ?? null;
  }, [agenda]);

  const dashboardCards = [
    {
      title: "Today's Appointments",
      value: stats.today_appointments,
      hint: "Scheduled for today",
      icon: <CalendarDays size={20} />,
    },
    {
      title: "Pending Appointments",
      value: stats.pending_appointments,
      hint: "To be completed",
      icon: <ClipboardList size={20} />,
    },
    {
      title: "Completed Today",
      value: stats.completed_today,
      hint: "Completed today",
      icon: <CircleCheckBig size={20} />,
    },
  ];

  const summaryPatients = summaryData?.data.data?.patients ?? [];

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const unreadNotificationCount = Object.values(chatWorkspace.unreadMap).filter(Boolean).length;

  const openChatFromNotification = (patientId) => {
    const targetPatient = chatWorkspace.sortedPatients.find((patient) => String(patient.id) === String(patientId));

    if (targetPatient) {
      chatWorkspace.selectPatient(targetPatient);
    }

    setNotificationsOpen(false);
    setActiveTab("chat");
  };

  const openAppointmentPage = (appointmentId) => {
    navigate(`/doctors/appointments/${appointmentId}`);
  };

  const openPatientProfile = (patientId) => {
    navigate(`/patients/${patientId}`, { state: { fromSummary: true } });
  };

  const openPatientAppointments = (patientId) => {
    navigate(`/doctors/summary/patients/${patientId}/appointments`);
  };

  const toggleTheme = () => {
    setTheme((currentTheme) => {
      const nextTheme = currentTheme === "dark" ? "light" : "dark";

      localStorage.setItem("medics-theme", nextTheme);
      if (nextTheme === "light") {
        document.documentElement.setAttribute("data-theme", "light");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }

      return nextTheme;
    });
  };

  return (
    <main
      className={`h-screen w-full overflow-hidden bg-linear-to-br ${
        theme === "light"
          ? "from-medics-bg via-white to-medics-light/60"
          : "from-medics-bg via-[#122425] to-[#183638]"
      }`}
    >
      <div className="grid h-full w-full gap-4 p-4 lg:grid-cols-[260px_1fr]">
        <aside className="flex h-full flex-col rounded-3xl border border-medics-light/70 bg-medics-bg/70 p-4 shadow-2xl backdrop-blur-sm">
          <div className="mb-6 flex items-center gap-3 border-b border-medics-light/40 pb-4">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-linear-to-br from-medics-primary to-medics-secondary text-white shadow-lg shadow-medics-primary/40">
              <Stethoscope size={20} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-accent">Medics</p>
              <p className="text-sm font-bold text-medics-dark">Doctor Console</p>
            </div>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold ${
                activeTab === "dashboard"
                  ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                  : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
              }`}
            >
              <LayoutDashboard size={18} />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("appointments")}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                activeTab === "appointments"
                  ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                  : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
              }`}
            >
              <CalendarDays size={18} />
              Scheduale
            </button>
            <button
              onClick={() => setActiveTab("summary")}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                activeTab === "summary"
                  ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                  : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
              }`}
            >
              <FileText size={18} />
              Summary
            </button>
            <button
              onClick={() => {
                setActiveTab("chat");
                setNotificationsOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                activeTab === "chat"
                  ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                  : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
              }`}
            >
              <MessageSquare size={18} />
              Chat
              {unreadNotificationCount > 0 && (
                <span className="ml-auto inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                  {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("vacations")}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                activeTab === "vacations"
                  ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                  : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
              }`}
            >
              <BedDouble size={18} />
              Vacations
            </button>
          </nav>

          <button
            onClick={handleLogout}
            className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl border border-medics-light/70 bg-medics-bg/40 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </aside>

        <section className="h-full overflow-y-auto rounded-3xl border border-medics-light/70 bg-medics-bg/60 p-4 shadow-2xl backdrop-blur-sm sm:p-6">
          {activeTab !== "chat" && (
            <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-medics-secondary">Dashboard</p>
                <h1 className="mt-2 text-2xl font-black text-medics-dark sm:text-3xl">Welcome back, Dr. {doctorName}</h1>
                <p className="mt-1 text-sm font-medium text-medics-accent">Your clinic overview for today.</p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
                >
                  {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                  {theme === "dark" ? "Light" : "Dark"}
                </button>
                <div className="relative">
                  <button
                    onClick={() => setNotificationsOpen((current) => !current)}
                    className="relative grid h-10 w-10 place-items-center rounded-xl border border-medics-light/60 bg-medics-bg/40 text-medics-accent transition-colors hover:text-medics-dark"
                    aria-label="Chat notifications"
                  >
                    <Bell size={16} />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                        {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                      </span>
                    )}
                  </button>

                  {notificationsOpen && (
                    <div className="absolute right-0 top-12 z-20 w-80 rounded-2xl border border-medics-light/70 bg-medics-bg/95 p-3 shadow-2xl backdrop-blur-md">
                      <div className="mb-2 flex items-center justify-between border-b border-medics-light/50 pb-2">
                        <p className="text-sm font-black text-medics-dark">Chat notifications</p>
                        <span className="text-[11px] font-semibold text-medics-accent">{chatWorkspace.notifications.length} recent</span>
                      </div>

                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {chatWorkspace.notifications.length ? (
                          chatWorkspace.notifications.map((notification) => (
                            <button
                              key={notification.id}
                              onClick={() => openChatFromNotification(notification.patientId)}
                              className="w-full rounded-xl border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-left transition-colors hover:border-medics-secondary"
                            >
                              <p className="text-xs font-bold text-medics-secondary">{notification.title}</p>
                              <p className="mt-1 line-clamp-2 text-xs text-medics-accent">{notification.body}</p>
                              <p className="mt-1 text-[10px] font-semibold text-medics-accent/80">{notification.at}</p>
                            </button>
                          ))
                        ) : (
                          <div className="rounded-xl border border-dashed border-medics-light/70 px-3 py-5 text-center text-xs font-semibold text-medics-accent">
                            No chat notifications yet.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => navigate("/doctors/profile")}
                  className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
                >
                  <UserCircle2 size={18} />
                  Profile
                </button>
              </div>
            </header>
          )}

          {activeTab === "chat" ? (
            <ChatWorkspace workspace={chatWorkspace} />
          ) : isLoading ? (
            <div className="grid min-h-70 place-items-center rounded-2xl border border-medics-light/60 bg-medics-bg/30">
              <div className="flex items-center gap-2 text-sm font-semibold text-medics-accent">
                <LoaderCircle size={18} className="animate-spin" />
                Loading dashboard metrics...
              </div>
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-5 text-sm font-semibold text-red-200">
              Could not load dashboard data. Please try again.
            </div>
          ) : (
            <>
              {activeTab === "dashboard" ? (
                <section className="space-y-6">
                  <section className="grid gap-4 md:grid-cols-3">
                    {dashboardCards.map((card) => (
                      <article
                        key={card.title}
                        className="rounded-2xl border border-medics-light/60 bg-linear-to-b from-medics-bg/30 to-medics-bg/10 p-5"
                      >
                        <div className="mb-4 inline-flex rounded-xl bg-medics-primary/15 p-2 text-medics-accent">
                          {card.icon}
                        </div>
                        <h2 className="text-sm font-bold text-medics-secondary">{card.title}</h2>
                        <p className="mt-2 text-4xl font-black leading-none text-medics-dark">{card.value}</p>
                        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-medics-accent/85">{card.hint}</p>
                      </article>
                    ))}
                  </section>

                  <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/20 p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-medics-dark">Next Appointment</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-medics-primary/15 px-3 py-1 text-xs font-bold text-medics-accent">
                        <Sparkles size={13} />
                        Upcoming
                      </span>
                    </div>

                    {nextAppointment ? (
                      <div className="mt-4 rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-4">
                        <p className="text-sm font-bold text-medics-dark">{nextAppointment.patient_name}</p>
                        <p className="mt-1 text-sm text-medics-accent">{nextAppointment.reason}</p>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-medics-accent">
                          <span className="rounded-full border border-medics-light/60 bg-medics-bg/40 px-3 py-1">
                            {nextAppointment.day_name} {nextAppointment.day_number} {nextAppointment.month_name}
                          </span>
                          <span className="rounded-full border border-medics-light/60 bg-medics-bg/40 px-3 py-1">
                            {nextAppointment.start_time} - {nextAppointment.end_time}
                          </span>
                          <span className="rounded-full border border-medics-light/60 bg-medics-bg/40 px-3 py-1">
                            {nextAppointment.status}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">
                        No upcoming appointment found.
                      </div>
                    )}
                  </article>
                </section>
              ) : activeTab === "vacations" ? (
                <div className="mt-6">
                  <DoctorVacationsPanel />
                </div>
              ) : activeTab === "summary" ? (
                <section className="mt-6 rounded-2xl border border-medics-light/60 bg-medics-bg/20 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-black text-medics-dark">Summary</h3>
                      <p className="text-sm font-medium text-medics-accent">Patients with completed visits and consultations at this doctor.</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-medics-primary/15 px-3 py-1 text-xs font-bold text-medics-accent">
                      <FileText size={13} />
                      {summaryPatients.length} patients
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2">
                      <Search size={16} className="text-medics-accent" />
                      <input
                        value={summarySearch}
                        onChange={(event) => setSummarySearch(event.target.value)}
                        className="w-full bg-transparent text-sm font-medium text-medics-dark outline-none placeholder:text-medics-accent"
                        placeholder="Search patient by name"
                      />
                    </div>
                  </div>

                  <div className="mt-4 space-y-4">
                    {summaryLoading ? (
                      <div className="flex items-center gap-2 text-sm font-semibold text-medics-accent">
                        <LoaderCircle size={16} className="animate-spin" />
                        Loading summary...
                      </div>
                    ) : summaryPatients.length ? (
                      summaryPatients.map((patientEntry) => (
                        <article key={patientEntry.patient.id} className="rounded-3xl border border-medics-light/60 bg-medics-bg/35 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Completed patient</p>
                              <h4 className="mt-1 text-lg font-black text-medics-dark">{patientEntry.patient.user.first_name} {patientEntry.patient.user.last_name}</h4>
                              <p className="mt-1 text-sm text-medics-accent">{patientEntry.completed_appointments_count} completed appointments</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => openPatientProfile(patientEntry.patient.id)}
                                className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2 text-xs font-bold text-medics-dark hover:border-medics-secondary"
                              >
                                Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => openPatientAppointments(patientEntry.patient.id)}
                                className="rounded-xl border border-medics-primary/40 bg-medics-primary/15 px-4 py-2 text-xs font-bold text-medics-dark hover:border-medics-secondary"
                              >
                                Appointments
                              </button>
                            </div>
                          </div>
                          <p className="mt-3 text-xs font-semibold text-medics-accent">Last completed: {formatMediaTimestamp(patientEntry.last_completed_at) || "N/A"}</p>
                        </article>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">
                        No patients matched the current search.
                      </div>
                    )}
                  </div>
                </section>
              ) : (
                <div className="mt-6">
                  <DoctorAgendaPanel
                    title="Schedule"
                    subtitle={agendaLoading ? "Loading agenda..." : "Your next 7 working days and appointments"}
                    agenda={agenda}
                    emptyMessage={agendaLoading ? "Loading agenda..." : "No working-day agenda found."}
                    onSelectAppointment={openAppointmentPage}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}