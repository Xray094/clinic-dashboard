import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle, PencilLine, Trash2, Wallet } from "lucide-react";
import { toast } from "react-toastify";
import SecretaryFormModal from "../../components/SecretaryFormModal";
import { useDeleteSecretaryMutation, useSecretaryByIdQuery, useUpdateSecretaryMutation } from "../../repos/adminRepo";
import { formatWorkingDaysSummary, parseWorkingDays, SECRETARY_DAY_OPTIONS } from "../../utils/secretaryUtils";

export default function AdminSecretaryProfilePage() {
  const navigate = useNavigate();
  const { secretaryId } = useParams();
  const { data: secretary, isLoading, isError, error } = useSecretaryByIdQuery(secretaryId);
  const updateMutation = useUpdateSecretaryMutation();
  const deleteMutation = useDeleteSecretaryMutation();

  const [isEditOpen, setIsEditOpen] = useState(false);

  const user = secretary?.relationships?.user ?? secretary?.user ?? {};
  const attrs = secretary?.attributes ?? secretary ?? {};
  const selectedDays = useMemo(() => parseWorkingDays(attrs.work_days), [attrs.work_days]);

  const handleUpdate = async (payload) => {
    await updateMutation.mutateAsync({ id: secretaryId, ...payload });
    toast.success("Secretary updated successfully.");
    setIsEditOpen(false);
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this secretary?")) {
      return;
    }

    await deleteMutation.mutateAsync(secretaryId);
    toast.success("Secretary deleted successfully.");
    navigate("/admin/secretaries");
  };

  return (
    <>
      <SecretaryFormModal
        isOpen={isEditOpen}
        mode="edit"
        initialData={secretary}
        isSubmitting={updateMutation.isPending}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <section className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <button
            onClick={() => navigate("/admin/secretaries")}
            className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back to secretaries
          </button>

          <div className="flex gap-2">
            <button onClick={() => setIsEditOpen(true)} className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark"><PencilLine size={14} />Edit</button>
            <button onClick={handleDelete} className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-medics-delete"><Trash2 size={14} />Delete</button>
          </div>
        </header>

        {isLoading ? (
          <section className="grid min-h-64 place-items-center rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5 text-medics-accent">
            <div className="inline-flex items-center gap-2 text-sm font-semibold"><LoaderCircle size={18} className="animate-spin" />Loading secretary details...</div>
          </section>
        ) : isError ? (
          <section className="rounded-[1.75rem] border border-red-400/40 bg-red-500/10 p-5 text-sm font-semibold text-red-200">
            {error?.response?.data?.message || "Could not load secretary details."}
          </section>
        ) : (
          <article className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Secretary profile</p>
            <h2 className="mt-1 text-2xl font-black text-medics-dark">{user.first_name} {user.last_name}</h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <InfoCard label="ID" value={secretary?.id} />
              <InfoCard label="Email" value={user.email || "-"} />
              <InfoCard label="Phone" value={user.phone || "-"} />
              <InfoCard label="Monthly pay" value={attrs.monthly_salary ?? "-"} icon={Wallet} />
              <InfoCard label="Working days" value={formatWorkingDaysSummary(attrs.work_days)} />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {SECRETARY_DAY_OPTIONS.map((day) => {
                const active = selectedDays.includes(day.value);

                return (
                  <span
                    key={day.value}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold ${active ? "border-medics-primary/50 bg-medics-primary/15 text-medics-dark" : "border-medics-light/50 bg-medics-bg/35 text-medics-accent"}`}
                  >
                    {day.label}
                  </span>
                );
              })}
            </div>
          </article>
        )}
      </section>
    </>
  );
}

function InfoCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">{label}</p>
      <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-medics-dark">
        {Icon ? <Icon size={14} className="text-medics-accent" /> : null}
        {value}
      </p>
    </div>
  );
}
