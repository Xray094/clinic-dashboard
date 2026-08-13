import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAdminInvoicesQuery, usePatientsQuery } from "../../repos/adminRepo";
import { usePatientByIdQuery } from "../../repos/patientRepo";
import { getPatientIdentity } from "../../utils/patientUtils";
import { downloadApiFile } from "../../services/api";

export default function AdminInvoicesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialPatientId = searchParams.get("patient_id") || undefined;

  const [page, setPage] = useState(1);
  const [patientSearch, setPatientSearch] = useState("");
  const [patientId, setPatientId] = useState(initialPatientId);
  const [isPatientMenuOpen, setIsPatientMenuOpen] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data: invoicesData, isLoading } = useAdminInvoicesQuery({ page, patient_id: patientId });
  const patientsSearch = usePatientsQuery({ page: 1, search: patientSearch, status: undefined });
  const { data: selectedPatient } = usePatientByIdQuery(patientId);

  useEffect(() => {
    // when query param present, set patientId
    if (initialPatientId) setPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    if (!selectedPatient) {
      return;
    }

    const { name } = getPatientIdentity(selectedPatient);
    setPatientSearch(name);
  }, [selectedPatient]);

  const invoices = (invoicesData?.data ?? []).filter((invoice) => invoice.status !== "payout_completed");
  const meta = invoicesData?.meta ?? { page: 1, totalPages: 1 };
  const patients = patientsSearch?.data?.data ?? [];

  const onSelectPatient = (id, label = "") => {
    setPatientId(id);
    setPatientSearch(label);
    setPage(1);
    setIsPatientMenuOpen(false);
  };

  const clearFilter = () => {
    setPatientId(undefined);
    setPatientSearch("");
    setPage(1);
    navigate('/admin/invoices');
  };

  const handleDownload = async (invoice) => {
    try {
      setDownloadingId(invoice.id);
      await downloadApiFile(`/invoices/${invoice.id}/download`, `invoice_${invoice.invoice_number}.pdf`);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg to-[#13292b] ">
      <div className="space-y-4 w-full">
        <section className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 w-full">
          <div className="mb-4">
            <label className="block text-sm font-medium text-medics-dark">Filter by patient</label>
            <div className="relative mt-2">
              <input
                value={patientSearch}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  setPatientId(undefined);
                  setPatientSearch(nextQuery);
                  setIsPatientMenuOpen(true);
                  setPage(1);
                }}
                onFocus={() => setIsPatientMenuOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setIsPatientMenuOpen(false), 120);
                }}
                placeholder="Search patient by name or email"
                className="input w-full"
              />

              {isPatientMenuOpen ? (
                <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-medics-light/70 bg-medics-bg/98 shadow-2xl backdrop-blur-sm">
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onSelectPatient(undefined, "")}
                    className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                  >
                    <span className="text-sm font-bold text-medics-dark">All patients</span>
                    <span className="text-xs font-semibold text-medics-accent">Show invoices for every patient</span>
                  </button>

                  {patients.length ? (
                    patients.map((patient) => {
                      const { name, user } = getPatientIdentity(patient);
                      const email = user?.email ?? patient?.attributes?.email ?? "";

                      return (
                        <button
                          key={patient.id}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => onSelectPatient(String(patient.id), name)}
                          className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                        >
                          <span className="text-sm font-bold text-medics-dark">{name}</span>
                          <span className="text-xs font-semibold text-medics-accent">{email || "Email not available"}</span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-4 py-4 text-sm font-semibold text-medics-accent">No matching patients found.</div>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-sm font-semibold">Loading invoices...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-3 text-sm">
                <thead>
                  <tr className="text-left text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">
                    <th className="px-4 py-2">Invoice #</th>
                    <th className="px-4 py-2">Patient</th>
                    <th className="px-4 py-2">Amount</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Paid At</th>
                    <th className="px-4 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="rounded-2xl bg-medics-bg/35 shadow-[0_10px_30px_rgba(0,0,0,0.08)] ring-1 ring-medics-light/50">
                      <td className="rounded-l-2xl px-4 py-4 font-bold text-medics-dark">{inv.invoice_number}</td>
                      <td className="px-4 py-4 text-medics-dark">{inv.patient ? `${inv.patient.first_name} ${inv.patient.last_name} (${inv.patient.email})` : 'N/A'}</td>
                      <td className="px-4 py-4 font-semibold text-medics-dark">{inv.amount}</td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-full border border-medics-secondary/30 bg-medics-secondary/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-medics-dark">{inv.paid_at ? new Date(inv.paid_at).toLocaleString() : '-'}</td>
                      <td className="rounded-r-2xl px-4 py-4">
                        <button
                          type="button"
                          onClick={() => handleDownload(inv)}
                          disabled={downloadingId === inv.id}
                          className="inline-flex items-center rounded-xl border border-medics-light/60 bg-medics-bg/60 px-3 py-2 font-semibold text-medics-secondary transition-colors hover:border-medics-secondary hover:bg-medics-secondary/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {downloadingId === inv.id ? "Downloading..." : "Download"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 flex items-center justify-between text-sm">
                <div>Page {meta.page} of {meta.totalPages}</div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center rounded-xl border border-medics-light/60 bg-medics-bg/70 px-4 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary hover:bg-medics-secondary/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center rounded-xl border border-medics-secondary/40 bg-medics-secondary/15 px-4 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary hover:bg-medics-secondary/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
