import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";

export function InvalidTaskId({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-2xl py-6">
      <Alert variant="error">El identificador de la tarea no es válido.</Alert>
      <Button variant="secondary" size="sm" onClick={onBack} className="mt-3">
        Volver al listado
      </Button>
    </div>
  );
}

export function TaskLoadError({ error, onRetry, onBack }: { error: string | null; onRetry: () => void; onBack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-2xl py-6">
      <ErrorRetry className="mb-3" onRetry={onRetry}>
        {error ?? "No se pudo cargar la tarea"}
      </ErrorRetry>
      <Button variant="secondary" size="sm" onClick={onBack}>
        Volver a tareas
      </Button>
    </div>
  );
}
