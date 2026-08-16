import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Download, LoaderCircle, Search } from "lucide-react";
import { useSecretaryPatientAppointmentsQuery, useSecretaryPatientByIdQuery } from "../../repos/secretaryRepo";
import { downloadApiFile } from "../../services/api";
import { formatDateOnly, getPatientIdentity } from "../../utils/patientUtils";

const specializationOptions = [
  "General Practitioner",
  "Cardiologist",
  "Pulmonologist",
  "Gastroenterologist",
  "Otolaryngologist",
  "Dentist",
  "Ophthalmologist",
  "Urologist",
  "Hepatologist",
  "Traumatologist",
  "Gynecologist",
  "Neurologist",
  "Geneticist",
];

const statusOptions = ["", "pending", "completed", "cancelled", "no_show"];

const appointmentStatusStyles = {
  pending: "medics-status-pending",
  completed: "medics-status-completed",
  cancelled: "medics-status-canceled",
  canceled: "medics-status-canceled",
  no_show: "medics-status-noshow",
  approved: "medics-status-approved",
  declined: "medics-status-declined",
  dropped: "medics-status-dropped",
};

const mapStatusLabel = (status) => String(status ?? "-").replaceAll("_", " ");

const parseAppointmentDateTime = (appointmentDate, startTime) => {
  if (!appointmentDate || !startTime) {
    return null;
  }

  const dateMatch = String(appointmentDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const timeMatch = String(startTime).trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);

  if (dateMatch && timeMatch) {
    const [, year, month, day] = dateMatch;
    const [, hours, minutes, seconds = "0"] = timeMatch;
    const appointmentDateTime = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes), Number(seconds));

    return Number.isNaN(appointmentDateTime.getTime()) ? null : appointmentDateTime;
  }

  const fallbackDateTime = new Date(`${String(appointmentDate).trim()}T${String(startTime).trim()}`);

  return Number.isNaN(fallbackDateTime.getTime()) ? null : fallbackDateTime;
};

