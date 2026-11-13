// Región que un supervisor está viendo (división Guatemala, fase 4). Vive fuera
// de React porque el cliente HTTP la manda en cada petición como X-Region; null
// es la región propia. Se recuerda durante la sesión del navegador.

const STORAGE_KEY = "pf_region_view";
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

let current = read();

export function getViewRegion(): string | null {
  return current;
}

export function setViewRegion(code: string | null): void {
  if (code === current) return;
  current = code;
  try {
    if (code) sessionStorage.setItem(STORAGE_KEY, code);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento solo se pierde al recargar.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeViewRegion(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
