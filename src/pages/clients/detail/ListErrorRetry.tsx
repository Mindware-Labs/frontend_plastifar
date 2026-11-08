import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";

/** Aviso de error de una lista con su botón para volver a pedirla. */
export function ListErrorRetry({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="mb-3 flex items-start gap-3">
      <Alert variant="error">{error}</Alert>
      <Button size="sm" variant="secondary" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  );
}
