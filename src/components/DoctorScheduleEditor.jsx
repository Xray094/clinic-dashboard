import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, Save } from "lucide-react";
import { toast } from "react-toastify";
import { useAdminDoctorScheduleQuery, useSaveAdminDoctorScheduleMutation } from "../repos/adminRepo";

const DAY_OPTIONS = [
  { value: "sunday", label: "Sun" },
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
];

const DEFAULT_START_TIME = "08:00";
const DEFAULT_END_TIME = "17:00";
const DEFAULT_SLOT_DURATION = "30";

const createDefaultDayState = () =>
  DAY_OPTIONS.reduce((state, day) => {
    state[day.value] = {
      selected: false,
      startTime: DEFAULT_START_TIME,
      endTime: DEFAULT_END_TIME,
      error: "",
    };

    return state;
  }, {});

const buildDayStateFromSchedules = (schedules = []) => {
  const scheduleMap = schedules.reduce((map, schedule) => {
    map[schedule.day_of_week] = schedule;
    return map;
  }, {});

  return DAY_OPTIONS.reduce((state, day) => {
    const schedule = scheduleMap[day.value];

    state[day.value] = {
      selected: schedule?.status === "active",
      startTime: schedule?.start_time ?? DEFAULT_START_TIME,
      endTime: schedule?.end_time ?? DEFAULT_END_TIME,
      error: "",
    };

    return state;
  }, createDefaultDayState());
};

