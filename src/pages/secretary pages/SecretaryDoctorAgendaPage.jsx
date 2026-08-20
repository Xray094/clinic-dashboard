import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Clock3,
  Lock,
  Search,
  Stethoscope,
} from "lucide-react";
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
import { getSlotButtonClasses } from "../../utils/doctorAgendaUi";
import { getPatientIdentity } from "../../utils/patientUtils";
import EmergencyBookingModal from "../../components/EmergencyBookingModal";

const getDoctorLabel = (doctor) => {
  const user = doctor?.user ?? doctor?.relationships?.user ?? {};
  const firstName = user?.first_name ?? user?.attributes?.first_name ?? "";
  const lastName = user?.last_name ?? user?.attributes?.last_name ?? "";

  return `${firstName} ${lastName}`.trim() || "Unknown doctor";
};

const getDoctorSpecialization = (doctor) => {
  const specialization =
    doctor?.specialization ??
    doctor?.attributes?.specialization ??
    "General Practice";
  return specialization || "General Practice";
};

const getDoctorEmail = (doctor) => {
  const user = doctor?.user ?? doctor?.relationships?.user ?? {};
  return user?.email ?? user?.attributes?.email ?? "No email available";
};

const getDoctorScheduleSummary = (doctor) => {
  const years =
    doctor?.years_of_experience ?? doctor?.attributes?.years_of_experience ?? 0;
  const price = doctor?.session_price ?? doctor?.attributes?.session_price ?? 0;
  return `${years} yrs · $${Number(price).toFixed(2)}`;
};

const isDoctorOnLeave = (doctor) =>
  doctor?.attributes?.on_leave === true || doctor?.on_leave === true;

