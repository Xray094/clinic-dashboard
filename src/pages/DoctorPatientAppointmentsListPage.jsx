import { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, LoaderCircle } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDoctorPatientAppointmentsQuery } from "../repos/doctorRepo";

  const getStatusClasses = (status) => {
  const statusMap = {
    pending: "medics-status-pending",
    completed: "medics-status-completed",
    cancelled: "medics-status-canceled",
    no_show: "medics-status-noshow",
  };
}
export default function DoctorPatientAppointmentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { patientId } = useParams();

  const [filters, setFilters] = useState({
    date: "",
    search: "",
    specialization: "", 
  });

  const specializationOptions = useMemo(
    () => [
      "General Practitioner",
      "Pulmonologist",
      "Gastroenterologist",
      "Otolaryngologist",
      "Dentist",
      "Cardiologist",
      "Ophthalmologist",
      "Urologist",
      "Hepatologist",
      "Traumatologist",
      "Gynecologist",
      "Neurologist",
      "Geneticist",
    ],
    []
  );

  const selectedSpecializations = useMemo(() => {
    return String(filters.specialization)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [filters.specialization]);

  const toggleSpecialization = (spec) => {
    setFilters((prev) => {
      const current = String(prev.specialization)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const exists = current.includes(spec);
      const next = exists ? current.filter((x) => x !== spec) : [...current, spec];

      return {
        ...prev,
        specialization: next.join(","),
      };
    });
  };


  const { data: summaryData, isLoading, isError, error } = useDoctorPatientAppointmentsQuery(patientId, filters);

  const appointments = summaryData?.data?.data?.appointments || [];
  const patient = summaryData?.data?.data?.patient ?? null;

  const patientUser = patient?.relationships?.user?.[0] ?? patient?.relationships?.user ?? null;
  const patientName = useMemo(() => {
    const first = patientUser?.first_name || "Patient";
    const last = patientUser?.last_name || "";
    return `${first} ${last}`.trim();
  }, [patientUser]);

  const goBack = () => {
    if (location.state?.backTo) {
      navigate(location.state.backTo, {
        replace: true,
        state: { openSummary: true },
      });
      return;
    }

    if (location.state?.fromMahbri || location.state?.openSummary) {
      navigate(-1, { replace: true, state: { openSummary: true } });
      return;
    }

    navigate("/doctors/dashboard", { replace: true, state: { openSummary: true } });
  };

  const openAppointment = (appointmentId) => {
    navigate(`/doctors/appointments/${appointmentId}`, {
      state: { backTo: location.state?.backTo ?? location.pathname },
    });
  };

  const hasActiveFilters = Boolean(filters.date || filters.search || filters.specialization);

  return (
    <main className="min-h-screen w-full  bg-medics-bg p-4 sm:p-6">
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

        <section className="w-full">
          <article className="rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
            <div className="flex flex-col gap-4 border-b border-medics-light/30 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Completed appointments</p>
                <h2 className="mt-1 text-2xl font-black text-medics-dark">Appointments with consultations</h2>
                <p className="mt-1 text-sm font-medium text-medics-accent">{patientName}</p>
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* Doctor name filter */}
                  <div className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5">
                    <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-medics-secondary">Doctor name</label>
                    <input
                      value={filters.search}
                      onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                      type="text"
                      placeholder="Doctor Name"
                      className="mt-2 w-full bg-transparent text-base font-semibold text-medics-dark outline-none"
                    />
                  </div>

                  {/* Doctor specialization filter (multi-select dropdown) */}
                  <SpecializationMultiSelect
                    selectedSpecializations={selectedSpecializations}
                    specializationOptions={specializationOptions}
                    toggleSpecialization={toggleSpecialization}
                  />




                  {/* Date filter */}
                  <div className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5">
                    <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-medics-secondary">Date</label>
                    <input
                      value={filters.date}
                      onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
                      type="date"
                      className="mt-2 w-full bg-transparent text-base font-semibold text-medics-dark outline-none preferred-scheme-dark"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={() => setFilters({ date: "", search: "", specialization: "" })}
                      className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5 text-sm font-bold text-medics-dark hover:border-medics-secondary"
                    >
                      Clear filters
                    </button>
                  ) : null}

                  <span className="inline-flex items-center gap-2 rounded-xl bg-medics-primary/15 px-4 py-2.5 text-sm font-bold text-medics-accent border border-medics-light/40">
                    <CalendarDays size={15} />
                    {appointments.length} results
                  </span>
                </div>
              </div>
            </div>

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
                    const doctor = appointment.relationships?.doctor ?? null;
                    const doctorAttributes = doctor?.attributes ?? {};

                    const consultation = appointment.relationships?.consultation ?? null;
                    const consultationAttributes = consultation?.attributes ?? {};

                    const doctorRelationships = doctor?.relationships ?? {};
                    const doctorUser = doctorRelationships.user?.[0] ?? doctorRelationships.user ?? null;
                    const doctorName = `${doctorUser?.first_name || ""} ${doctorUser?.last_name || ""}`.trim();
                    const specialization = doctorAttributes.specialization;


                    return (
                      <button
                        key={appointment.id}
                        type="button"
                        onClick={() => openAppointment(appointment.id)}
                        className="flex flex-col justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-6 text-left transition-all hover:border-medics-secondary hover:shadow-xl hover:-translate-y-0.5 transform"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex-1 leading-snug">
                            <h3 className="text-lg font-black text-medics-dark line-clamp-1">
                              {doctorName || "Not assigned"}
                            </h3>
                            <p className="text-sm text-medics-accent font-semibold truncate mt-0.5">
                              {specialization || "Not specified"}
                            </p>
                          </div>
                            <span className="shrink-0 rounded-full border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] text-medics-accent">
                              completed
                            </span>
                          </div>

                          {/* Appointment date + time (2 boxes) */}

                          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="rounded-xl border border-medics-light/40 bg-medics-bg/30 px-3 py-3">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-medics-secondary opacity-90">Date</p>
                              <p className="mt-1 text-sm font-extrabold text-medics-dark truncate">
                                {appointmentAttributes.appointment_date || "--"}
                              </p>
                            </div>

                            <div className="rounded-xl border border-medics-light/40 bg-medics-bg/30 px-3 py-3">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-medics-secondary opacity-90">Time</p>
                              <p className="mt-1 text-sm font-extrabold text-medics-dark truncate">
                                {appointmentAttributes.start_time || "--:--"} - {appointmentAttributes.end_time || "--:--"}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3 mt-auto pt-4">
                          <SmallInfo label="Diagnosis" value={consultationAttributes.diagnosis} />
                          <div className="grid grid-cols-2 gap-3">
                            <SmallInfo label="Next visit" value={consultationAttributes.next_visit_date} />
                            <SmallInfo label="Created" value={consultationAttributes.created_at} />
                          </div>

                          {/* Reason (kept last to support longer text) */}
                          <div className="rounded-xl border border-medics-light/40 bg-medics-bg/25 p-3">
                            <p className="text-xs font-bold uppercase tracking-[0.14em] text-medics-secondary">Reason</p>
                            <p className="mt-1 text-sm text-medics-accent font-semibold leading-relaxed line-clamp-4">
                              {appointmentAttributes.reason || `Appointment #${appointment.id}`}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  No completed appointments found for the selected filters.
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
    <div className="rounded-xl border border-medics-light/40 bg-medics-bg/30 px-3.5 py-2">
      <p className="text-xs font-bold uppercase tracking-wider text-medics-secondary opacity-90">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark truncate">{value || "Not specified"}</p>
    </div>
  );
}

