import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Coins, Package, Sparkles, X } from "lucide-react";

const formatMoney = (value) => {
  const numericValue = Number(value ?? 0);
  if (Number.isNaN(numericValue)) {
    return "0.00";
  }

  return numericValue.toFixed(2);
};

export default function PackageSelectionModal({
  isOpen,
  packages = [],
  patientName = "this patient",
  actionLabel = "buy",
  title = "Choose a package",
  description,
  confirmQuestion,
  onClose,
  onConfirm,
}) {
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSelectedPackage(null);
      setIsConfirming(false);
      setError("");
    }
  }, [isOpen]);

  const selectedAttributes = useMemo(() => selectedPackage?.attributes ?? selectedPackage ?? {}, [selectedPackage]);

  if (!isOpen) {
    return null;
  }

  const handleConfirm = async () => {
    if (!selectedPackage) {
      return;
    }

    setIsConfirming(true);
    setError("");

    try {
      await onConfirm(selectedPackage);
      onClose();
    } catch (confirmError) {
      setError(confirmError?.response?.data?.message || confirmError?.message || "Could not complete this action.");
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-80 flex items-center justify-center bg-medics-dark/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-4xl border border-medics-light/70 bg-medics-bg shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-medics-light/50 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">{title}</p>
            <h2 className="mt-1 text-2xl font-black text-medics-dark">
              {selectedPackage ? `Confirm ${actionLabel}` : `Pick a package for ${patientName}`}
            </h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">
              {description || (selectedPackage ? `Review your choice before you ${actionLabel} the package.` : "Each package adds balance credits to the patient's wallet.")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <X size={16} />
            Close
          </button>
        </div>

        <div className="max-h-[calc(90vh-88px)] overflow-y-auto p-5">
          {selectedPackage ? (
            <div className="mx-auto max-w-2xl rounded-[1.75rem] border border-medics-light/60 bg-linear-to-br from-medics-bg/45 to-medics-bg/20 p-6 shadow-lg">
              <div className="inline-flex items-center gap-2 rounded-full bg-medics-secondary/12 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                <Sparkles size={12} />
                Confirmation
              </div>

              <h3 className="mt-4 text-2xl font-black text-medics-dark">{confirmQuestion || `Are you sure you want to ${actionLabel} the ${selectedAttributes.name} package for ${patientName}?`}</h3>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <InfoTile label="Package" value={selectedAttributes.name} />
                <InfoTile label="Credits added" value={formatMoney(selectedAttributes.balance_amount)} />
                <InfoTile label="Created" value={selectedAttributes.created_at ? new Date(selectedAttributes.created_at).toLocaleDateString() : "N/A"} />
              </div>

              {error ? (
                <div className="mt-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">
                  {error}
                </div>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedPackage(null)}
                  className="rounded-2xl border border-medics-light/60 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
                >
                  Back to packages
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={isConfirming}
                  className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isConfirming ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <ArrowRight size={16} />
                  )}
                  Yes, {actionLabel}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {packages.length ? (
                packages.map((pkg) => {
                  const packageAttributes = pkg.attributes ?? pkg;
                  const hasPaidPrice = Number(packageAttributes.price ?? 0) > 0;

                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackage(pkg)}
                      className="group rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-medics-secondary hover:shadow-xl"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="inline-flex rounded-2xl bg-medics-primary/12 p-3 text-medics-accent">
                          <Package size={18} />
                        </div>
                        <span className="rounded-full border border-medics-light/60 bg-medics-bg/40 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-medics-secondary">
                          Credits
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-black text-medics-dark">{packageAttributes.name}</h3>
                      <div className="mt-3 space-y-2 text-sm font-semibold text-medics-accent">
                        <Line label="Balance" value={formatMoney(packageAttributes.balance_amount)} icon={<Coins size={12} />} />
                        {hasPaidPrice ? <Line label="Price" value={`$${formatMoney(packageAttributes.price)}`} /> : null}
                        <Line label="Created" value={packageAttributes.created_at ? new Date(packageAttributes.created_at).toLocaleDateString() : "N/A"} />
                      </div>

                      <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary transition-colors group-hover:text-medics-dark">
                        Select package
                        <ArrowRight size={12} />
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="col-span-full rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/30 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  No packages found.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Line({ label, value, icon }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-medics-light/50 bg-medics-bg/40 px-3 py-2">
      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.16em] text-medics-secondary">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-bold text-medics-dark">{value}</span>
    </div>
  );
}

function InfoTile({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value}</p>
    </div>
  );
}