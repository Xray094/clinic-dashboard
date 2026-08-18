import { AlertTriangle, UserPlus, X } from "lucide-react";

export default function EmergencyBookingModal({
  isOpen,
  onClose,
  selectedDate,
  selectedSlot,
  toDisplayTime,
  patientMode,
  setPatientMode,
  patientSearch,
  setPatientSearch,
  setSelectedPatientId,
  isPatientMenuOpen,
  setIsPatientMenuOpen,
  patients,
  getPatientIdentity,
  handlePatientSelect,
  newPatientName,
  setNewPatientName,
  newPatientPhone,
  setNewPatientPhone,
  handleEmergencyBook,
  isPending,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-medics-light/60 bg-medics-bg p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-medics-light/40 pb-4">
          <div className="flex items-center gap-2 text-medics-dark">
            <AlertTriangle size={20} className="text-medics-accent" />
            <h3 className="text-xl font-black">Emergency Booking</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1 text-medics-accent hover:bg-medics-light/30 hover:text-medics-dark"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3 text-sm font-medium text-medics-dark">
            <span className="font-bold text-medics-accent">Selected slot:</span>{" "}
            {selectedSlot ? `${selectedDate} • ${toDisplayTime(selectedSlot)}` : "No slot chosen"}
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/25 p-2">
            {[
              { value: "existing", label: "Existing patient" },
              { value: "temporary", label: "Temporary patient" },
            ].map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-all ${
                  patientMode === option.value
                    ? "border-medics-primary bg-medics-primary/10 text-medics-dark"
                    : "border-medics-light/60 bg-medics-bg/20 text-medics-accent"
                }`}
              >
                <input
                  type="radio"
                  name="modalPatientMode"
                  value={option.value}
                  checked={patientMode === option.value}
                  onChange={() => setPatientMode(option.value)}
                  className="h-4 w-4 accent-medics-primary"
                />
                {option.label}
              </label>
            ))}
          </div>

          {patientMode === "existing" ? (
            <div className="relative">
              <label className="block text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">
                Search Patient
              </label>
              <input
                value={patientSearch}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  setSelectedPatientId("");
                  setPatientSearch(nextQuery);
                  setIsPatientMenuOpen(true);
                }}
                onFocus={() => setIsPatientMenuOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setIsPatientMenuOpen(false), 120);
                }}
                placeholder="Search patient by name or email"
                className="input mt-2 w-full"
              />

              {isPatientMenuOpen ? (
                <div className="absolute left-0 right-0 z-30 mt-2 max-h-48 overflow-auto rounded-2xl border border-medics-light/70 bg-medics-bg shadow-2xl">
                  {patients.length ? (
                    patients.map((patient) => {
                      const { name, user } = getPatientIdentity(patient);
                      const email = user?.email ?? patient?.attributes?.email ?? "Email not available";

                      return (
                        <button
                          key={patient.id}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handlePatientSelect(String(patient.id), name)}
                          className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                        >
                          <span className="text-sm font-bold text-medics-dark">{name}</span>
                          <span className="text-xs font-semibold text-medics-accent">{email}</span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-4 py-4 text-sm font-semibold text-medics-accent">
                      No matching patients found.
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-medics-secondary">
                <UserPlus size={15} />
                Temporary patient
              </div>
              <div className="space-y-3">
                <input
                  value={newPatientName}
                  onChange={(event) => setNewPatientName(event.target.value)}
                  placeholder="Name"
                  className="input w-full"
                />
                <input
                  value={newPatientPhone}
                  onChange={(event) => setNewPatientPhone(event.target.value)}
                  placeholder="Phone number (optional)"
                  className="input w-full"
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-1/2 rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3 text-sm font-bold text-medics-dark hover:bg-medics-light/30"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleEmergencyBook}
            className="inline-flex w-1/2 items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:opacity-50"
          >
            {isPending ? "Confirming..." : "Confirm Booking"}
          </button>
        </div>
      </div>
    </div>
  );
}