import { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, LoaderCircle, Search } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDoctorPatientAppointmentsQuery } from "../repos/doctorRepo";
import { formatDateOnly } from "../utils/patientUtils";

export default function DoctorPatientAppointmentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { patientId } = useParams();
  const [dateFilter, setDateFilter] = useState("");

  const { data: summaryData, isLoading, isError, error } = useDoctorPatientAppointmentsQuery(patientId, dateFilter);
  const appointments = summaryData?.data?.appointments?.data ?? summaryData?.data?.appointments ?? [];
  const patient = summaryData?.data?.patient ?? null;
  const patientIdValue = summaryData?.data?.patient_id ?? patientId;
  const patientUser = patient?.relationships?.user?.[0] ?? patient?.relationships?.user ?? null;
  const patientName = useMemo(() => {
    const first = patientUser?.first_name || "Patient";
    const last = patientUser?.last_name || "";
    return `${first} ${last}`.trim();
  }, [patientUser]);

  const goBack = () => {
    navigate("/doctors/dashboard", { replace: true, state: { openSummary: true } });
  };

  const openAppointment = (appointmentId) => {
    navigate(`/doctors/appointments/${appointmentId}`, {
      state: { backTo: location.pathname },
    });
  };

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg via-[#122425] to-[#183638] p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-4 shadow-xl backdrop-blur-sm">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back to summary
          </button>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Patient appointments</p>
            <h1 className="mt-1 text-xl font-black text-medics-dark">{patientName || "Patient appointments"}</h1>
          </div>
        </header>

        <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <article className="rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Completed appointments</p>
                <h2 className="mt-1 text-2xl font-black text-medics-dark">Appointments with consultations</h2>
                <p className="mt-1 text-sm font-medium text-medics-accent">{patientName}</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-medics-primary/15 px-3 py-1 text-xs font-bold text-medics-accent">
                <CalendarDays size={13} />
                {appointments.length} results
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2">
                <Search size={16} className="text-medics-accent" />
                <input
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  type="date"
                  className="w-full bg-transparent text-sm font-medium text-medics-dark outline-none"
                />
              </div>
              {dateFilter ? (
                <button
                  type="button"
                  onClick={() => setDateFilter("")}
                  className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-xs font-bold text-medics-dark hover:border-medics-secondary"
                >
                  Clear
                </button>
              ) : null}
            </div>

            <div className="mt-4 space-y-3">
              {isLoading ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-medics-accent">
                  <LoaderCircle size={16} className="animate-spin" />
                  Loading appointments...
                </div>
              ) : isError ? (
                <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-5 text-sm font-semibold text-red-100">
                  {error?.response?.data?.message || "Could not load patient appointments."}
                </div>
              ) : appointments.length ? (
                appointments.map((appointment) => {
                  const appointmentAttributes = appointment.attributes ?? {};
                  const consultation = appointment.relationships?.consultation ?? null;
                  const consultationAttributes = consultation?.attributes ?? {};

                  return (
                    <button
                      key={appointment.id}
                      type="button"
                      onClick={() => openAppointment(appointment.id)}
                      className="w-full rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-4 text-left transition-all hover:border-medics-secondary"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-black text-medics-dark">{appointmentAttributes.reason || `Appointment #${appointment.id}`}</h3>
                          <p className="mt-1 text-sm text-medics-accent">{appointmentAttributes.appointment_date} | {appointmentAttributes.start_time} - {appointmentAttributes.end_time}</p>
                        </div>
                        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-emerald-100">
                          completed
                        </span>
                      </div>

                      <div className="mt-3 grid gap-3 md:grid-cols-3">
                        <SmallInfo label="Diagnosis" value={consultationAttributes.diagnosis} />
                        <SmallInfo label="Next visit" value={consultationAttributes.next_visit_date} />
                        <SmallInfo label="Consultation date" value={consultationAttributes.created_at} />
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">
                  No completed appointments found for this date.
                </div>
              )}
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}

function SmallInfo({ label, value }) {
  return (
    <div className="rounded-xl border border-medics-light/60 bg-medics-bg/30 px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}