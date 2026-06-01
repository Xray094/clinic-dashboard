import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, PencilLine } from "lucide-react";
import DoctorAgendaPanel from "../../components/DoctorAgendaPanel";
import { useAdminDoctorAgenda, useDoctorsQuery } from "../../repos/adminRepo";

export default function AdminDoctorSchedulePage() {
  const navigate = useNavigate();
  const { doctorId } = useParams();
  const numericDoctorId = Number(doctorId);

  const { data: agendaData, isLoading } = useAdminDoctorAgenda(numericDoctorId);
  const agenda = agendaData?.data?.attributes?.agenda ?? [];


  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <button
          onClick={() => navigate("/admin/doctors")}
          className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
        >
          <ArrowLeft size={16} />
          Back to doctors
        </button>

        <button
          onClick={() => navigate(`/admin/doctors/${doctorId}/schedule`)}
          className="ml-auto inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
        >
          <PencilLine size={16} />
          Edit scheduale
        </button>
      </div>

      <DoctorAgendaPanel
        title="Working agenda"
        subtitle="7-day schedule view"
        agenda={agenda}
        emptyMessage={isLoading ? "Loading agenda..." : "No working days or appointments found for this doctor."}
      />
    </section>
  );
}