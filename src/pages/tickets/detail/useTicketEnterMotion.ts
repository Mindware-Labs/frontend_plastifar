import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { PlfListLocationState } from "../../../lib/enterpriseListReturn";

/** true si se llegó desde el listado empresarial; consume la marca para que recargar no repita la animación. */
export function useTicketEnterMotion(): boolean {
  const location = useLocation();
  const navigate = useNavigate();
  const [enterMotion, setEnterMotion] = useState(false);
  const consumedRef = useRef(false);

  useLayoutEffect(() => {
    if (consumedRef.current) return;
    const state = location.state as PlfListLocationState | null;
    if (state?.plfTicketEnter !== "enterprise-list") return;
    consumedRef.current = true;
    setEnterMotion(true);
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.pathname, location.search, location.state, navigate]);

  return enterMotion;
}