export default function SecretaryPatientAppointmentsPage() {
  const navigate = useNavigate();
  const { patientId } = useParams();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");

  const patientQuery = useSecretaryPatientByIdQuery(patientId);
  const appointmentsParams = useMemo(() => ({ page, search, specialization, status, day }), [page, search, specialization, status, day]);
  const { data, isLoading } = useSecretaryPatientAppointmentsQuery(patientId, appointmentsParams);

  const patient = patientQuery.data;
  const patientIdentity = useMemo(() => getPatientIdentity(patient), [patient]);
  const { name, user } = patientIdentity;

  const appointments = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const handleDownloadInvoice = async (invoiceId, invoiceNumber) => {
    await downloadApiFile(`/invoices/${invoiceId}/download`, `invoice_${invoiceNumber}.pdf`);
  };

  return (
    <main className="min-h-screen w-full bg-medics-bg p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={() => navigate("/secretary/patients")}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back to patients
          </button>

          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Patient appointments</p>
            <h1 className="mt-1 text-lg font-black text-medics-dark">{name}</h1>
            <p className="text-sm font-medium text-medics-accent">{user?.email}</p>
          </div>
        </header>

        <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex flex-wrap items-end gap-3">
            <FilterField label="Search doctor">
              <div className="flex items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                <Search size={16} className="ml-4 text-medics-accent" />
                <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by doctor name" className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark" />
              </div>
            </FilterField>

            <FilterField label="Specialization">
              <select value={specialization} onChange={(event) => { setSpecialization(event.target.value); setPage(1); }} className="input">
                <option value="">All specializations</option>
                {specializationOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </FilterField>

            <FilterField label="Status">
              <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="input">
                <option value="">All statuses</option>
                {statusOptions.filter(Boolean).map((option) => <option key={option} value={option}>{mapStatusLabel(option)}</option>)}
              </select>
            </FilterField>

            <FilterField label="Day">
              <div className="flex items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                <CalendarDays size={16} className="ml-4 text-medics-accent" />
                <input type="date" value={day} onChange={(event) => { setDay(event.target.value); setPage(1); }} className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark" />
              </div>
            </FilterField>

            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
              Total: {meta.total}
            </div>
          </div>
        </section>

        {patientQuery.isLoading ? (
          <section className="grid min-h-72 place-items-center rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 text-medics-accent">
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              <LoaderCircle size={18} className="animate-spin" />
              Loading patient...
            </div>
          </section>
        ) : (
          <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            {isLoading ? (
              <div className="grid min-h-80 place-items-center rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 text-sm font-semibold text-medics-accent">
                <div className="inline-flex items-center gap-2">
                  <LoaderCircle size={18} className="animate-spin" />
                  Loading appointments...
                </div>
              </div>
            ) : appointments.length ? (
              <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                {appointments.map((appointment) => {
                  const appointmentAttributes = appointment?.attributes ?? {};
                  const doctor = appointment?.relationships?.doctor ?? {};
                  const doctorUser = doctor?.relationships?.user ?? {};
                  const doctorAttributes = doctor?.attributes ?? {};
                  const invoices = appointment?.financial?.invoices ?? [];
                  const paymentInvoice = invoices.find((invoice) => invoice.entry_type === "appointment_payment") ?? null;
                  const refundInvoice = invoices.find((invoice) => invoice.entry_type === "cancellation_refund") ?? null;
                  const appointmentDateTime = parseAppointmentDateTime(appointmentAttributes.appointment_date, appointmentAttributes.start_time);
                  const canCancel =
                    String(appointmentAttributes.status ?? "").toLowerCase() === "pending" &&
                    appointmentDateTime &&
                    appointmentDateTime.getTime() - Date.now() >= 2 * 60 * 60 * 1000;

                  const statusClass = appointmentStatusStyles[appointmentAttributes.status] ?? "border border-medics-light/60 bg-medics-bg/35 text-medics-dark";

                  return (
                    <article
                      key={appointment.id}
                      onClick={() => navigate(`/secretary/patients/${patientId}/appointments/${appointment.id}`)}
                      className="cursor-pointer rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-5 shadow-lg transition-all hover:-translate-y-0.5 hover:border-medics-secondary hover:shadow-xl"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Appointment</p>
                          <h3 className="mt-1 text-lg font-black text-medics-dark">{doctorUser?.first_name} {doctorUser?.last_name}</h3>
                          <p className="mt-1 text-sm font-semibold text-medics-accent">{doctorAttributes.specialization}</p>
                        </div>
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${statusClass}`}>
                          {mapStatusLabel(appointmentAttributes.status)}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-2 text-sm font-medium text-medics-dark">
                        <InfoRow label="Date" value={formatDateOnly(appointmentAttributes.appointment_date)} />
                        <InfoRow label="Time" value={`${appointmentAttributes.start_time ?? "-"}${appointmentAttributes.end_time ? ` - ${appointmentAttributes.end_time}` : ""}`} />
                        <InfoRow label="Reason" value={appointmentAttributes.reason ?? "N/A"} />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {paymentInvoice ? (
                          <button type="button" onClick={(event) => { event.stopPropagation(); handleDownloadInvoice(paymentInvoice.id, paymentInvoice.invoice_number); }} className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-xs font-bold text-medics-dark transition-all hover:border-medics-secondary">
                            <Download size={12} />
                            Download invoice
                          </button>
                        ) : null}

                        {appointmentAttributes.status === "cancelled" && refundInvoice ? (
                          <button type="button" onClick={(event) => { event.stopPropagation(); handleDownloadInvoice(refundInvoice.id, refundInvoice.invoice_number); }} className="inline-flex items-center gap-2 rounded-full border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark transition-all hover:border-medics-secondary">
                            <Download size={12} />
                            Download refund invoice
                          </button>
                        ) : null}

                        {canCancel ? (
                          <span className="inline-flex items-center rounded-full medics-status-canceled px-3 py-2 text-xs font-bold">
                            Cancelling window still open
                          </span>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="grid min-h-72 place-items-center rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                No appointments found for this patient.
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button type="button" disabled={meta.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40">
                Previous
              </button>
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-2 text-sm font-semibold text-medics-accent">
                Page {meta.page} / {meta.totalPages}
              </div>
              <button type="button" disabled={meta.page >= meta.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40">
                Next
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function FilterField({ label, children }) {
  return (
    <label className="flex min-w-56 flex-1 flex-col gap-1.5">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</span>
      {children}
    </label>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-medics-light/50 bg-medics-bg/25 px-4 py-3">
      <span className="text-xs font-bold uppercase tracking-[0.14em] text-medics-secondary">{label}</span>
      <span className="text-sm font-semibold text-medics-dark">{value}</span>
    </div>
  );
}