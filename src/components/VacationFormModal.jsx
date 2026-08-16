import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

function VacationFormModal({
  open,
  mode,
  doctors = [],
  constraints,
  initialDoctorId = "",
  doctorId: controlledDoctorId,
  doctorSearch = "",
  onDoctorSearchChange,
  onDoctorChange,
  onClose,
  onSubmit,
  isSubmitting = false,
}) {
  const [doctorId, setDoctorId] = useState(initialDoctorId);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isDoctorMenuOpen, setIsDoctorMenuOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    const nextDoctorId = controlledDoctorId || initialDoctorId || "";
    const nextDoctor = doctors.find((doctor) => String(doctor.id) === String(nextDoctorId));

    setDoctorId(nextDoctorId);
    setStartDate("");
    setEndDate("");
    setIsDoctorMenuOpen(false);
  }, [open, controlledDoctorId, initialDoctorId]);

  const minStartDate = constraints?.earliest_start_date || "";
  const minEndDate = useMemo(() => startDate || minStartDate, [startDate, minStartDate]);
  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === String(controlledDoctorId || doctorId)) || null;
  const doctorQuery = doctorSearch;

  if (!open) {
    return null;
  }

  const handleSubmit = (event) => {
    event.preventDefault();

    onSubmit({
      doctor_id: mode === "admin" ? doctorId : undefined,
      start_date: startDate,
      end_date: endDate,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-medics-light/60 bg-medics-bg/95 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-medics-light/50 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">{mode === "admin" ? "Admin vacation" : "Vacation request"}</p>
            <h3 className="mt-1 text-xl font-black text-medics-dark">{mode === "admin" ? "Create vacation" : "Request vacation"}</h3>
            <p className="mt-1 text-sm font-medium text-medics-accent">Start dates earlier than the 2-week threshold are disabled by the shared helper.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl border border-medics-light/60 bg-medics-bg/40 p-2 text-medics-dark hover:border-medics-secondary">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === "admin" ? (
            <div className="relative space-y-2">
              <label className="block space-y-2">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">Doctor</span>
                <input
                  value={doctorQuery}
                  onChange={(event) => {
                    const nextQuery = event.target.value;
                    setDoctorId("");
                    onDoctorChange?.("");
                    onDoctorSearchChange?.(nextQuery);
                    setIsDoctorMenuOpen(true);
                  }}
                  onFocus={() => setIsDoctorMenuOpen(true)}
                  onBlur={() => {
                    window.setTimeout(() => setIsDoctorMenuOpen(false), 120);
                  }}
                  placeholder="Search doctor by name, email, or specialization"
                  className="input"
                />
              </label>

              {isDoctorMenuOpen ? (
                <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-medics-light/70 bg-medics-bg/98 shadow-2xl backdrop-blur-sm">
                  {doctors.length ? (
                    doctors.map((doctor) => {
                      const doctorLabel = getDoctorLabel(doctor);
                      const doctorSpecialization = getDoctorSpecialization(doctor) || "Specialization not set";
                      const doctorEmail = getDoctorEmail(doctor) || "Email not available";

                      return (
                        <button
                          key={doctor.id}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            const nextDoctorId = String(doctor.id);
                            setDoctorId(nextDoctorId);
                            onDoctorSearchChange?.(doctorLabel);
                            onDoctorChange?.(nextDoctorId);
                            setIsDoctorMenuOpen(false);
                          }}
                          className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                        >
                          <span className="text-sm font-bold text-medics-dark">{doctorLabel}</span>
                          <span className="text-xs font-semibold text-medics-accent">{doctorSpecialization}</span>
                          <span className="text-xs font-semibold text-medics-accent">{doctorEmail}</span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-4 py-4 text-sm font-semibold text-medics-accent">No matching doctors found.</div>
                  )}
                </div>
              ) : null}

              {selectedDoctor ? (
                <p className="text-xs font-semibold text-medics-accent">
                  Selected: {getDoctorLabel(selectedDoctor)}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">Start date</span>
              <input
                type="date"
                value={startDate}
                min={minStartDate}
                onChange={(event) => {
                  const nextStartDate = event.target.value;
                  setStartDate(nextStartDate);
                  if (endDate && nextStartDate && endDate < nextStartDate) {
                    setEndDate(nextStartDate);
                  }
                }}
                className="input text-medics-accent"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">End date</span>
              <input
                type="date"
                value={endDate}
                min={minEndDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="input"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-bold text-medics-dark hover:border-medics-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (mode === "admin" && !doctorId)}
              className="rounded-2xl border border-medics-primary/40 bg-medics-primary/15 px-5 py-3 text-sm font-bold text-medics-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mode === "admin" ? "Create vacation" : "Send request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getDoctorLabel(doctor) {
  const doctorUser = getDoctorUser(doctor);
  const firstName = doctorUser?.first_name ?? "";
  const lastName = doctorUser?.last_name ?? "";

  return `${firstName} ${lastName}`.trim();
}

function getDoctorUser(doctor) {
  return doctor?.user ?? doctor?.relationships?.user ?? null;
}

function getDoctorSpecialization(doctor) {
  return doctor?.attributes?.specialization ?? doctor?.specialization ?? "";
}

function getDoctorEmail(doctor) {
  const doctorUser = getDoctorUser(doctor);

  return doctorUser?.email ?? doctorUser?.attributes?.email ?? "";
}

export default VacationFormModal;