interface ZeroStateInput {
  hasRegisteredForms: boolean;
  draftsCount: number;
  /** La persona eligió ver los formatos oficiales en lugar de sus borradores. */
  landingDismissed: boolean;
  landingExiting: boolean;
}

/** Sin formularios registrados: primero los borradores pendientes y, al descartarlos, la grilla de formatos oficiales. */
export function zeroStateVisibility({ hasRegisteredForms, draftsCount, landingDismissed, landingExiting }: ZeroStateInput) {
  return {
    landing: !hasRegisteredForms && draftsCount > 0 && (!landingDismissed || landingExiting),
    grid: !hasRegisteredForms && (draftsCount === 0 || landingDismissed) && !landingExiting,
  };
}
