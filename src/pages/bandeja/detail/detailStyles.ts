/** Acciones de la barra: gris de texto en reposo, tinta sobre relleno al pasar. */
export const TOOL_BUTTON_CLASS =
  "size-7 text-brand-gray transition-colors hover:bg-fill hover:text-ink " +
  "focus-visible:ring-brand-red/20 focus-visible:border-brand-red/30";

export const COMPOSER_OPENER_CLASS =
  "group flex h-9 w-full min-w-0 items-center justify-center gap-2 rounded-lg border border-zinc-200 max-sm:h-11 max-sm:text-[13.5px] " +
  "bg-white px-3.5 text-[12.5px] font-medium text-zinc-700 shadow-2xs outline-none " +
  "transition-all hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.99] " +
  "focus-visible:border-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400/20 cursor-pointer";

/** Chip de adjunto del correo o de un mensaje del hilo. */
export const ATTACHMENT_CHIP_CLASS =
  "group inline-flex items-center gap-1.5 rounded-edge border border-line bg-canvas px-2 py-1 text-[11.5px] text-brand-gray outline-none transition-[background-color,border-color,color] hover:border-brand-red/35 hover:bg-white hover:text-ink";

export const SPOOFING_WARNING =
  "Este correo no pasó la verificación de remitente (SPF/DKIM/DMARC): podría ser una suplantación.";

export const UNVERIFIED_SENDER_WARNING =
  "No se pudo verificar el remitente. Puede deberse al reenvío; confírmalo antes de actuar si pide pagos o datos.";
