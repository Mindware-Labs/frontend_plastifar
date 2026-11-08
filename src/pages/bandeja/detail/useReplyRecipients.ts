import { useEffect, useRef, useState } from "react";
import type { Draft } from "../../../lib/drafts";
import { COMPOSER_BCC_KEY, COMPOSER_CC_KEY, useComposerFieldMotion } from "../useComposerFieldMotion";

/** Destinatarios del compositor: «Para» al reenviar y las copias CC/CCO, que se abren y cierran animadas. */
export function useReplyRecipients() {
  const [forwardTo, setForwardTo] = useState("");
  const [cc, setCc] = useState("");
  const [ccOpen, setCcOpen] = useState(false);
  const [bcc, setBcc] = useState("");
  const [bccOpen, setBccOpen] = useState(false);
  const toRef = useRef<HTMLInputElement>(null);
  const ccRef = useRef<HTMLInputElement>(null);
  const bccRef = useRef<HTMLInputElement>(null);
  const fieldMotion = useComposerFieldMotion(ccOpen, bccOpen);

  // Al abrir una copia, el cursor va a ella.
  useEffect(() => {
    if (ccOpen) ccRef.current?.focus();
  }, [ccOpen]);

  useEffect(() => {
    if (bccOpen) bccRef.current?.focus();
  }, [bccOpen]);

  /** «Todos»: copia a quienes ya estaban en la conversación. */
  const copyEveryone = (addresses: string[]) => {
    setCcOpen(true);
    setCc(addresses.join(", "));
  };

  const removeCc = () =>
    fieldMotion.requestRemove(COMPOSER_CC_KEY, () => {
      setCcOpen(false);
      setCc("");
    });

  const removeBcc = () =>
    fieldMotion.requestRemove(COMPOSER_BCC_KEY, () => {
      setBccOpen(false);
      setBcc("");
    });

  const restore = (draft: Draft, forward: boolean) => {
    if (draft.cc) {
      setCc(draft.cc);
      setCcOpen(true);
    }
    if (draft.bcc) {
      setBcc(draft.bcc);
      setBccOpen(true);
    }
    if (forward && draft.to) setForwardTo(draft.to);
  };

  const reset = () => {
    setForwardTo("");
    setCc("");
    setCcOpen(false);
    setBcc("");
    setBccOpen(false);
  };

  /** Lleva el foco al campo que falta («to», «cc» o «bcc»); devuelve false si no es de destinatarios. */
  const focusField = (fieldId: string): boolean => {
    const ref = fieldId === "to" ? toRef : fieldId === "cc" ? ccRef : fieldId === "bcc" ? bccRef : null;
    ref?.current?.focus();
    return ref !== null;
  };

  return {
    forwardTo,
    setForwardTo,
    cc,
    setCc,
    ccOpen,
    openCc: () => setCcOpen(true),
    bcc,
    setBcc,
    bccOpen,
    openBcc: () => setBccOpen(true),
    copyEveryone,
    removeCc,
    removeBcc,
    ccPhase: fieldMotion.phaseFor(COMPOSER_CC_KEY),
    bccPhase: fieldMotion.phaseFor(COMPOSER_BCC_KEY),
    inputRefs: { to: toRef, cc: ccRef, bcc: bccRef },
    restore,
    reset,
    focusField,
  };
}
