import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppointmentsQuery, useDeleteAppointmentMutation, useDoctorsQuery, usePatientsQuery } from "../../repos/adminRepo";

export default function AdminAppointmentsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [partyType, setPartyType] = useState("patient");
  const [partySearch, setPartySearch] = useState("");
  const [selectedPartyId, setSelectedPartyId] = useState("");
  const [isPartyMenuOpen, setIsPartyMenuOpen] = useState(false);
  const [filters, setFilters] = useState({ status: "", date: "" });
  const { data, isLoading } = useAppointmentsQuery({
    page,
    perPage: 10,
    status: filters.status,
    date: filters.date,
    party_type: partyType,
    party_id: selectedPartyId || undefined,
  });
  const doctorsQuery = useDoctorsQuery({ page: 1, search: partySearch, status: undefined });
  const patientsQuery = usePatientsQuery({ page: 1, search: partySearch, status: undefined });
  const deleteAppointmentMutation = useDeleteAppointmentMutation();
  const appointments = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };
  const rawDoctors = doctorsQuery?.data?.data ?? [];
  const patients = patientsQuery?.data?.data ?? [];

  // Exclude Pathologist and Radiologist from doctor search dropdown
  const doctors = rawDoctors.filter((doc) => {
    const spec = doc.attributes?.specialization?.toLowerCase() ?? "";
    return spec !== "pathologist" && spec !== "radiologist";
  });

  const getAppointmentAttributes = (appointment) => appointment.attributes ?? appointment;
  const getNestedUser = (entity) => {
    const relationUser = entity?.relationships?.user ?? entity?.user ?? entity?.attributes?.user ?? null;

    if (Array.isArray(relationUser)) {
      return relationUser[0] ?? null;
    }

    return relationUser;
  };
  const getAppointmentPatientUser = (appointment) => getNestedUser(appointment.relationships?.patient);
  const getAppointmentDoctorUser = (appointment) => getNestedUser(appointment.relationships?.doctor);
  const getAppointmentPatient = (appointment) => appointment.relationships?.patient ?? null;
  const getAppointmentDoctor = (appointment) => appointment.relationships?.doctor ?? null;

  const getDoctorUser = (doctor) => getNestedUser(doctor);
  const getPatientUser = (patient) => getNestedUser(patient);
  const getDoctorLabel = (doctor) => {
    const user = getDoctorUser(doctor);
    return `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();
  };
  const getPatientLabel = (patient) => {
    const user = getPatientUser(patient);
    return `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();
  };

  const clearAppointmentFilters = () => {
    setFilters({ status: "", date: "" });
    setPartyType("patient");
    setPartySearch("");
    setSelectedPartyId("");
    setPage(1);
  };

  return (
    <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Appointments</p>
          <h2 className="mt-1 text-xl font-black text-medics-dark">Review and delete appointments</h2>
        </div>
        <div className="w-full rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-3">
          <div className="grid gap-3 md:grid-cols-[220px_1fr]">
            <label className="block space-y-1.5">
              <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Type</span>
              <select
                value={partyType}
                onChange={(event) => {
                  setPartyType(event.target.value);
                  setPartySearch("");
                  setSelectedPartyId("");
                  setIsPartyMenuOpen(false);
                  setPage(1);
                }}
                className="input"
              >
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
              </select>
            </label>

            <label className="relative block space-y-1.5">
              <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Name</span>
              <input
                value={partySearch}
                onChange={(event) => {
                  setPartySearch(event.target.value);
                  setSelectedPartyId("");
                  setIsPartyMenuOpen(true);
                  setPage(1);
                }}
                onFocus={() => setIsPartyMenuOpen(true)}
                onBlur={() => window.setTimeout(() => setIsPartyMenuOpen(false), 120)}
                placeholder={`Search ${partyType} by name`}
                className="input"
              />

              {isPartyMenuOpen ? (
                <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-medics-light/70 bg-medics-bg/98 shadow-2xl backdrop-blur-sm">
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setPartySearch("");
                      setSelectedPartyId("");
                      setIsPartyMenuOpen(false);
                      setPage(1);
                    }}
                    className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                  >
                    <span className="text-sm font-bold text-medics-dark">All {partyType}s</span>
                    <span className="text-xs font-semibold text-medics-accent">Show appointments for all {partyType}s</span>
                  </button>

                  {(partyType === "doctor" ? doctors : patients).length ? (
                    (partyType === "doctor" ? doctors : patients).map((item) => {
                      const label = partyType === "doctor" ? getDoctorLabel(item) : getPatientLabel(item);
                      const user = partyType === "doctor" ? getDoctorUser(item) : getPatientUser(item);

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setPartySearch(label);
                            setSelectedPartyId(String(item.id));
                            setIsPartyMenuOpen(false);
                            setPage(1);
                          }}
                          className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                        >
                          <span className="text-sm font-bold text-medics-dark">{label || "Unnamed"}</span>
                          <span className="text-xs font-semibold text-medics-accent">{user?.email || "Email not available"}</span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-4 py-4 text-sm font-semibold text-medics-accent">No matching {partyType}s found.</div>
                  )}
                </div>
              ) : null}
            </label>
          </div>
        </div>

        <div className="flex w-full items-center gap-2">
          <select
            value={filters.status}
            onChange={(e) => {
              setFilters((c) => ({ ...c, status: e.target.value }));
              setPage(1);
            }}
            className="input w-40"
          >
            <option value="">Any status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No show</option>
          </select>
          <input
            type="date"
            value={filters.date}
            onChange={(e) => {
              setFilters((c) => ({ ...c, date: e.target.value }));
              setPage(1);
            }}
            className="input w-44"
          />
          <button onClick={clearAppointmentFilters} className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold">Clear</button>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-[1.75rem] border border-medics-light/60">
        <table className="min-w-full divide-y divide-medics-light/50">
          <thead className="bg-medics-bg/55">
            <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
            {isLoading ? (
              <tr>
                <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">Loading appointments...</td>
              </tr>
            ) : appointments.length ? (
              appointments.map((appointment) => {
                const appointmentAttributes = getAppointmentAttributes(appointment);
                const patientUser = getAppointmentPatientUser(appointment);
                const doctorUser = getAppointmentDoctorUser(appointment);
                const patient = getAppointmentPatient(appointment);
                const doctor = getAppointmentDoctor(appointment);
                return (
                  <tr
                    key={appointment.id}
                    onClick={() => navigate(`/admin/appointments/${appointment.id}`)}
                    className="cursor-pointer text-sm text-medics-dark transition-colors hover:bg-medics-primary/8"
                  >
                    <td className="px-4 py-4">
                      <p className="font-bold">{patientUser?.first_name} {patientUser?.last_name}</p>
                      <p className="text-xs text-medics-accent">{appointmentAttributes.reason}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-bold">{doctorUser?.first_name} {doctorUser?.last_name}</p>
                      <p className="text-xs text-medics-accent">{doctor?.attributes?.specialization}</p>
                    </td>
                    <td className="px-4 py-4">{appointmentAttributes.status}</td>
                    <td className="px-4 py-4">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteAppointmentMutation.mutate(appointment.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-medics-delete"
                      >
                        <Trash2 size={14} />Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">No appointments found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button disabled={meta.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40">Previous</button>
        <div className="text-sm font-semibold text-medics-accent">Page {meta.page} / {meta.totalPages}</div>
        <button disabled={meta.page >= meta.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40">Next</button>
      </div>
    </section>
  );
}