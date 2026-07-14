import { useMemo } from "react";
import { ArrowLeft, CalendarDays, ClipboardList, LoaderCircle } from "lucide-react";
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

  const noShowMutation = useMarkAppointmentNoShowMutation();
  const cancelMutation = useCancelAppointmentMutation();

  const patientUser = appointment?.relationships?.patient?.relationships?.user;
  const patientName = patientUser?.first_name || patientUser?.last_name ? `${patientUser?.first_name ?? ""} ${patientUser?.last_name ?? ""}`.trim() : null;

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
  const medicines = appointment.relationships?.consultation?.relationships?.medicines ?? [];

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg via-[#122425] to-[#183638] p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        {/* Header section */}
        <header className="flex flex-wrap items-center gap-3 rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-4 shadow-xl backdrop-blur-sm">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="flex-1 min-w-[220px]">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Patient</p>
            <h1 className="mt-1 text-xl font-black text-medics-dark">{patientName || "Patient"}</h1>
          </div>

          <div className="flex items-center justify-end">
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${attributes.status === "pending"
                ? "border-amber-400/30 bg-amber-500/10 text-amber-100"
                : attributes.status === "completed"
                  ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
                  : "border-red-400/30 bg-red-500/10 text-red-100"}`}
            >
              {attributes.status}
            </span>
          </div>
        </header>

        {/* Main Content */}
        <section className="w-full">
          <article className="rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-medics-light/20 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Appointment details</p>
                <h2 className="mt-1 text-2xl font-black text-medics-dark">#{appointment.id}</h2>
              </div>
            </div>

            {/* Ordered: Date, Time, Created at (Reason takes the rest) */}
            <div className="mt-5 grid gap-4 grid-cols-1 lg:grid-cols-[240px_1fr] lg:items-stretch">
              <div className="space-y-2 lg:space-y-1">
                <div className="grid gap-2 sm:grid-cols-1">
                  <InfoRow icon={CalendarDays} label="Date" value={formatDateOnly(attributes.appointment_date)} compact />
                  <InfoRow
                    icon={ClipboardList}
                    label="Time"
                    value={`${attributes.start_time || "Not Specified"} - ${attributes.end_time || "Not Specified"}`}
                    compact
                  />
                </div>

                <InfoRow icon={ClipboardList} label="Created at" value={attributes.created_at} compact />
              </div>

              {/* Big square/box Reason (fills remaining space) */}
              <div className="rounded-3xl border border-medics-light/60 bg-medics-bg/35 p-5 flex flex-col min-h-[220px]">
                <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">Reason</p>
                <div className="mt-3 text-sm font-semibold text-medics-dark whitespace-pre-wrap break-words overflow-auto">
                  {attributes.reason || "Not Specified"}
                </div>
              </div>
            </div>

            {isPending ? (
              <div className="mt-6 flex flex-wrap gap-3 border-t border-medics-light/20 pt-5">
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
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-100 transition-colors hover:border-emerald-300 ml-auto"
                >
                  Completed
                </button>
              </div>
            ) : null}

            {/* Consultation Summary + Prescribed Medicines */}
            {appointment.relationships?.consultation ? (
              <div className="mt-6 rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-5 space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Consultation Summary</p>
                  <div className="mt-3 grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
                    <ReadOnlyField label="Anamnesis" value={appointment.relationships.consultation.attributes?.anamnesis} />
                    <ReadOnlyField
                      label="Symptoms"
                      value={
                        Array.isArray(appointment.relationships.consultation.attributes?.symptoms)
                          ? appointment.relationships.consultation.attributes.symptoms.join(", ")
                          : appointment.relationships.consultation.attributes?.symptoms
                      }
                    />
                    <ReadOnlyField label="Diagnosis" value={appointment.relationships.consultation.attributes?.diagnosis} />
                    <ReadOnlyField label="Next visit" value={appointment.relationships.consultation.attributes?.next_visit_date} />
                  </div>
                </div>

                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Prescribed Medicines</p>
                  <div className="mt-3 grid gap-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {medicines.length ? (
                      medicines.map((medicine, index) => (
                        <div key={`${appointment.id}-medicine-${index}`} className="rounded-xl border border-medics-light/60 bg-medics-bg/30 p-4 text-sm">
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold text-medics-dark text-base">{medicine.name}</p>
                          </div>

                          <div className="mt-3 space-y-2">
                            {/* First five (always render) */}
                            <MedicineAttrRow label="Category" value={medicine.category} />
                            <MedicineAttrRow label="Dosage" value={medicine.dosage} />
                            <MedicineAttrRow label="Form & Quantity" value={medicine.form_and_quantity} />
                            <MedicineAttrRow label="Frequency" value={medicine.frequency} />

                            {/* Rest (null-aware: no placeholder) */}
                            <MedicineAttrRow label="Duration" value={medicine.duration} nullable />
                            <MedicineAttrRow label="Special instructions" value={medicine.details?.special_instructions} nullable />
                            <MedicineAttrRow label="Storage" value={medicine.details?.storage_instructions} nullable />
                            <MedicineAttrRow label="Side effects" value={medicine.details?.side_effects} nullable />
                            <MedicineAttrRow label="Allergy warnings" value={medicine.details?.allergy_warning ?? medicine.details?.allergy_warnings} nullable />
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm font-semibold text-medics-accent col-span-full">No medicines recorded.</p>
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

function InfoRow({ icon: Icon, label, value, compact = false }) {
  return (
    <div className={`rounded-2xl border border-medics-light/60 bg-medics-bg/35 ${compact ? "p-3" : "p-4"} flex items-center justify-between gap-3`}>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
        <p className={`mt-1 font-semibold text-medics-dark break-words ${compact ? "text-sm" : "text-sm"}`}>{value || "Not Specified"}</p>
      </div>
      <div className="rounded-lg bg-medics-primary/12 p-1.5 text-medics-accent shrink-0">
        <Icon size={14} />
      </div>
    </div>
  );
}

function MedicineAttrRow({ label, value, nullable = false }) {
  const normalized = typeof value === "string" ? value.trim() : value;
  const isMissing = normalized === null || normalized === undefined || normalized === "";
  if (nullable && isMissing) return null;

  return (
    <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
      <span className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}:</span>
      <span className="text-sm font-semibold text-medics-dark">{nullable && isMissing ? "" : normalized || "Not Specified"}</span>
    </div>
  );
}

function ReadOnlyField({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark line-clamp-4">{value || "Not Specified"}</p>
    </div>
  );
}

