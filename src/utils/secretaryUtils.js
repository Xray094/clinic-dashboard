export const SECRETARY_DAY_OPTIONS = [
  { value: "sunday", label: "Sun" },
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
];

const DAY_LABEL_BY_VALUE = SECRETARY_DAY_OPTIONS.reduce((lookup, day) => {
  lookup[day.value] = day.label;
  return lookup;
}, {});

export const parseWorkingDays = (workDays) => {
  if (!workDays) {
    return [];
  }

  if (Array.isArray(workDays)) {
    return workDays
      .map((value) => String(value).trim().toLowerCase())
      .filter((value, index, array) => DAY_LABEL_BY_VALUE[value] && array.indexOf(value) === index);
  }

  return String(workDays)
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter((value, index, array) => DAY_LABEL_BY_VALUE[value] && array.indexOf(value) === index);
};

export const serializeWorkingDays = (dayValues) => parseWorkingDays(dayValues).join(",");

export const formatWorkingDaysSummary = (workDays) => {
  const days = parseWorkingDays(workDays);

  if (!days.length) {
    return "-";
  }

  return days.map((day) => DAY_LABEL_BY_VALUE[day]).join(", ");
};

export const normalizeMoney = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};
