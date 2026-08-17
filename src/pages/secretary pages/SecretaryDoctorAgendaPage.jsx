import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Clock3, Lock, Search, ShieldCheck, Stethoscope, UserPlus } from "lucide-react";
import { toast } from "react-toastify";
import {
  useBlockSecretaryDoctorSlotMutation,
  useEmergencyBookSecretaryAppointmentMutation,
  useSecretaryDoctorAgendaQuery,
  useSecretaryDoctorAvailableDaysQuery,
  useSecretaryDoctorAvailableSlotsQuery,
  useSecretaryDoctorsQuery,
  useSecretaryPatientsQuery,
} from "../../repos/secretaryRepo";
import { getPatientIdentity } from "../../utils/patientUtils";

const getDoctorLabel = (doctor) => {
  const user = doctor?.user ?? doctor?.relationships?.user ?? {};
  const firstName = user?.first_name ?? user?.attributes?.first_name ?? "";
  const lastName = user?.last_name ?? user?.attributes?.last_name ?? "";

  return `${firstName} ${lastName}`.trim() || "Unknown doctor";
};

const getDoctorSpecialization = (doctor) => {
  const specialization = doctor?.specialization ?? doctor?.attributes?.specialization ?? "General Practice";

  return specialization || "General Practice";
};

const getDoctorEmail = (doctor) => {
  const user = doctor?.user ?? doctor?.relationships?.user ?? {};

  return user?.email ?? user?.attributes?.email ?? "No email available";
};

const getDoctorScheduleSummary = (doctor) => {
  const years = doctor?.years_of_experience ?? doctor?.attributes?.years_of_experience ?? 0;
  const price = doctor?.session_price ?? doctor?.attributes?.session_price ?? 0;

  return `${years} yrs · $${Number(price).toFixed(2)}`;
};

const toDisplayTime = (time) => {
  if (!time) return "--:--";

  const [hours, minutes] = String(time).split(":");
  const numericHours = Number(hours);

  if (Number.isNaN(numericHours)) {
    return time;
  }

  const safeMinutes = Number(minutes ?? 0);
  const formattedHours = String(numericHours % 12 || 12);

  return `${formattedHours}:${String(safeMinutes).padStart(2, "0")} ${numericHours >= 12 ? "PM" : "AM"}`;
};