function SpecializationMultiSelect({
  selectedSpecializations,
  specializationOptions,
  toggleSpecialization,
}) {
  const [open, setOpen] = useState(false);

  const selectedLabel = selectedSpecializations.length
    ? `${selectedSpecializations.length} selected`
    : "Select";

  return (
    <div className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5 relative">
      <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-medics-secondary">Specialization</label>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-2 w-full inline-flex items-center justify-between gap-3 bg-transparent text-base font-semibold text-medics-dark outline-none"
      >
        <span className="truncate">{selectedLabel}</span>
        <span className="text-medics-accent/90">▾</span>
      </button>

      {open ? (
        <div className="absolute z-10 left-0 right-0 mt-2 rounded-xl border border-medics-light/60 bg-medics-bg/95 shadow-xl backdrop-blur-sm p-3 max-h-[180px] overflow-auto">
          <div className="space-y-2">
            {specializationOptions.map((spec) => {
              const checked = selectedSpecializations.includes(spec);
              return (
                <label
                  key={spec}
                  className="flex items-center gap-2 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSpecialization(spec)}
                    className="w-4 h-4 rounded border-medics-light/60"
                  />
                  <span className="text-sm font-semibold text-medics-dark truncate">{spec}</span>
                </label>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold text-medics-accent/90">
              {selectedSpecializations.length ? `${selectedSpecializations.length} selected` : "None"}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-bold text-medics-dark rounded-lg border border-medics-light/60 bg-medics-bg px-3 py-1 hover:border-medics-secondary"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}


