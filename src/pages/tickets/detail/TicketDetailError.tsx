import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { ticketBackTarget } from "../ticketLegacy";

/** Ficha que no se pudo cargar: volver al listado y el motivo. */
export function TicketDetailError({ message }: { message: string | null }) {
  const navigate = useNavigate();
  const back = ticketBackTarget(useLocation().state);
  return (
    <div className="mx-auto w-full max-w-2xl py-6">
      <Button variant="secondary" size="sm" onClick={() => navigate(back.to)} className="mb-4">
        <ArrowLeft className="h-4 w-4" />
        {back.label}
      </Button>
      <Alert variant="error">{message ?? "El ticket solicitado no existe o no tienes acceso a su departamento."}</Alert>
    </div>
  );
}
