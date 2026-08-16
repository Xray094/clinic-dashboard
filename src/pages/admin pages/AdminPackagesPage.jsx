import { useState } from "react";
import { ChevronLeft, ChevronRight, PackagePlus, PencilLine, Search, Trash2 } from "lucide-react";
import { useDeletePackageMutation, usePackageQuery, useSavePackageMutation } from "../../repos/adminRepo";
import { packageCreateSchema } from "../../schemas/packageSchema";

const emptyForm = {
  name: "",
  balance_amount: "",
};

export default function AdminPackagesPage() {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [errors, setErrors] = useState({});

  const { data, isLoading } = usePackageQuery({ page: currentPage });
  const savePackageMutation = useSavePackageMutation();
  const deletePackageMutation = useDeletePackageMutation();

  const validateForm = (nextForm, onlyField = null) => {
    const result = packageCreateSchema.safeParse({
      name: nextForm.name,
      balance_amount: nextForm.balance_amount === "" ? undefined : Number(nextForm.balance_amount),
    });

    if (result.success) {
      return {};
    }

    if (onlyField) {
      const fieldIssue = result.error.issues.find(
        (issue) => issue.path.join(".") === onlyField,
      );

      if (!fieldIssue) {
        return {};
      }

      return { [onlyField]: fieldIssue.message };
    }

    return result.error.issues.reduce((accumulator, issue) => {
      const fieldPath = issue.path.join(".");
      if (!accumulator[fieldPath]) {
        accumulator[fieldPath] = issue.message;
      }
      return accumulator;
    }, {});
  };

  const updateFieldError = (fieldPath, nextForm) => {
    const nextFieldErrors = validateForm(nextForm, fieldPath);
    setErrors((current) => {
      const updated = { ...current };
      if (nextFieldErrors[fieldPath]) {
        updated[fieldPath] = nextFieldErrors[fieldPath];
      } else {
        delete updated[fieldPath];
      }
      return updated;
    });
  };

  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };
  const packages = (data?.data ?? []).filter((pkg) => {
    const packageAttributes = pkg.attributes ?? pkg;
    const needle = search.trim().toLowerCase();
    if (!needle) {
      return true;
    }

    return [packageAttributes.name].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle));
  });

  const goToPage = (page) => {
    const nextPage = Math.min(Math.max(page, 1), meta.totalPages);
    setCurrentPage(nextPage);
  };

  const startCreate = () => {
    setSelectedPackage(null);
    setErrors({});
    setForm(emptyForm);
    setIsFormVisible(true);
  };

  const startEdit = (pkg) => {
    const packageAttributes = pkg.attributes ?? pkg;

    setSelectedPackage(pkg);
    setErrors({});
    setForm({
      name: packageAttributes.name ?? "",
      balance_amount: packageAttributes.balance_amount ?? "",
    });
    setIsFormVisible(true);
  };

  const closeForm = () => {
    setIsFormVisible(false);
    setSelectedPackage(null);
    setErrors({});
    setForm(emptyForm);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    savePackageMutation.mutate(
      {
        id: selectedPackage?.id,
        ...form,
      },
      {
        onSuccess: () => {
          closeForm();
        },
      },
    );
  };

  return (
    <>
      <div className="space-y-4">
      <section className="space-y-4">
        <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Packages</p>
              <h2 className="mt-1 text-xl font-black text-medics-dark">Add or delete package plans</h2>
              <p className="mt-1 text-sm font-medium text-medics-accent">The package list is loaded from Laravel and can be maintained directly here.</p>
            </div>
            <button
              onClick={startCreate}
              className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
            >
              <PackagePlus size={16} />
              New package
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
              <Search size={16} className="ml-4 text-medics-accent" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search packages..."
                className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark"
              />
            </div>
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
              Total: {meta.total}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <table className="min-w-full divide-y divide-medics-light/50">
            <thead className="bg-medics-bg/55">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
              {isLoading ? (
                <tr>
                  <td colSpan="3" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                    Loading packages...
                  </td>
                </tr>
              ) : packages.length ? (
                packages.map((pkg) => {
                  const packageAttributes = pkg.attributes ?? pkg;

                  return (
                    <tr key={pkg.id} className="text-sm text-medics-dark">
                      <td className="px-4 py-4">
                        <p className="font-bold">{packageAttributes.name}</p>
                      </td>
                      <td className="px-4 py-4">${packageAttributes.balance_amount}</td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => startEdit(pkg)}
                            className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark"
                          >
                            <PencilLine size={14} />
                            Edit
                          </button>
                          <button
                            onClick={() => deletePackageMutation.mutate(pkg.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-medics-delete"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="3" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                    No packages found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-medics-light/40 pt-4">
            <p className="text-xs font-semibold text-medics-accent">
              Page {meta.page} of {meta.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= meta.totalPages}
                className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>
      </div>

      {isFormVisible ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-[1.75rem] border border-medics-light/60 bg-medics-bg p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-medics-light/50 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Package form</p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">{selectedPackage ? "Edit package" : "Create package"}</h2>
              </div>
              <button type="button" onClick={closeForm} className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-bold text-medics-dark hover:border-medics-secondary">
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <Field label="Name" error={errors.name}>
                <input
                  value={form.name}
                  onChange={(event) => {
                    const nextForm = { ...form, name: event.target.value };
                    setForm(nextForm);
                    updateFieldError("name", nextForm);
                  }}
                  className="input"
                />
              </Field>
              <Field label="Balance amount" error={errors.balance_amount}>
                <input
                  type="number"
                  value={form.balance_amount}
                  onChange={(event) => {
                    const nextForm = { ...form, balance_amount: event.target.value };
                    setForm(nextForm);
                    updateFieldError("balance_amount", nextForm);
                  }}
                  className="input"
                />
              </Field>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
              >
                <PackagePlus size={16} />
                {selectedPackage ? "Update package" : "Save package"}
              </button>
              <button type="button" onClick={closeForm} className="w-full rounded-2xl border border-medics-light/60 px-4 py-3 text-sm font-bold text-medics-dark">
                Cancel
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</span>
      {children}
      {error ? <span className="ml-1 block text-xs font-medium text-red-500">{error}</span> : null}
    </label>
  );
}
