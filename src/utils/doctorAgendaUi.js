export function getSlotButtonClasses(isSelected) {
  if (isSelected) {
    return "border-medics-primary bg-medics-primary/10 text-medics-dark shadow-sm shadow-medics-primary/10";
  }

  return "border-medics-light/60 bg-medics-bg/25 text-medics-dark hover:border-medics-secondary hover:bg-medics-bg/35";
}
