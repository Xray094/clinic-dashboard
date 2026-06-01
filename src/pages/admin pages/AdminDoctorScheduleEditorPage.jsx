import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import DoctorScheduleEditor from "../../components/DoctorScheduleEditor";

export default function AdminDoctorScheduleEditorPage() {
  const navigate = useNavigate();
  const { doctorId } = useParams();

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <button
          type="button"
          onClick={() => navigate(`/admin/schedules/${doctorId}`)}
          className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
        >
          <ArrowLeft size={16} />
          Back to agenda
        </button>
      </div>

      <DoctorScheduleEditor doctorId={doctorId} />
    </section>
  );
}