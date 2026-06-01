import { useMemo } from "react";
import { ArrowLeft, CalendarDays, ClipboardList, LoaderCircle, Stethoscope, UserRound } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAppointmentByIdQuery, useCancelAppointmentMutation, useMarkAppointmentNoShowMutation } from "../repos/doctorRepo";
import { formatDateOnly } from "../utils/patientUtils";

export default function DoctorAppointmentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { appointmentId } = useParams();

  const { data: appointmentData, isLoading, isError, error } = useAppointmentByIdQuery(appointmentId);
  const appointment = appointmentData?.data ?? null;
  const attributes = appointment?.attributes ?? {};
  const relationships = appointment?.relationships ?? {};
  const noShowMutation = useMarkAppointmentNoShowMutation();
  const cancelMutation = useCancelAppointmentMutation();

  const canCancel = useMemo(() => {
    if (String(attributes.status) !== "pending") {
      return false;
    }

    if (!attributes.appointment_date || !attributes.start_time) {
      return false;
    }

    const appointmentDateTime = new Date(`${attributes.appointment_date}T${attributes.start_time}`);

    if (Number.isNaN(appointmentDateTime.getTime())) {
      return false;
    }

    return appointmentDateTime.getTime() - Date.now() >= 2 * 60 * 60 * 1000;
  }, [attributes.appointment_date, attributes.start_time, attributes.status]);

  const goBack = () => {
    if (location.state?.backTo) {
      navigate(location.state.backTo, { replace: true });
      return;
    }

    navigate("/doctors/dashboard", { replace: true, state: { openSchedule: true } });
  };

  const handleNoShow = () => {
    noShowMutation.mutate(appointmentId);
  };

  const handleCancel = () => {
    cancelMutation.mutate(appointmentId);
  };

  const handleComplete = () => {
    navigate(`/doctors/appointments/${appointmentId}/consultation`);
  };

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-linear-to-br from-medics-bg via-[#122425] to-[#183638] p-6">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/70 px-4 py-3 text-sm font-semibold text-medics-accent backdrop-blur-sm">
          <LoaderCircle size={18} className="animate-spin" />
          Loading appointment details...
        </div>
      </main>
    );
  }

  if (isError || !appointment) {
    return (
      <main className="grid min-h-screen place-items-center bg-linear-to-br from-medics-bg via-[#122425] to-[#183638] p-6">
        <div className="max-w-xl rounded-2xl border border-red-400/30 bg-red-500/10 p-5 text-sm font-semibold text-red-100">
          {error?.response?.data?.message || "Could not load the appointment."}
        </div>
      </main>
    );
  }

  const isPending = String(attributes.status) === "pending";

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
            Back to schedule
          </button>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Appointment</p>
            <h1 className="mt-1 text-xl font-black text-medics-dark">{attributes.reason || `Appointment #${appointment.id}`}</h1>
          </div>
        </header>

        <section className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
          <article className="rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Appointment details</p>
                <h2 className="mt-1 text-2xl font-black text-medics-dark">#{appointment.id}</h2>
              </div>

              <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${attributes.status === "pending" ? "border-amber-400/30 bg-amber-500/10 text-amber-100" : attributes.status === "completed" ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100" : "border-red-400/30 bg-red-500/10 text-red-100"}`}>
                {attributes.status}
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <InfoCard icon={CalendarDays} label="Date" value={formatDateOnly(attributes.appointment_date)} />
              <InfoCard icon={ClipboardList} label="Time" value={`${attributes.start_time || "N/A"} - ${attributes.end_time || "N/A"}`} />
              <InfoCard icon={Stethoscope} label="Doctor ID" value={attributes.doctor_id} />
              <InfoCard icon={UserRound} label="Patient ID" value={attributes.patient_id} />
              <InfoCard icon={ClipboardList} label="Reason" value={attributes.reason} />
              <InfoCard icon={ClipboardList} label="Notes" value={attributes.notes} />
              <InfoCard icon={ClipboardList} label="Reminder sent" value={attributes.reminder_sent ? "Yes" : "No"} />
              <InfoCard icon={ClipboardList} label="Created at" value={attributes.created_at} />
            </div>

            {isPending ? (
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleNoShow}
                  disabled={noShowMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-100 transition-colors hover:border-rose-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Mark no show
                </button>

                {canCancel ? (
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={cancelMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-100 transition-colors hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Cancel appointment
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleComplete}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-100 transition-colors hover:border-emerald-300"
                >
                  Completed
                </button>
              </div>
            ) : null}

            {appointment.relationships?.consultation ? (
              <div className="mt-5 rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Consultation</p>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <ReadOnlyField label="Anamnesis" value={appointment.relationships.consultation.attributes?.anamnesis} />
                  <ReadOnlyField label="Symptoms" value={Array.isArray(appointment.relationships.consultation.attributes?.symptoms) ? appointment.relationships.consultation.attributes.symptoms.join(", ") : appointment.relationships.consultation.attributes?.symptoms} />
                  <ReadOnlyField label="Diagnosis" value={appointment.relationships.consultation.attributes?.diagnosis} />
                  <ReadOnlyField label="Next visit" value={appointment.relationships.consultation.attributes?.next_visit_date} />
                </div>

                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Medicines</p>
                  <div className="mt-3 space-y-2">
                    {(appointment.relationships.consultation.relationships?.medicines ?? []).length ? (
                      appointment.relationships.consultation.relationships.medicines.map((medicine, index) => (
                        <div key={`${appointment.id}-medicine-${index}`} className="rounded-xl border border-medics-light/60 bg-medics-bg/30 px-3 py-2 text-sm">
                          <p className="font-semibold text-medics-dark">{medicine.name}</p>
                          <p className="text-xs text-medics-accent">{medicine.dosage} | {medicine.frequency} | {medicine.duration}</p>
                          <p className="mt-1 text-xs text-medics-accent">{medicine.details?.special_instructions || ""}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm font-semibold text-medics-accent">No medicines recorded.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </article>

        </section>
      </div>
    </main>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-4">
      <div className="inline-flex rounded-xl bg-medics-primary/12 p-2 text-medics-accent">
        <Icon size={16} />
      </div>
      <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}

function ReadOnlyField({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}