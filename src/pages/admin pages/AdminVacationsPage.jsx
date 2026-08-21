import { useState } from "react";
import { CalendarPlus2, Search } from "lucide-react";
import {
  useDoctorsQuery,
  useVacationsQuery,
  useCreateVacationMutation,
  useApproveVacationMutation,
  useDeclineVacationMutation,
  useDropVacationMutation,
} from "../../repos/adminRepo";
import { useVacationConstraints } from "../../hooks/useVacationConstraints";
import VacationFormModal from "../../components/VacationFormModal";

const vacationStatuses = ["pending", "approved", "declined", "completed", "dropped"];

const statusStyles = {
  pending: "medics-status-pending",
  approved: "medics-status-approved",
  declined: "medics-status-declined",
  completed: "medics-status-completed",
  dropped: "medics-status-dropped",
};

const getDoctorName = (vacation) => {
  const doctor = vacation.relationships?.doctor ?? vacation.doctor ?? null;
  const user = doctor?.relationships?.user ?? doctor?.user ?? null;

  return `${user?.first_name ?? "Unknown"} ${user?.last_name ?? "Doctor"}`.trim();
};

export default function AdminVacationsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formDoctorId, setFormDoctorId] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");

  const { data } = useVacationsQuery({ page, search, status });
  const { data: doctorsData } = useDoctorsQuery({ page: 1, search: doctorSearch });
  const createVacationMutation = useCreateVacationMutation();
  const approveVacationMutation = useApproveVacationMutation();
  const declineVacationMutation = useDeclineVacationMutation();
  const dropVacationMutation = useDropVacationMutation();

  const vacations = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };
  const rawDoctors = doctorsData?.data ?? [];

  const doctors = rawDoctors.filter((doc) => {
    const spec = doc.attributes?.specialization?.toLowerCase() ?? "";
    return spec !== "pathologist" && spec !== "radiologist";
  });

  const selectedDoctorId = formDoctorId;
  const { data: constraints } = useVacationConstraints(selectedDoctorId);

  const handleSubmit = (payload) => {
    createVacationMutation.mutate(
      {
        doctor_id: payload.doctor_id,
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
            <h2 className="mt-1 text-xl font-black text-medics-dark">Vacation management</h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">Search by doctor name, create approved vacations directly, or moderate pending requests.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
          >
            <CalendarPlus2 size={16}/>
            Create vacation
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
            <Search size={16} className="ml-4 text-medics-accent" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search doctor name..."
              className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark"
            />
          </div>
          <label className="flex min-w-56 items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-3">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">Status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="input border-0 bg-transparent px-2 py-3 text-sm shadow-none"
            >
              <option value="">All statuses</option>
              {vacationStatuses.map((vacationStatus) => (
                <option key={vacationStatus} value={vacationStatus}>
                  {vacationStatus}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-medics-light/50">
            <thead className="bg-medics-bg/55">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Start date</th>
                <th className="px-4 py-3">End date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
              {vacations.length ? (
                vacations.map((vacation) => {
                  const status = vacation.attributes?.status ?? vacation.status;
                  const vacationId = vacation.id;

                  return (
                    <tr key={vacationId} className="text-sm text-medics-dark">
                      <td className="px-4 py-4 font-semibold">{getDoctorName(vacation)}</td>
                      <td className="px-4 py-4">{vacation.attributes?.start_date ?? vacation.start_date}</td>
                      <td className="px-4 py-4">{vacation.attributes?.end_date ?? vacation.end_date}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${statusStyles[status] ?? "border-medics-light/60 bg-medics-bg/40 text-medics-dark"}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          {status === "pending" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => approveVacationMutation.mutate(vacationId)}
                                className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-100"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => declineVacationMutation.mutate(vacationId)}
                                className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-100"
                              >
                                Decline
                              </button>
                            </>
                          ) : status === "approved" ? (
                            <button
                              type="button"
                              onClick={() => dropVacationMutation.mutate(vacationId)}
                              className="rounded-xl border border-slate-400/30 bg-slate-500/10 px-3 py-2 text-xs font-bold text-medics-dark"
                            >
                              Drop / Cancel
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-medics-accent">No actions</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                    No vacations found.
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
        mode="admin"
        doctors={doctors}
        doctorId={selectedDoctorId}
        onDoctorChange={setFormDoctorId}
        doctorSearch={doctorSearch}
        onDoctorSearchChange={setDoctorSearch}
        constraints={constraints}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSubmit}
        isSubmitting={createVacationMutation.isPending}
      />
    </section>
  );
}