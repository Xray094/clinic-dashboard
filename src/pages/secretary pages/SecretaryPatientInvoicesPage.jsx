import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, LoaderCircle } from "lucide-react";
import { useSecretaryPatientByIdQuery } from "../../repos/secretaryRepo";
import api, { downloadApiFile } from "../../services/api";
import { getPatientIdentity } from "../../utils/patientUtils";
import { useQuery } from "@tanstack/react-query";

const mapMeta = (meta) => ({
  page: meta?.current_page ?? 1,
  totalPages: meta?.last_page ?? 1,
  total: meta?.total ?? 0,
});

const fetchPatientInvoices = async (patientId, params = {}) => {
  const response = await api.get(`/secretary/patients/${patientId}/invoices`, {
    params: {
      page: params.page,
      limit: params.limit ?? 8,
    },
  });

  return {
    data: response.data?.data?.invoices ?? [],
    meta: mapMeta(response.data?.data?.meta),
  };
};

const formatMoney = (value) => {
  const numericValue = Number(value ?? 0);

  return Number.isNaN(numericValue) ? "0.00" : numericValue.toFixed(2);
};

export default function SecretaryPatientInvoicesPage() {
  const navigate = useNavigate();
  const { patientId } = useParams();
  const [page, setPage] = useState(1);

  const patientQuery = useSecretaryPatientByIdQuery(patientId);
  const invoiceParams = useMemo(() => ({ page, limit: 8 }), [page]);
  const { data, isLoading } = useQuery({
    queryKey: ["secretary", "patient", patientId, "invoices", invoiceParams],
    queryFn: () => fetchPatientInvoices(patientId, invoiceParams),
    enabled: Boolean(patientId),
  });

  const patient = patientQuery.data;
  const patientIdentity = useMemo(() => getPatientIdentity(patient), [patient]);
  const { name, user } = patientIdentity;

  const invoices = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const handleDownload = async (invoiceId, invoiceNumber) => {
    await downloadApiFile(`/invoices/${invoiceId}/download`, `invoice_${invoiceNumber}.pdf`);
  };

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg to-[#13292b] p-4 sm:p-6">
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
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Patient invoices</p>
            <h1 className="mt-1 text-lg font-black text-medics-dark">{name}</h1>
            <p className="text-sm font-medium text-medics-accent">{user?.email}</p>
          </div>
        </header>

        <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Invoices</p>
              <h2 className="mt-1 text-xl font-black text-medics-dark">All invoices for this patient</h2>
            </div>
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">Total: {meta.total}</div>
          </div>

          {patientQuery.isLoading ? (
            <div className="mt-5 grid min-h-72 place-items-center rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 text-sm font-semibold text-medics-accent">
              <div className="inline-flex items-center gap-2">
                <LoaderCircle size={18} className="animate-spin" />
                Loading patient...
              </div>
            </div>
          ) : isLoading ? (
            <div className="mt-5 grid min-h-72 place-items-center rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 text-sm font-semibold text-medics-accent">
              <div className="inline-flex items-center gap-2">
                <LoaderCircle size={18} className="animate-spin" />
                Loading invoices...
              </div>
            </div>
          ) : invoices.length ? (
            <div className="mt-5 grid gap-3">
              {invoices.map((invoice) => (
                <article key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4 shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{String(invoice.entry_type ?? "invoice").replaceAll("_", " ")}</p>
                    <h3 className="mt-1 text-lg font-black text-medics-dark">Invoice #{invoice.invoice_number}</h3>
                    <p className="mt-1 text-sm font-semibold text-medics-accent">Amount ${formatMoney(invoice.amount)} · {invoice.status ?? "paid"}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownload(invoice.id, invoice.invoice_number)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-2 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
                  >
                    <Download size={16} />
                    Download
                  </button>
                </article>
              ))}

              <div className="mt-2 flex items-center justify-between gap-3">
                <button disabled={meta.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40">
                  Previous
                </button>
                <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-2 text-sm font-semibold text-medics-accent">
                  Page {meta.page} / {meta.totalPages}
                </div>
                <button disabled={meta.page >= meta.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40">
                  Next
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
              No invoices found for this patient.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}