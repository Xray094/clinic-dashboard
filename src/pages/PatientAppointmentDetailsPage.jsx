import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import { formatDateOnly } from "../utils/patientUtils";

const fetchPatientAppointmentById = async (appointmentId) => {
  const response = await api.get(`/appointments/${appointmentId}`);

  return response.data?.data ?? response.data ?? null;
};

export default function PatientAppointmentDetailsPage() {
  const navigate = useNavigate();
  const { appointmentId } = useParams();
  const { data: appointment, isLoading, isError, error } = useQuery({
    queryKey: ["patient", "appointment", appointmentId],
    queryFn: () => fetchPatientAppointmentById(appointmentId),
    enabled: Boolean(appointmentId),
  });

  const attributes = appointment?.attributes ?? {};
  const patient = appointment?.relationships?.patient ?? null;
  const doctor = appointment?.relationships?.doctor ?? null;
  const resolveUser = (entity) => {
    const relationUser = entity?.relationships?.user ?? entity?.user ?? entity?.attributes?.user ?? null;

    if (Array.isArray(relationUser)) {
      return relationUser[0] ?? null;
    }

    return relationUser;
  };
  const patientUser = resolveUser(patient);
  const doctorUser = resolveUser(doctor);
  const medicines = appointment?.relationships?.consultation?.relationships?.medicines ?? [];

  const getStatusClasses = (status) => {
    if (status === "pending" || status === "confirmed") {
      return "border-amber-400/30 bg-amber-500/10 text-amber-100";
    }

    if (status === "completed") {
      return "border-emerald-400/30 bg-emerald-500/10 text-emerald-100";
    }

    if (status === "no_show") {
      return "border-orange-400/30 bg-orange-500/10 text-orange-100";
    }

    return "border-red-400/30 bg-red-500/10 text-red-100";
  };

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg via-[#122425] to-[#183638] p-4 sm:p-6">
      <div className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={() => navigate("/patient-desk")}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back to patient desk
          </button>

          {!isLoading && !isError && appointment ? (
            <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${getStatusClasses(attributes?.status)}`}>
              {String(attributes?.status ?? "-").replaceAll("_", " ")}
            </span>
          ) : null}
        </header>

        {isLoading ? (
          <section className="grid min-h-80 place-items-center rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 text-medics-accent">
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              <LoaderCircle size={18} className="animate-spin" />
              Loading appointment details...
            </div>
          </section>
        ) : isError ? (
          <section className="rounded-2xl border border-red-400/40 bg-red-500/10 p-5 text-sm font-semibold text-red-200">
            {error?.response?.data?.message || "Could not load appointment details."}
          </section>
        ) : (
          <section className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Appointment details</p>
            <h2 className="mt-1 text-xl font-black text-medics-dark">Appointment #{appointment?.id}</h2>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <InfoCard
                title="Patient"
                items={[
                  { label: "Name", value: `${patientUser?.first_name ?? ""} ${patientUser?.last_name ?? ""}`.trim() || "N/A" },
                  { label: "Email", value: patientUser?.email || "N/A" },
                  { label: "Phone", value: patientUser?.phone || "N/A" },
                ]}
              />
              
              <InfoCard
                title="Doctor"
                items={[
                  { label: "Name", value: `${doctorUser?.first_name ?? ""} ${doctorUser?.last_name ?? ""}`.trim() || "N/A" },
                  { label: "Email", value: doctorUser?.email || "N/A" },
                  { label: "Specialization", value: doctor?.attributes?.specialization || "N/A" },
                ]}
              />

              <InfoCard
                title="Schedule"
                items={[
                  { label: "Date", value: formatDateOnly(attributes?.appointment_date) || "N/A" },
                  { label: "Start time", value: attributes?.start_time || "N/A" },
                  { label: "End time", value: attributes?.end_time || "N/A" },
                  { label: "Status", value: attributes?.status || "N/A" },
                ]}
              />

              <InfoCard
                title="Notes"
                items={[
                  { label: "Reason", value: attributes?.reason || "N/A" },
                  { label: "Created at", value: attributes?.created_at || "N/A" },
                ]}
              />
            </div>

            {appointment?.relationships?.consultation ? (
              <div className="mt-6 rounded-2xl border border-medics-light/60 bg-medics-bg/40 p-5 space-y-5">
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
                        <div key={`${appointment?.id}-medicine-${index}`} className="rounded-xl border border-medics-light/60 bg-medics-bg/30 p-4 text-sm">
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold text-medics-dark text-base">{medicine.name}</p>
                          </div>

                          <div className="mt-3 space-y-2">
                            <MedicineAttrRow label="Category" value={medicine.category} />
                            <MedicineAttrRow label="Dosage" value={medicine.dosage} />
                            <MedicineAttrRow label="Form & Quantity" value={medicine.form_and_quantity} />
                            <MedicineAttrRow label="Frequency" value={medicine.frequency} />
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

            {Array.isArray(appointment?.patient_attachments) && appointment.patient_attachments.length ? (
              <div className="mt-6 rounded-2xl border border-medics-light/60 bg-medics-bg/40 p-4">
                <p className="text-sm font-bold text-medics-dark">Patient Attachments</p>
                <ul className="mt-3 space-y-2">
                  {appointment.patient_attachments.map((file) => (
                    <li key={file.id} className="text-sm text-medics-accent">
                      <a href={file.file_url} target="_blank" rel="noreferrer" className="underline hover:text-medics-dark">
                        {file.file_name || `Attachment ${file.id}`}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        )}
      </div>
    </main>
  );
}

function InfoCard({ title, items }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/40 p-4">
      <p className="text-sm font-bold text-medics-dark">{title}</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <div key={`${title}-${item.label}`} className="flex items-start justify-between gap-3 text-sm">
            <span className="font-semibold text-medics-accent">{item.label}</span>
            <span className="text-right text-medics-dark">{item.value}</span>
          </div>
        ))}
      </div>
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
