import { useEffect, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
export function Dialog({
  title,
  children,
  close,
  wide = false,
  className = "",
  ariaModal = false,
}: {
  title: string;
  children: ReactNode;
  close?: () => void;
  wide?: boolean;
  className?: string;
  ariaModal?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    os = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      role={ariaModal ? "dialog" : undefined}
      aria-modal={ariaModal ? true : undefined}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
      className={[wide ? "wide" : "", className].filter(Boolean).join(" ")}
    >
      <motion.section
        initial={os ? false : { opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="dialog-body"
      >
        <header className="dialog-head">
          <h2>{title}</h2>
          {close && (
            <button className="close-btn" aria-label="Tutup" onClick={close}>
              ×
            </button>
          )}
        </header>
        {children}
      </motion.section>
    </dialog>
  );
}
