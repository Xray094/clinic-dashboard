import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PencilLine, Plus, Search, Trash2, UserRound } from "lucide-react";
import { toast } from "react-toastify";
import SecretaryFormModal from "../../components/SecretaryFormModal";
import {
  useCreateSecretaryMutation,
  useDeleteSecretaryMutation,
  useSecretariesQuery,
  useUpdateSecretaryMutation,
} from "../../repos/adminRepo";
import { formatWorkingDaysSummary } from "../../utils/secretaryUtils";

export default function AdminSecretariesPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSecretary, setEditingSecretary] = useState(null);

  const { data, isLoading } = useSecretariesQuery({ page, search });
  const createMutation = useCreateSecretaryMutation();
  const updateMutation = useUpdateSecretaryMutation();
  const deleteMutation = useDeleteSecretaryMutation();

  const secretaries = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const selectedMode = useMemo(() => (editingSecretary ? "edit" : "create"), [editingSecretary]);

  const openCreate = () => {
    setEditingSecretary(null);
    setIsModalOpen(true);
  };

  const openEdit = (secretary) => {
    setEditingSecretary(secretary);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSecretary(null);
  };

  const handleSave = async (payload) => {
    if (editingSecretary) {
      await updateMutation.mutateAsync({ id: editingSecretary.id, ...payload });
      toast.success("Secretary updated successfully.");
    } else {
      await createMutation.mutateAsync(payload);
      toast.success("Secretary created successfully.");
    }

    closeModal();
  };

  const handleDelete = async (secretaryId) => {
    if (!window.confirm("Are you sure you want to delete this secretary?")) {
      return;
    }

    await deleteMutation.mutateAsync(secretaryId);
    toast.success("Secretary deleted successfully.");
  };

  const getUser = (secretary) => secretary.relationships?.user ?? secretary.user ?? {};
  const getAttributes = (secretary) => secretary.attributes ?? secretary;

  return (
    <>
      <SecretaryFormModal
        isOpen={isModalOpen}
        mode={selectedMode}
        initialData={editingSecretary}
        isSubmitting={isSubmitting}
        onClose={closeModal}
        onSubmit={handleSave}
      />

      <section className="space-y-4">
        <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Secretary accounts</p>
              <h2 className="mt-1 text-xl font-black text-medics-dark">Create, edit, and delete secretaries</h2>
            </div>
            <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"><Plus size={16} />Add secretary</button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
              <Search size={16} className="ml-4 text-medics-accent" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search secretaries by name or email..."
                className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark"
              />
            </div>
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">Total: {meta.total}</div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <table className="min-w-full divide-y divide-medics-light/50">
            <thead className="bg-medics-bg/55">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                <th className="px-4 py-3">Secretary</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Monthly pay</th>
                <th className="px-4 py-3">Working days</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">Loading secretaries...</td>
                </tr>
              ) : secretaries.length ? (
                secretaries.map((secretary) => {
                  const user = getUser(secretary);
                  const attrs = getAttributes(secretary);

                  return (
                    <tr key={secretary.id} onClick={() => navigate(`/admin/secretaries/${secretary.id}`)} className="cursor-pointer text-sm text-medics-dark transition-colors hover:bg-medics-primary/8">
                      <td className="px-4 py-4">
                        <p className="inline-flex items-center gap-2 font-bold"><UserRound size={14} className="text-medics-accent" />{user.first_name} {user.last_name}</p>
                      </td>
                      <td className="px-4 py-4">{user.email || "-"}</td>
                      <td className="px-4 py-4">{user.phone || "-"}</td>
                      <td className="px-4 py-4">{attrs.monthly_salary ?? "-"}</td>
                      <td className="px-4 py-4">{formatWorkingDaysSummary(attrs.work_days)}</td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button onClick={(event) => { event.stopPropagation(); openEdit(secretary); }} className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark"><PencilLine size={14} />Edit</button>
                          <button onClick={(event) => { event.stopPropagation(); handleDelete(secretary.id); }} className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-medics-delete"><Trash2 size={14} />Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">No secretaries found.</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-between">
            <button disabled={meta.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40">Previous</button>
            <button disabled={meta.page >= meta.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </>
  );
}
