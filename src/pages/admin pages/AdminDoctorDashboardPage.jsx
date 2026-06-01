import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { Activity, CalendarDays, Stethoscope } from "lucide-react";
import DoctorAgendaPanel from "../../components/DoctorAgendaPanel";
import { useAdminDoctorAgenda, useDoctorsQuery } from "../../repos/adminRepo";

export default function AdminDoctorDashboardPage() {
  const { doctorId } = useParams();
  const numericDoctorId = Number(doctorId);

  const { data: doctorsData, isLoading: doctorsLoading } = useDoctorsQuery({ page: 1, search: "" });
  const doctors = doctorsData?.data ?? [];
  const doctor = useMemo(() => doctors.find((entry) => entry.id === numericDoctorId) ?? null, [doctors, numericDoctorId]);
  const { data: agendaData, isLoading } = useAdminDoctorAgenda(numericDoctorId);

  const doctorUser = doctor?.relationships?.user ?? null;
  const doctorAttributes = doctor?.attributes ?? doctor;
  const agenda = agendaData?.data?.attributes?.agenda ?? [];

  if (doctorsLoading) {
    return (
      <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-sm font-semibold text-medics-accent">
        Loading doctor preview...
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="rounded-[1.75rem] border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-sm font-semibold text-medics-accent">
        {doctorId ? "Doctor not found." : "Missing doctor id."}
      </div>
    );
  }

  const totalAppointments = agenda.reduce((sum, day) => sum + (day.booked_appointments?.length ?? 0), 0);

  return (
    <section className="space-y-4">
      <article className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Doctor preview</p>
            <h2 className="mt-1 text-2xl font-black text-medics-dark">
              {doctorUser?.first_name} {doctorUser?.last_name}
            </h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">{doctorAttributes.specialization}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric icon={Stethoscope} label="Experience" value={`${doctorAttributes.years_of_experience ?? 0} years`} />
            <Metric icon={Activity} label="Rating" value={Number(doctorAttributes.rating_average ?? 0).toFixed(1)} />
            <Metric icon={CalendarDays} label="Agenda appointments" value={totalAppointments} />
          </div>
        </div>
      </article>

      <DoctorAgendaPanel
        title="Doctor agenda"
        subtitle={isLoading ? "Loading agenda..." : "7-day appointment preview"}
        agenda={agenda}
        emptyMessage={isLoading ? "Loading agenda..." : "No agenda found for this doctor."}
      />
    </section>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="min-w-44 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3">
      <div className="inline-flex rounded-xl bg-medics-primary/12 p-2 text-medics-accent">
        <Icon size={16} />
      </div>
      <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">{label}</p>
      <p className="mt-1 text-lg font-black text-medics-dark">{value}</p>
    </div>
  );
}