export default function SecretaryDoctorAgendaPage() {
  const [doctorSearch, setDoctorSearch] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [patientMode, setPatientMode] = useState("existing");
  const [isDoctorMenuOpen, setIsDoctorMenuOpen] = useState(false);
  const [isPatientMenuOpen, setIsPatientMenuOpen] = useState(false);

  const { data: doctorsData } = useSecretaryDoctorsQuery({ page: 1, search: doctorSearch });
  const { data: patientData } = useSecretaryPatientsQuery({ page: 1, search: patientSearch });
  const { data: agendaData, isLoading: agendaLoading } = useSecretaryDoctorAgendaQuery(selectedDoctorId);
  const { data: availableDays = [] } = useSecretaryDoctorAvailableDaysQuery(selectedDoctorId);
  const { data: availableSlots = [] } = useSecretaryDoctorAvailableSlotsQuery(selectedDoctorId, selectedDate);
  const emergencyBookMutation = useEmergencyBookSecretaryAppointmentMutation();
  const blockSlotMutation = useBlockSecretaryDoctorSlotMutation();

  const doctors = doctorsData?.data ?? [];
  const patients = patientData?.data ?? [];
  const agenda = useMemo(
    () => agendaData?.attributes?.agenda ?? agendaData?.agenda ?? agendaData?.data?.attributes?.agenda ?? [],
    [agendaData],
  );

  useEffect(() => {
    if (!doctors.length) {
      return;
    }

    if (!selectedDoctorId || !doctors.some((doctor) => String(doctor.id) === String(selectedDoctorId))) {
      setSelectedDoctorId(String(doctors[0].id));
    }
  }, [doctors, selectedDoctorId]);

  useEffect(() => {
    if (!availableDays.length) {
      setSelectedDate("");
      return;
    }

    if (!selectedDate || !availableDays.some((day) => day.full_date === selectedDate)) {
      setSelectedDate(availableDays[0].full_date);
    }
  }, [availableDays, selectedDate]);

  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === String(selectedDoctorId)) ?? null;
  const selectedDayAgenda = agenda.find((day) => day.full_date === selectedDate) ?? null;
  const selectedDoctorName = selectedDoctor ? getDoctorLabel(selectedDoctor) : "Select a doctor";

  const handleDoctorSelect = (doctorId, label) => {
    setSelectedDoctorId(String(doctorId));
    setDoctorSearch(label);
    setSelectedSlot("");
    setIsDoctorMenuOpen(false);
  };

  const handlePatientSelect = (patientId, label) => {
    setSelectedPatientId(String(patientId));
    setPatientSearch(label);
    setIsPatientMenuOpen(false);
  };

  const handleEmergencyBook = () => {
    if (!selectedDoctorId || !selectedDate || !selectedSlot) {
      toast.error("Choose a doctor, date, and available slot first.");
      return;
    }

    const payload = selectedPatientId
      ? {
          doctor_id: Number(selectedDoctorId),
          date: selectedDate,
          start_time: selectedSlot,
          patient_id: Number(selectedPatientId),
        }
      : {
          doctor_id: Number(selectedDoctorId),
          date: selectedDate,
          start_time: selectedSlot,
          patient_name: newPatientName || patientSearch || "Emergency patient",
          patient_phone: newPatientPhone || undefined,
        };

    if (!selectedPatientId && !newPatientName.trim()) {
      toast.error("Enter the patient name for a temporary emergency account.");
      return;
    }

    emergencyBookMutation.mutate(payload, {
      onSuccess: (response) => {
        const bookedPatient = response?.data?.patient_id ?? response?.patient_id ?? "";
        toast.success(response?.message || `Emergency booking created${bookedPatient ? ` for patient #${bookedPatient}` : ""}.`);
        setSelectedSlot("");
        setSelectedPatientId("");
        setPatientSearch("");
        setNewPatientName("");
        setNewPatientPhone("");
      },
    });
  };

  const handleBlockSlot = () => {
    if (!selectedDoctorId || !selectedDate || !selectedSlot) {
      toast.error("Choose a doctor, date, and slot before locking it.");
      return;
    }

    blockSlotMutation.mutate(
      {
        doctor_id: Number(selectedDoctorId),
        date: selectedDate,
        start_time: selectedSlot,
      },
      {
        onSuccess: (response) => {
          toast.success(response?.message || "The slot has been blocked.");
          setSelectedSlot("");
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5 shadow-lg shadow-medics-primary/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Doctor scheduling</p>
            <h2 className="mt-1 text-2xl font-black text-medics-dark">Agenda management</h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-2xl border border-medics-secondary/50 bg-medics-secondary/10 px-3 py-2 text-sm font-semibold text-medics-dark">
            <Stethoscope size={16} className="text-medics-accent" />
            {doctors.length} doctors active
          </div>
        </div>
      </section>

      <div className="grid gap-6 2xl:grid-cols-[440px_minmax(0,1fr)]">
        <aside className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="relative">
            <label className="block text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Search doctor</label>
            <div className="mt-2 flex items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-3">
              <Search size={16} className="text-medics-accent" />
              <input
                value={doctorSearch}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  setDoctorSearch(nextQuery);
                  setSelectedDoctorId("");
                  setIsDoctorMenuOpen(true);
                }}
                onFocus={() => setIsDoctorMenuOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setIsDoctorMenuOpen(false), 120);
                }}
                placeholder="Search doctor by name or specialization"
                className="w-full border-0 bg-transparent px-3 py-3 text-sm text-medics-dark outline-none"
              />
            </div>

            {isDoctorMenuOpen ? (
              <div className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-medics-light/70 bg-medics-bg/98 shadow-2xl backdrop-blur-sm">
                {doctors.length ? (
                  doctors.map((doctor) => (
                    <button
                      key={doctor.id}
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleDoctorSelect(doctor.id, getDoctorLabel(doctor))}
                      className="flex w-full flex-col gap-1 border-b border-medics-light/40 px-4 py-3 text-left last:border-b-0 hover:bg-medics-primary/10"
                    >
                      <span className="text-sm font-bold text-medics-dark">{getDoctorLabel(doctor)}</span>
                      <span className="text-xs font-semibold text-medics-accent">{getDoctorSpecialization(doctor)}</span>
                      <span className="text-xs text-medics-accent">{getDoctorEmail(doctor)}</span>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-4 text-sm font-semibold text-medics-accent">No matching doctors found.</div>
                )}
              </div>
            ) : null}
          </div>

          <div className="mt-5 max-h-[68vh] space-y-3 overflow-y-auto pr-1">
            {doctors.length ? (
              doctors.map((doctor) => {
                const isSelected = String(doctor.id) === String(selectedDoctorId);

                return (
                  <button
                    key={doctor.id}
                    type="button"
                    onClick={() => handleDoctorSelect(doctor.id, getDoctorLabel(doctor))}
                    className={`w-full rounded-2xl border p-4 text-left transition-all ${
                      isSelected
                        ? "border-medics-primary/60 bg-medics-primary/12 shadow-xl shadow-medics-primary/10"
                        : "border-medics-light/60 bg-medics-bg/30 hover:border-medics-secondary hover:bg-medics-bg/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-lg font-black text-medics-dark">{getDoctorLabel(doctor)}</p>
                        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-medics-secondary">{getDoctorSpecialization(doctor)}</p>
                      </div>
                      <div className="rounded-xl bg-medics-secondary/10 px-2 py-1 text-[10px] font-bold text-medics-accent">
                        #{doctor.id}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-col gap-1 text-xs font-semibold text-medics-accent">
                      <span className="truncate">{getDoctorEmail(doctor)}</span>
                      <span>{getDoctorScheduleSummary(doctor)}</span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/25 p-4 text-sm font-semibold text-medics-accent">
                Loading doctors...
              </div>
            )}
          </div>
        </aside>

        <section className="space-y-5">
          {selectedDoctor ? (
            <>
              <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Selected doctor</p>
                    <h3 className="mt-1 text-2xl font-black text-medics-dark">{selectedDoctorName}</h3>
                  </div>
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-3 py-2 text-sm font-semibold text-medics-accent">
                    {getDoctorSpecialization(selectedDoctor)}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">Experience</p>
                    <p className="mt-2 text-lg font-black text-medics-dark">{selectedDoctor.years_of_experience ?? selectedDoctor.attributes?.years_of_experience ?? 0} yrs</p>
                  </div>
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">Session price</p>
                    <p className="mt-2 text-lg font-black text-medics-dark">${Number(selectedDoctor.session_price ?? selectedDoctor.attributes?.session_price ?? 0).toFixed(2)}</p>
                  </div>
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">License</p>
                    <p className="mt-2 text-lg font-black text-medics-dark">{selectedDoctor.license_number ?? selectedDoctor.attributes?.license_number ?? "N/A"}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-medics-dark">
                      <CalendarDays size={18} className="text-medics-accent" />
                      <h3 className="text-lg font-black">Available days</h3>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {availableDays.length ? (
                      availableDays.map((day) => (
                        <button
                          key={day.full_date}
                          type="button"
                          onClick={() => setSelectedDate(day.full_date)}
                          className={`rounded-2xl border px-3 py-2 text-left transition-all ${
                            selectedDate === day.full_date
                              ? "border-medics-primary bg-medics-primary/10 text-medics-dark"
                              : "border-medics-light/60 bg-medics-bg/30 text-medics-accent"
                          }`}
                        >
                          <div className="text-xs font-bold uppercase tracking-[0.16em]">{day.day_name}</div>
                          <div className="mt-1 text-base font-black">{day.day_number} {day.month_name}</div>
                        </button>
                      ))
                    ) : (
                      <div className="text-sm font-semibold text-medics-accent">No available days found.</div>
                    )}
                  </div>

                  <div className="mt-6 rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-4">
                    <div className="mb-3 flex items-center gap-2 text-medics-dark">
                      <Clock3 size={18} className="text-medics-accent" />
                      <h4 className="text-base font-black">Selected day slots</h4>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {availableSlots.length ? (
                        availableSlots.map((slot) => {
                          const isSelected = selectedSlot === slot;

                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setSelectedSlot(slot)}
                              className={`rounded-xl border px-3 py-2 text-sm font-bold transition-all ${
                                isSelected
                                  ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-100"
                                  : "border-medics-light/60 bg-medics-bg/25 text-medics-dark hover:border-medics-secondary"
                              }`}
                            >
                              {toDisplayTime(slot)}
                            </button>
                          );
                        })
                      ) : (
                        <div className="text-sm font-semibold text-medics-accent">No slots available for the selected date.</div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="mb-3 flex items-center gap-2 text-medics-dark">
                      <CalendarDays size={18} className="text-medics-accent" />
                      <h4 className="text-base font-black">Agenda overview</h4>
                    </div>

                    {agendaLoading ? (
                      <div className="text-sm font-semibold text-medics-accent">Loading agenda...</div>
                    ) : selectedDayAgenda ? (
                      <div className="space-y-3">
                        <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3 text-sm font-semibold text-medics-dark">
                          <span className="font-black">{selectedDayAgenda.day_name}</span> · {selectedDayAgenda.month_name} {selectedDayAgenda.day_number}, {selectedDayAgenda.full_date}
                        </div>

                        {selectedDayAgenda.booked_appointments?.length ? (
                          selectedDayAgenda.booked_appointments.map((booking) => (
                            <div key={booking.appointment_id} className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-sm font-black text-medics-dark">{booking.patient_name}</span>
                                <span className="inline-flex rounded-full border border-medics-secondary/40 bg-medics-secondary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-medics-accent">
                                  {booking.status}
                                </span>
                              </div>
                              <div className="mt-2 text-xs font-semibold text-medics-accent">
                                {booking.start_time} - {booking.end_time}
                              </div>
                              <div className="mt-1 text-xs text-medics-accent">{booking.reason}</div>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 p-4 text-sm font-semibold text-medics-accent">
                            No booked appointments for this day.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/25 p-4 text-sm font-semibold text-medics-accent">
                        Select a day to view agenda details.
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
                    <div className="flex items-center gap-2 text-medics-dark">
                      <ShieldCheck size={18} className="text-medics-accent" />
                      <h3 className="text-lg font-black">Emergency booking</h3>
                    </div>

                    <div className="mt-4 space-y-4">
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
                              name="patientMode"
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
                          <label className="block text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Existing patient</label>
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
                            className="input mt-2"
                          />

                          {isPatientMenuOpen ? (
                            <div className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-medics-light/70 bg-medics-bg/98 shadow-2xl backdrop-blur-sm">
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
                                <div className="px-4 py-4 text-sm font-semibold text-medics-accent">No matching patients found.</div>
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
                              className="input"
                            />
                            <input
                              value={newPatientPhone}
                              onChange={(event) => setNewPatientPhone(event.target.value)}
                              placeholder="Phone number (optional)"
                              className="input"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm font-medium text-amber-100">
                      <span className="font-bold text-amber-200">Selected slot:</span> {selectedSlot ? `${selectedDate} • ${toDisplayTime(selectedSlot)}` : "No slot chosen"}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={emergencyBookMutation.isPending || !selectedDoctorId || !selectedDate || !selectedSlot}
                        onClick={handleEmergencyBook}
                        className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <AlertTriangle size={16} />
                        {emergencyBookMutation.isPending ? "Booking..." : "Emergency book"}
                      </button>

                      <button
                        type="button"
                        disabled={blockSlotMutation.isPending || !selectedDoctorId || !selectedDate || !selectedSlot}
                        onClick={handleBlockSlot}
                        className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-bold text-medics-dark disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Lock size={16} />
                        {blockSlotMutation.isPending ? "Locking..." : "Lock slot"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-8 text-center text-sm font-semibold text-medics-accent">
              Select a doctor to view agenda and schedule actions.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
