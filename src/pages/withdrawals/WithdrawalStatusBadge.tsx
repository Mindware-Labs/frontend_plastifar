import { Ban, Check, CheckCircle2, PackageCheck, X } from "lucide-react";
import { chipToneOf, StatusBadge, type StatusStyles } from "../../components/ui/StatusBadge";
import { normalizeWithdrawalStatus } from "../../lib/withdrawals";
import type { WithdrawalStatus } from "../../types/withdrawals";

// Vive en lib para que las exportaciones lo usen sin importar una pagina.
export { normalizeWithdrawalStatus };

const styles: StatusStyles<string> = {
  Registrado: { tone: "neutral", icon: CheckCircle2 },
  Registrada: { tone: "neutral", icon: CheckCircle2 },
  Solicitado: { tone: "neutral", icon: CheckCircle2 },
  Aprobado: { tone: "warn", icon: Check },
  Rechazado: { tone: "red", icon: X },
  Retirado: { tone: "green", icon: PackageCheck },
  Cancelado: { tone: "neutral", icon: Ban },
};

/** Tono del filtro de cabecera de un estado, del mismo mapa que la pastilla. */
export function withdrawalStatusChipTone(status: WithdrawalStatus | string) {
  return chipToneOf(styles, normalizeWithdrawalStatus(status));
}

export function WithdrawalStatusBadge({ status }: { status: WithdrawalStatus | string }) {
  const displayStatus = normalizeWithdrawalStatus(status);
  return <StatusBadge status={displayStatus} styles={styles} />;
}
