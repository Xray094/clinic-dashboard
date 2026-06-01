import { useMemo, useState } from "react";
import { CalendarPlus2, LoaderCircle } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useVacationConstraints } from "../hooks/useVacationConstraints";
import { useDoctorVacationsQuery, useStoreDoctorVacationMutation } from "../repos/doctorRepo";
import VacationFormModal from "./VacationFormModal";

const statusStyles = {
  pending: "border-amber-400/30 bg-amber-500/10 text-amber-100",
  approved: "border-emerald-400/30 bg-emerald-500/10 text-emerald-100",
  declined: "border-red-400/30 bg-red-500/10 text-red-100",
  completed: "border-sky-400/30 bg-sky-500/10 text-sky-100",
  dropped: "border-slate-400/30 bg-slate-500/10 text-slate-100",
};

export default function DoctorVacationsPanel() {
  const { user } = useAuthStore();
  const doctorId = user?.relationships?.doctor?.id ?? user?.relationships?.doctor?.attributes?.id ?? user?.doctor_id ?? null;
  const [page, setPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: vacationsData, isLoading } = useDoctorVacationsQuery({ page });
  const { data: constraints } = useVacationConstraints(doctorId);
  const saveVacationMutation = useStoreDoctorVacationMutation();

  const vacations = vacationsData?.data ?? [];
  const meta = vacationsData?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const minDateHint = useMemo(() => constraints?.earliest_start_date ?? "", [constraints]);

  const handleSubmit = (payload) => {
    saveVacationMutation.mutate(
      {
        start_date: payload.start_date,
        end_date: payload.end_date,
      },
      {
        onSuccess: () => setIsFormOpen(false),
      },
    );
  };

  return (
    <section className="space-y-4">
      <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Doctor vacations</p>
            <h2 className="mt-1 text-xl font-black text-medics-dark">Your vacation requests</h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">Requests you submit will stay pending until an admin approves or declines them.</p>
          </div>
          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl border border-medics-primary/40 bg-medics-primary/15 px-4 py-3 text-sm font-bold text-medics-dark"
          >
            <CalendarPlus2 size={16} />
            Add request
          </button>
        </div>

        {minDateHint ? (
          <p className="mt-3 text-xs font-semibold text-medics-accent">Earliest allowed start date: {minDateHint}</p>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-medics-light/50">
            <thead className="bg-medics-bg/55">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                <th className="px-4 py-3">Start date</th>
                <th className="px-4 py-3">End date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
              {isLoading ? (
                <tr>
                  <td colSpan="3" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle size={16} className="animate-spin" />
                      Loading vacations...
                    </span>
                  </td>
                </tr>
              ) : vacations.length ? (
                vacations.map((vacation) => (
                  <tr key={vacation.id} className="text-sm text-medics-dark">
                    <td className="px-4 py-4 font-semibold">{vacation.attributes?.start_date ?? vacation.start_date}</td>
                    <td className="px-4 py-4 font-semibold">{vacation.attributes?.end_date ?? vacation.end_date}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${statusStyles[vacation.attributes?.status ?? vacation.status] ?? "border-medics-light/60 bg-medics-bg/40 text-medics-dark"}`}>
                        {vacation.attributes?.status ?? vacation.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                    No vacation requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            disabled={meta.page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
          >
            Previous
          </button>
          <div className="text-sm font-semibold text-medics-accent">
            Page {meta.page} / {meta.totalPages}
          </div>
          <button
            disabled={meta.page >= meta.totalPages}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <VacationFormModal
        open={isFormOpen}
        mode="doctor"
        constraints={constraints}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSubmit}
        isSubmitting={saveVacationMutation.isPending}
      />
    </section>
  );
}