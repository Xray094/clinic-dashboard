import { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, LoaderCircle, Search } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDoctorPatientAppointmentsQuery } from "../repos/doctorRepo";
import { formatDateOnly } from "../utils/patientUtils";
import { formatMediaTimestamp } from "../components/PatientProfileCard"

export default function DoctorPatientAppointmentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { patientId } = useParams();
  const [dateFilter, setDateFilter] = useState("");

  const { data: summaryData, isLoading, isError, error } = useDoctorPatientAppointmentsQuery(patientId, dateFilter);
  const appointments = summaryData?.data?.data.appointments || [];
  const patient = summaryData?.data?.data?.patient ?? null;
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
        
        {/* Header section */}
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

        {/* Main Content: Expanded to full width */}
        <section className="w-full">
          <article className="rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
            
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-medics-light/30 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Completed appointments</p>
                <h2 className="mt-1 text-2xl font-black text-medics-dark">Appointments with consultations</h2>
                <p className="mt-1 text-sm font-medium text-medics-accent">{patientName}</p>
              </div>
              
              <div className="flex items-center flex-wrap gap-3">
                {/* Scaled Up Search Bar */}
                <div className="flex items-center gap-3 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5 min-w-[260px]">
                  <Search size={18} className="text-medics-accent" />
                  <input
                    value={dateFilter}
                    onChange={(event) => setDateFilter(event.target.value)}
                    type="date"
                    className="w-full bg-transparent text-base font-semibold text-medics-dark outline-none preferred-scheme-dark"
                  />
                </div>
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => setDateFilter("")}
                    className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5 text-sm font-bold text-medics-dark hover:border-medics-secondary"
                  >
                    Clear
                  </button>
                )}
                <span className="inline-flex items-center gap-2 rounded-xl bg-medics-primary/15 px-4 py-2.5 text-sm font-bold text-medics-accent border border-medics-light/40">
                  <CalendarDays size={15} />
                  {appointments.length} results
                </span>
              </div>
            </div>

            {/* Grid Container */}
            <div className="mt-6">
              {isLoading ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-medics-accent py-6">
                  <LoaderCircle size={16} className="animate-spin" />
                  Loading appointments...
                </div>
              ) : isError ? (
                <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-5 text-sm font-semibold text-red-100">
                  {error?.response?.data?.message || "Could not load patient appointments."}
                </div>
              ) : appointments.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {appointments.map((appointment) => {
                    const appointmentAttributes = appointment.attributes ?? {};
                    const consultation = appointment.relationships?.consultation ?? null;
                    const consultationAttributes = consultation?.attributes ?? {};

                    return (
                      <button
                        key={appointment.id}
                        type="button"
                        onClick={() => openAppointment(appointment.id)}
                        className="flex flex-col justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-6 text-left transition-all hover:border-medics-secondary hover:shadow-xl hover:-translate-y-0.5 transform continuous"
                      >
                        <div>
                          {/* Increased Font Size on Title and Badge */}
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <h3 className="text-lg font-black text-medics-dark line-clamp-2 flex-1 leading-snug">
                              {appointmentAttributes.reason || `Appointment #${appointment.id}`}
                            </h3>
                            <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] text-emerald-100">
                              completed
                            </span>
                          </div>
                          
                          {/* Increased Font Size on Subtext Dates */}
                          <p className="text-sm text-medics-accent font-medium mb-5 leading-relaxed">
                            {appointmentAttributes.appointment_date} <br />
                            <span className="opacity-80 font-normal">{appointmentAttributes.start_time} - {appointmentAttributes.end_time}</span>
                          </p>
                        </div>

                        {/* Info Blocks container */}
                        <div className="space-y-3 mt-auto pt-4 border-t border-medics-light/20">
                          <SmallInfo label="Diagnosis" value={consultationAttributes.diagnosis} />
                          <div className="grid grid-cols-2 gap-3">
                            <SmallInfo label="Next visit" value={consultationAttributes.next_visit_date} />
                            <SmallInfo label="Appointment Creation date" value={consultationAttributes.created_at} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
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

// Updated inner card info font sizes to scale nicely with the larger parent styles
function SmallInfo({ label, value }) {
  return (
    <div className="rounded-xl border border-medics-light/40 bg-medics-bg/30 px-3.5 py-2">
      <p className="text-xs font-bold uppercase tracking-wider text-medics-secondary opacity-90">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark truncate">{value || "Not specified"}</p>
    </div>
  );
}