const toDisplayTime = (time) => {
  if (!time) return "--:--";
  const [hours, minutes] = String(time).split(":");
  const numericHours = Number(hours);
  if (Number.isNaN(numericHours)) return time;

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
  const [doctorView, setDoctorView] = useState("list");
  const [isPatientMenuOpen, setIsPatientMenuOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  const { data: doctorsData } = useSecretaryDoctorsQuery({
    page: 1,
    search: doctorSearch,
  });
  const { data: patientData } = useSecretaryPatientsQuery({
    page: 1,
    search: patientSearch,
  });
  const {
    data: agendaData,
    isLoading: agendaLoading,
    refetch: refetchAgenda,
  } = useSecretaryDoctorAgendaQuery(selectedDoctorId);
  const { data: availableDays = [] } =
    useSecretaryDoctorAvailableDaysQuery(selectedDoctorId);
  const { data: availableSlots = [] } = useSecretaryDoctorAvailableSlotsQuery(
    selectedDoctorId,
    selectedDate,
  );
  const emergencyBookMutation = useEmergencyBookSecretaryAppointmentMutation();
  const blockSlotMutation = useBlockSecretaryDoctorSlotMutation();

  const doctors = doctorsData?.data ?? [];
  const patients = patientData?.data ?? [];
  const agenda = useMemo(
    () =>
      agendaData?.attributes?.agenda ??
      agendaData?.agenda ??
      agendaData?.data?.attributes?.agenda ??
      [],
    [agendaData],
  );

  const filteredDoctors = useMemo(() => {
    const query = doctorSearch.trim().toLowerCase();
    if (!query) return doctors;

    return doctors.filter((doctor) => {
      const doctorLabel = getDoctorLabel(doctor).toLowerCase();
      const specialization = getDoctorSpecialization(doctor).toLowerCase();
      const email = getDoctorEmail(doctor).toLowerCase();
      return (
        doctorLabel.includes(query) ||
        specialization.includes(query) ||
        email.includes(query)
      );
    });
  }, [doctorSearch, doctors]);

  useEffect(() => {
    if (selectedDoctorId) refetchAgenda();
  }, [refetchAgenda, selectedDoctorId]);

  useEffect(() => {
    if (doctorView === "list") return;

    const availableDoctors = doctors.filter((doctor) => !isDoctorOnLeave(doctor));
    if (!availableDoctors.length) return;
    if (
      !selectedDoctorId ||
      !availableDoctors.some(
        (doctor) => String(doctor.id) === String(selectedDoctorId),
      )
    ) {
      setSelectedDoctorId(String(availableDoctors[0].id));
    }
  }, [doctorView, doctors, selectedDoctorId]);

  useEffect(() => {
    if (!availableDays.length) {
      setSelectedDate("");
      return;
    }
    if (
      !selectedDate ||
      !availableDays.some((day) => day.full_date === selectedDate)
    ) {
      setSelectedDate(availableDays[0].full_date);
    }
  }, [availableDays, selectedDate]);

  const selectedDoctor =
    doctors.find((doctor) => String(doctor.id) === String(selectedDoctorId)) ??
    null;
  const selectedDayAgenda =
    agenda.find((day) => day.full_date === selectedDate) ?? null;
  const selectedDoctorName = selectedDoctor
    ? getDoctorLabel(selectedDoctor)
    : "Select a doctor";

  const handleDoctorSelect = (doctorId) => {
    const doctor = doctors.find(
      (candidate) => String(candidate.id) === String(doctorId),
    );
    if (!doctor || isDoctorOnLeave(doctor)) return;

    setSelectedDoctorId(String(doctorId));
    setSelectedSlot("");
    setDoctorView("agenda");
  };

  const handleBackToDoctorList = () => {
    setDoctorView("list");
    setSelectedDoctorId("");
    setSelectedSlot("");
  };

  const handlePatientSelect = (patientId, label) => {
    setSelectedPatientId(String(patientId));
    setPatientSearch(label);
    setIsPatientMenuOpen(false);
  };

  const handleOpenEmergencyModal = () => {
    if (!selectedDoctorId || !selectedDate || !selectedSlot) {
      toast.error("Choose a doctor, date, and available slot first.");
      return;
    }
    setIsEmergencyModalOpen(true);
  };

  const handleEmergencyBook = () => {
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
        const bookedPatient =
          response?.data?.patient_id ?? response?.patient_id ?? "";
        toast.success(
          response?.message ||
            `Emergency booking created${bookedPatient ? ` for patient #${bookedPatient}` : ""}.`,
        );
        setSelectedSlot("");
        setSelectedPatientId("");
        setPatientSearch("");
        setNewPatientName("");
        setNewPatientPhone("");
        setIsEmergencyModalOpen(false);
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
    <div className="grid gap-4">
      {doctorView === "list" ? (
        <section className="space-y-4">
          <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">
                  Doctors
                </p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">
                  Search and select doctor agenda
                </h2>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                <Search size={16} className="ml-4 text-medics-accent" />
                <input
                  value={doctorSearch}
                  onChange={(event) => setDoctorSearch(event.target.value)}
                  placeholder="Search doctors by name or email..."
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark"
                />
              </div>
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
                Total: {filteredDoctors.length}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <table className="min-w-full divide-y divide-medics-light/50">
              <thead className="bg-medics-bg/55">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Specialization</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
                {filteredDoctors.length ? (
                  filteredDoctors.map((doctor) => {
                    const isOnLeave = isDoctorOnLeave(doctor);

                    return (
                      <tr
                        key={doctor.id}
                        onClick={() => handleDoctorSelect(doctor.id)}
                        aria-disabled={isOnLeave}
                        className={`text-sm text-medics-dark transition-colors ${
                          isOnLeave
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer hover:bg-medics-primary/8"
                        }`}
                      >
                        <td className="px-4 py-4">
                          <p className="font-bold">{getDoctorLabel(doctor)}</p>
                          <p className="text-xs text-medics-accent">{getDoctorEmail(doctor)}</p>
                          {isOnLeave ? (
                            <span className="mt-1 inline-flex rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-600">
                              On leave
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 font-semibold">
                          {getDoctorSpecialization(doctor)}
                        </td>
                        <td className="px-4 py-4 font-semibold">
                          {getDoctorScheduleSummary(doctor)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={isOnLeave}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleDoctorSelect(doctor.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark transition-colors hover:bg-medics-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-medics-secondary/10 disabled:hover:text-medics-dark"
                            >
                              <Stethoscope size={14} />
                              {isOnLeave ? "On leave" : "View Agenda"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                      No matching doctors found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          <button
            type="button"
            onClick={handleBackToDoctorList}
            className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-2.5 text-sm font-bold text-medics-dark hover:bg-medics-light/30 transition-colors"
          >
            <ArrowLeft size={16} />
            Back to doctors list
          </button>

          {selectedDoctor && (
            <div className="space-y-6">
              <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">
                      Selected doctor
                    </p>
                    <h3 className="mt-1 text-2xl font-black text-medics-dark">
                      {selectedDoctorName}
                    </h3>
                    <p className="text-sm font-bold text-medics-accent">
                      {getDoctorSpecialization(selectedDoctor)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                      Experience
                    </p>
                    <p className="mt-1 text-lg font-black text-medics-dark">
                      {selectedDoctor.years_of_experience ??
                        selectedDoctor.attributes?.years_of_experience ??
                        0}{" "}
                      yrs
                    </p>
                  </div>
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                      Session price
                    </p>
                    <p className="mt-1 text-lg font-black text-medics-dark">
                      $
                      {Number(
                        selectedDoctor.session_price ??
                          selectedDoctor.attributes?.session_price ??
                          0,
                      ).toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                      License
                    </p>
                    <p className="mt-1 text-lg font-black text-medics-dark">
                      {selectedDoctor.license_number ??
                        selectedDoctor.attributes?.license_number ??
                        "MD-27545"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-6">
                  <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
                    <div className="mb-4 flex items-center gap-2 text-medics-dark">
                      <CalendarDays size={18} className="text-medics-accent" />
                      <h3 className="text-lg font-black">Available days</h3>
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
                            <div className="text-xs font-bold uppercase tracking-[0.16em]">
                              {day.day_name}
                            </div>
                            <div className="mt-1 text-base font-black">
                              {day.day_number} {day.month_name}
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="text-sm font-semibold text-medics-accent">
                          No available days found.
                        </div>
                      )}
                    </div>

                    <div className="mt-6 rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-4">
                      <div className="mb-3 flex items-center gap-2 text-medics-dark">
                        <Clock3 size={18} className="text-medics-accent" />
                        <h4 className="text-base font-black">
                          Available slots
                        </h4>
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
                                className={`rounded-xl border px-3 py-2 text-sm font-bold transition-all ${getSlotButtonClasses(isSelected)}`}
                              >
                                {toDisplayTime(slot)}
                              </button>
                            );
                          })
                        ) : (
                          <div className="text-sm font-semibold text-medics-accent">
                            No slots available for the selected date.
                          </div>
                        )}
                      </div>

                      <div className="mt-5 grid gap-3 lg:grid-cols-2">
                        <div className="rounded-[1.25rem] border border-medics-light/60 bg-medics-bg/20 p-4">
                          <div className="flex items-center gap-2 text-medics-dark">
                            <AlertTriangle
                              size={16}
                              className="text-medics-accent"
                            />
                            <h4 className="text-base font-black">
                              Emergency book
                            </h4>
                          </div>
                          <p className="mt-2 text-xs text-medics-accent">
                            Needs a patient selection or a temporary patient
                            entry.
                          </p>
                          <button
                            type="button"
                            disabled={
                              !selectedDoctorId ||
                              !selectedDate ||
                              !selectedSlot
                            }
                            onClick={handleOpenEmergencyModal}
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <AlertTriangle size={16} />
                            Emergency book
                          </button>
                        </div>

                        <div className="rounded-[1.25rem] border border-medics-light/60 bg-medics-bg/20 p-4">
                          <div className="flex items-center gap-2 text-medics-dark">
                            <Lock size={16} className="text-medics-accent" />
                            <h4 className="text-base font-black">Block slot</h4>
                          </div>
                          <p className="mt-2 text-xs text-medics-accent">
                            No patient is required for this action.
                          </p>
                          <button
                            type="button"
                            disabled={
                              blockSlotMutation.isPending ||
                              !selectedDoctorId ||
                              !selectedDate ||
                              !selectedSlot
                            }
                            onClick={handleBlockSlot}
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-bold text-medics-dark disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Lock size={16} />
                            {blockSlotMutation.isPending
                              ? "Locking..."
                              : "Lock slot"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
                  <div className="mb-3 flex items-center gap-2 text-medics-dark">
                    <CalendarDays size={18} className="text-medics-accent" />
                    <h4 className="text-base font-black">Agenda overview</h4>
                  </div>

                  {agendaLoading ? (
                    <div className="text-sm font-semibold text-medics-accent">
                      Loading agenda...
                    </div>
                  ) : selectedDayAgenda ? (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3 text-sm font-semibold text-medics-dark">
                        <span className="font-black">
                          {selectedDayAgenda.day_name}
                        </span>{" "}
                        · {selectedDayAgenda.month_name}{" "}
                        {selectedDayAgenda.day_number},{" "}
                        {selectedDayAgenda.full_date}
                      </div>

                      {selectedDayAgenda.booked_appointments?.length ? (
                        selectedDayAgenda.booked_appointments.map((booking) => (
                          <div
                            key={booking.appointment_id}
                            className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-sm font-black text-medics-dark">
                                {booking.patient_name}
                              </span>
                              <span className="inline-flex rounded-full border border-medics-secondary/40 bg-medics-secondary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-medics-accent">
                                {booking.status}
                              </span>
                            </div>
                            <div className="mt-2 text-xs font-semibold text-medics-accent">
                              {booking.start_time} - {booking.end_time}
                            </div>
                            <div className="mt-1 text-xs text-medics-accent">
                              {booking.reason}
                            </div>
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
            </div>
          )}
        </div>
      )}

      <EmergencyBookingModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        selectedDate={selectedDate}
        selectedSlot={selectedSlot}
        toDisplayTime={toDisplayTime}
        patientMode={patientMode}
        setPatientMode={setPatientMode}
        patientSearch={patientSearch}
        setPatientSearch={setPatientSearch}
        setSelectedPatientId={setSelectedPatientId}
        isPatientMenuOpen={isPatientMenuOpen}
        setIsPatientMenuOpen={setIsPatientMenuOpen}
        patients={patients}
        getPatientIdentity={getPatientIdentity}
        handlePatientSelect={handlePatientSelect}
        newPatientName={newPatientName}
        setNewPatientName={setNewPatientName}
        newPatientPhone={newPatientPhone}
        setNewPatientPhone={setNewPatientPhone}
        handleEmergencyBook={handleEmergencyBook}
        isPending={emergencyBookMutation.isPending}
      />
    </div>
  );
}