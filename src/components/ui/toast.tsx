"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudioTexts } from "@/i18n/texts";

export type ToastOptions = {
  message: string;
  /** One action, such as Undo; the toast closes once it runs. */
  action?: { label: string; onClick: () => void };
  /**
   * Runs once when the toast goes, however it goes: timed out, dismissed,
   * its action run, closed by its caller or replaced by another toast.
   */
  onClose?: () => void;
};

/** Shows a toast; returns a function that closes it, if it's still shown. */
type ShowToast = (toast: ToastOptions) => () => void;

type Toast = ToastOptions & { id: number };

/** How long a toast stays, in ms, while nothing holds it open. */
export const TOAST_MS = 8000;

const ToastContext = createContext<ShowToast | null>(null);

/**
 * Short confirmations near the bottom of the screen, one at a time, with an
 * optional action. A toast leaves after {@link TOAST_MS}, but never while the
 * pointer or the focus is on it (WCAG 2.2.1), and its action is never the
 * only way to do what it offers. The status region stays mounted, so screen
 * readers announce each toast as it appears. It sits above the phone's
 * sticky footer and, from lg, above the canvas toolbar and an animation's
 * playback bar, so it never covers their controls.
 */
export function Toaster({ children }: { children: ReactNode }) {
  const { dismiss } = useStudioTexts();
  const [toast, setToast] = useState<Toast | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const shown = useRef<Toast | null>(null);
  const nextId = useRef(0);
  // Where focus goes back to once a focused toast closes, instead of
  // falling to the page.
  const returnFocus = useRef<HTMLElement | null>(null);
  const region = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    const current = shown.current;
    if (!current) return;
    shown.current = null;
    if (region.current?.contains(document.activeElement)) {
      const target = returnFocus.current;
      if (target?.isConnected) target.focus();
    }
    setToast(null);
    setHovered(false);
    setFocused(false);
    current.onClose?.();
  }, []);

  const show = useCallback<ShowToast>(
    (options) => {
      const previous = shown.current;
      const next = { ...options, id: ++nextId.current };
      shown.current = next;
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setToast(next);
      // The new toast isn't under the pointer or focused yet.
      setHovered(false);
      setFocused(false);
      previous?.onClose?.();
      return () => {
        if (shown.current === next) close();
      };
    },
    [close],
  );

  const held = hovered || focused;
  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(close, TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, held, close]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        ref={region}
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-32"
      >
        {toast && (
          <div
            key={toast.id}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            onFocus={(event) => {
              // Coming from the page: that's where focus goes back to (the
              // element focused when the toast appeared may be gone).
              const from = event.relatedTarget;
              if (
                from instanceof HTMLElement &&
                !event.currentTarget.contains(from)
              ) {
                returnFocus.current = from;
              }
              setFocused(true);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setFocused(false);
              }
            }}
            className="bg-raised text-fg shadow-panel animate-in fade-in slide-in-from-bottom-2 text-ui pointer-events-auto flex max-w-full items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4"
          >
            <p>{toast.message}</p>
            {toast.action && (
              <Button
                variant="quiet"
                size="sm"
                onClick={() => {
                  toast.action?.onClick();
                  close();
                }}
              >
                {toast.action.label}
              </Button>
            )}
            <button
              type="button"
              aria-label={dismiss}
              onClick={close}
              className="text-fg-muted hover:text-fg-strong hover:bg-hover focus-visible:outline-focus grid size-8 shrink-0 place-items-center rounded-full transition-colors outline-none focus-visible:outline-2"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Shows a toast (replacing the one on screen) and returns a function that
 * closes it, if it's still the one shown.
 */
export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used within a Toaster");
  return show;
}
