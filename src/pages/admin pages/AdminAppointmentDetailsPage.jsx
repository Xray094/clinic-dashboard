import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useAdminAppointmentByIdQuery } from "../../repos/adminRepo";

export default function AdminAppointmentDetailsPage() {
  const navigate = useNavigate();
  const { appointmentId } = useParams();
  const { data: appointment, isLoading, isError, error } = useAdminAppointmentByIdQuery(appointmentId);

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

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg to-[#13292b] p-4 sm:p-6">
      <div className="space-y-4">
        <header className="flex items-center justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={() => navigate("/admin/appointments")}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back to appointments
          </button>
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
                  { label: "Date", value: attributes?.appointment_date || "N/A" },
                  { label: "Start time", value: attributes?.start_time || "N/A" },
                  { label: "End time", value: attributes?.end_time || "N/A" },
                  { label: "Status", value: attributes?.status || "N/A" },
                ]}
              />

              <InfoCard
                title="Notes"
                items={[
                  { label: "Reason", value: attributes?.reason || "N/A" },
                  { label: "Notes", value: attributes?.notes || "N/A" },
                  { label: "Reminder sent", value: String(attributes?.reminder_sent ?? false) },
                  { label: "Created at", value: attributes?.created_at || "N/A" },
                ]}
              />
            </div>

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
