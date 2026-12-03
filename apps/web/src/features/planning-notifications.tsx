import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { createPortal } from "react-dom";

import { m } from "@gc/i18n/messages";
import { Button } from "@gc/ui";

export function PlanningNotifications({
  children,
  count,
}: {
  children: ReactNode;
  count: number;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const panelId = useId();
  const titleId = useId();
  useEffect(() => {
    setSlot(document.getElementById("planning-notifications-slot"));
    return () => clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  if (!slot) return null;
  return createPortal(
    <div
      ref={container}
      className="pointer-events-none absolute inset-0"
      onPointerEnter={() => clearTimeout(closeTimer.current)}
      onPointerLeave={() => {
        closeTimer.current = setTimeout(() => {
          if (!container.current?.contains(document.activeElement))
            setOpen(false);
        }, 150);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <Button
        ref={trigger}
        size="icon"
        variant="ghost"
        className="pointer-events-auto absolute right-3 top-1 size-8"
        tooltip={m.planning_notifications()}
        aria-label={m.planning_notifications()}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={panelId}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setOpen(true);
        }}
        onClick={() => setOpen(true)}
      >
        <Bell />
        {count > 0 && (
          <span className="bg-primary absolute right-1 top-1 size-2 rounded-full" />
        )}
      </Button>
      <section
        id={panelId}
        role="dialog"
        aria-labelledby={titleId}
        aria-hidden={!open}
        inert={!open}
        className={`bg-background pointer-events-auto absolute inset-x-0 bottom-full z-50 max-h-[60vh] overflow-y-auto rounded-t-xl border-t p-4 shadow-lg transition-[translate,opacity,visibility] duration-200 motion-reduce:transition-none ${open ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible translate-y-2 opacity-0"}`}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            id={titleId}
            className="font-semibold"
          >
            {m.planning_notifications()}
          </h2>
          <Button
            size="icon"
            variant="ghost"
            aria-label={m.planning_notifications_close()}
            onClick={() => {
              setOpen(false);
              trigger.current?.focus();
            }}
          >
            <X />
          </Button>
        </div>
        <div className="space-y-4">{children}</div>
      </section>
    </div>,
    slot
  );
}
