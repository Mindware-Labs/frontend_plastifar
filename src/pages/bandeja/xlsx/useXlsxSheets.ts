import { useEffect, useEffectEvent, useState } from "react";
import type { SheetModel } from "./sheetModel";
import type { XlsxWorkerReply } from "./xlsx.worker";

// Un archivo que tarde más que esto en leerse se da por no previsualizable.
const TIMEOUT_MS = 30_000;

/** Descarga el libro y lo lee en un worker; si no se puede, avisa con `onUnavailable`. */
export function useXlsxSheets(url: string, onUnavailable: () => void): SheetModel[] | null {
  const [sheets, setSheets] = useState<SheetModel[] | null>(null);
  const reportUnavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    const abort = new AbortController();
    let worker: Worker | null = null;
    let timer = 0;

    function fail(reason: unknown) {
      if (abort.signal.aborted) return;
      console.error("No se pudo previsualizar la hoja de cálculo.", reason);
      reportUnavailable();
    }

    fetch(url, { signal: abort.signal, referrerPolicy: "no-referrer" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Descarga fallida (${response.status})`);
        const data = await response.arrayBuffer();
        if (abort.signal.aborted) return;

        worker = new Worker(new URL("./xlsx.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = (event: MessageEvent<XlsxWorkerReply>) => {
          window.clearTimeout(timer);
          worker?.terminate();
          if ("error" in event.data) fail(event.data.error);
          else if (event.data.sheets.length === 0) fail("El libro no tiene hojas visibles.");
          else setSheets(event.data.sheets);
        };
        worker.onerror = (event) => {
          window.clearTimeout(timer);
          worker?.terminate();
          fail(event.message);
        };
        timer = window.setTimeout(() => {
          worker?.terminate();
          fail("La lectura tardó demasiado.");
        }, TIMEOUT_MS);
        worker.postMessage(data, [data]);
      })
      .catch(fail);

    return () => {
      abort.abort();
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [url]);

  return sheets;
}
