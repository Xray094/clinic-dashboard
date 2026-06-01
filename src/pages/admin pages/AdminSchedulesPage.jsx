import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Search } from "lucide-react";
import { useDoctorsQuery } from "../../repos/adminRepo";

export default function AdminSchedulesPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, isLoading } = useDoctorsQuery({ page, search });
  const doctors = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  return (
    <section className="space-y-4">
      <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Doctor schedules</p>
            <h2 className="mt-1 text-xl font-black text-medics-dark">Pick a doctor to open the schedule page</h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">The list stays paginated like the Doctors tab; clicking a row opens the schedule view.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
            <CalendarDays size={16} className="text-medics-accent" />
            {meta.total} doctors
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
            <Search size={16} className="ml-4 text-medics-accent" />
            <input
              value={search}
              onChange={handleSearchChange}
              placeholder="Search doctors..."
              className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark"
            />
          </div>
          <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
            Page {meta.page} / {meta.totalPages}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <table className="min-w-full divide-y divide-medics-light/50">
          <thead className="bg-medics-bg/55">
            <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Specialization</th>
              <th className="px-4 py-3">Metrics</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
            {isLoading ? (
              <tr>
                <td colSpan="3" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  Loading doctors...
                </td>
              </tr>
            ) : doctors.length ? (
              doctors.map((doctor) => {
                const doctorUser = doctor.relationships?.user ?? null;
                const doctorAttributes = doctor.attributes ?? doctor;

                return (
                  <tr
                    key={doctor.id}
                    onClick={() => navigate(`/admin/schedules/${doctor.id}`)}
                    className="cursor-pointer text-sm text-medics-dark transition-colors hover:bg-medics-primary/8"
                  >
                    <td className="px-4 py-4">
                      <p className="font-bold">{doctorUser?.first_name} {doctorUser?.last_name}</p>
                      <p className="text-xs text-medics-accent">{doctorUser?.email}</p>
                    </td>
                    <td className="px-4 py-4">{doctorAttributes.specialization}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold">Appointments: {doctorAttributes.appointments_count ?? 0}</p>
                      <p className="text-xs text-medics-accent">Rating: {Number(doctorAttributes.rating_average ?? 0).toFixed(1)}</p>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="3" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  No doctors matched the search.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="mt-4 flex items-center justify-between">
          <button
            disabled={meta.page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={meta.page >= meta.totalPages}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