export default function DoctorScheduleEditor({ doctorId }) {
  const numericDoctorId = Number(doctorId);
  const { data, isLoading } = useAdminDoctorScheduleQuery(numericDoctorId);
  const saveMutation = useSaveAdminDoctorScheduleMutation(numericDoctorId);

  const [slotDuration, setSlotDuration] = useState(DEFAULT_SLOT_DURATION);
  const [dayState, setDayState] = useState(createDefaultDayState());
  const [generalError, setGeneralError] = useState("");
  const [effectiveFromDate, setEffectiveFromDate] = useState("");
  const [hasSavedSnapshot, setHasSavedSnapshot] = useState(false);

  useEffect(() => {
    const attributes = data?.data?.attributes;

    if (!attributes || hasSavedSnapshot) {
      return;
    }

    // Prefer the primary `schedules` payload (now the newest saved agenda). Fallback to older draft/current fields if present.
    const source = attributes.schedules && attributes.schedules.length
      ? { schedules: attributes.schedules, slot_duration: attributes.slot_duration, effective_from_date: attributes.effective_from_date }
      : (attributes.draft_schedules && attributes.draft_schedules.length
        ? { schedules: attributes.draft_schedules, slot_duration: attributes.draft_slot_duration, effective_from_date: attributes.draft_effective_from }
        : { schedules: attributes.current_schedules, slot_duration: attributes.current_slot_duration, effective_from_date: attributes.current_effective_from });

    setSlotDuration(String(source.slot_duration ?? DEFAULT_SLOT_DURATION));
    setDayState(buildDayStateFromSchedules(source.schedules ?? []));
    setEffectiveFromDate(source.effective_from_date ?? "");
    setGeneralError("");
  }, [data]);

  const selectedDays = useMemo(
    () => DAY_OPTIONS.filter((day) => dayState[day.value]?.selected),
    [dayState],
  );

  const doctor = data?.data?.attributes?.doctor ?? null;

  const handleToggleDay = (dayValue) => {
    setDayState((currentState) => ({
      ...currentState,
      [dayValue]: {
        ...currentState[dayValue],
        selected: !currentState[dayValue].selected,
        error: "",
      },
    }));
    setGeneralError("");
  };

  const handleDayTimeChange = (dayValue, field, value) => {
    setDayState((currentState) => ({
      ...currentState,
      [dayValue]: {
        ...currentState[dayValue],
        [field]: value,
        error: "",
      },
    }));
    setGeneralError("");
  };

  const validateSchedule = () => {
    const nextErrors = Object.fromEntries(
      DAY_OPTIONS.map((day) => [day.value, { ...dayState[day.value] }]),
    );
    let hasError = false;

    if (!selectedDays.length) {
      setGeneralError("Select at least one working day.");
      return false;
    }

    if (!slotDuration || Number(slotDuration) < 1) {
      setGeneralError("Slot duration must be at least 1 minute.");
      return false;
    }

    selectedDays.forEach((day) => {
      const entry = dayState[day.value];

      if (entry.endTime <= entry.startTime) {
        nextErrors[day.value] = {
          ...entry,
          error: "End time must be after start time.",
        };
        hasError = true;
        return;
      }

      nextErrors[day.value] = {
        ...entry,
        error: "",
      };
    });

    if (hasError) {
      setDayState(nextErrors);
      setGeneralError("Fix the highlighted day ranges before saving.");
      return false;
    }

    setDayState(nextErrors);
    setGeneralError("");
    return true;
  };

  const handleSave = async () => {
    if (!validateSchedule()) {
      return;
    }

    const payload = {
      slot_duration: Number(slotDuration),
      schedules: selectedDays.map((day) => ({
        day_of_week: day.value,
        start_time: dayState[day.value].startTime,
        end_time: dayState[day.value].endTime,
      })),
    };

    const response = await saveMutation.mutateAsync(payload);
    const savedAttributes = response?.data?.attributes ?? {};

    // Keep the editor on the saved snapshot instead of refetching the still-current effective version.
    setSlotDuration(String(savedAttributes.slot_duration ?? slotDuration));
    setDayState(buildDayStateFromSchedules(savedAttributes.schedules ?? []));
    setEffectiveFromDate(savedAttributes.effective_from_date ?? effectiveFromDate);
    setHasSavedSnapshot(true);
    toast.success("Schedule saved. New availability applies from the next generated day.");
  };

  if (isLoading) {
    return (
      <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-sm font-semibold text-medics-accent">
        Loading schedule editor...
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Working schedule</p>
          <h2 className="mt-1 text-2xl font-black text-medics-dark">
            {doctor?.first_name} {doctor?.last_name}
          </h2>
          <p className="mt-1 text-sm font-medium text-medics-accent">{doctor?.specialization ?? "Doctor schedule editor"}</p>
          {effectiveFromDate ? (
            <p className="mt-1 text-xs font-semibold text-medics-secondary">New version effective from {effectiveFromDate}</p>
          ) : null}
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-xs font-bold text-medics-accent">
          <CalendarDays size={14} />
          {selectedDays.length} active days
        </div>
      </div>

      <div className="rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Working days</p>
            <h3 className="mt-1 text-lg font-black text-medics-dark">Select the days the doctor is available</h3>
          </div>
          <div className="text-sm font-semibold text-medics-accent">Click a day to toggle it on or off.</div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {DAY_OPTIONS.map((day) => {
            const isActive = dayState[day.value]?.selected;

            return (
              <button
                key={day.value}
                type="button"
                onClick={() => handleToggleDay(day.value)}
                className={`rounded-2xl border px-4 py-3 text-sm font-bold transition-all ${isActive ? "border-medics-primary/50 bg-medics-primary/15 text-medics-dark" : "border-medics-light/60 bg-medics-bg/35 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"}`}
              >
                {day.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Slot duration</p>
            <h3 className="mt-1 text-lg font-black text-medics-dark">Apply one duration to all active days</h3>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-xs font-bold text-medics-accent">
            <Clock3 size={14} />
            Minutes per slot
          </div>
        </div>

        <div className="mt-4 max-w-44">
          <label className="block text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
            Duration
            <input
              type="number"
              min="1"
              step="1"
              value={slotDuration}
              onChange={(event) => {
                setSlotDuration(event.target.value);
                setGeneralError("");
              }}
              className="mt-2 w-full rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark outline-none focus:border-medics-secondary"
            />
          </label>
        </div>
      </div>

      {selectedDays.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {selectedDays.map((day) => {
            const entry = dayState[day.value];

            return (
              <article key={day.value} className="rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{day.label}</p>
                    <h4 className="mt-1 text-lg font-black text-medics-dark">Working hours</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleDay(day.value)}
                    className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-xs font-bold text-medics-accent transition-all hover:border-medics-secondary/70 hover:text-medics-dark"
                  >
                    Remove day
                  </button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-medics-dark">
                    Start time
                    <input
                      type="time"
                      value={entry.startTime}
                      onChange={(event) => handleDayTimeChange(day.value, "startTime", event.target.value)}
                      className="mt-2 w-full rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark outline-none focus:border-medics-secondary"
                    />
                  </label>

                  <label className="block text-sm font-semibold text-medics-dark">
                    End time
                    <input
                      type="time"
                      value={entry.endTime}
                      onChange={(event) => handleDayTimeChange(day.value, "endTime", event.target.value)}
                      className="mt-2 w-full rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark outline-none focus:border-medics-secondary"
                    />
                  </label>
                </div>

                {entry.error ? (
                  <p className="mt-3 text-sm font-semibold text-red-500">{entry.error}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/30 px-4 py-6 text-sm font-semibold text-medics-accent">
          No working days selected yet.
        </div>
      )}

      {generalError ? <p className="text-sm font-semibold text-red-500">{generalError}</p> : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-medics-light/40 pt-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={saveMutation.isPending || isLoading}
          className="inline-flex items-center gap-2 rounded-2xl border border-medics-primary/40 bg-medics-primary px-5 py-3 text-sm font-bold text-white transition-all hover:bg-medics-primary/90 disabled:opacity-50"
        >
          <Save size={16} />
          {saveMutation.isPending ? "Saving..." : "Save schedule"}
        </button>
      </div>
    </section>
  );
}