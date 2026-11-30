"use client";

import { useEffect } from "react";

let lockCount = 0;
let originalBodyOverflow = "";
let originalBodyPaddingRight = "";
let originalHtmlOverflow = "";

/**
 * Locks background document scrolling when a modal or dialog is open.
 * Uses reference counting so nested modals (e.g., compression confirmation
 * on top of deliverable upload or service assignment) safely keep background
 * locked until all modals are closed.
 */
export function useModalScrollLock(isOpen: boolean) {
  useEffect(() => {
    if (!isOpen) return;

    if (typeof document !== "undefined") {
      if (lockCount === 0) {
        originalBodyOverflow = document.body.style.overflow;
        originalBodyPaddingRight = document.body.style.paddingRight;
        originalHtmlOverflow = document.documentElement.style.overflow;

        // Prevent layout shift when vertical scrollbar is hidden
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        if (scrollbarWidth > 0) {
          document.body.style.paddingRight = `${scrollbarWidth}px`;
        }

        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
      }
      lockCount++;
    }

    return () => {
      if (typeof document !== "undefined") {
        lockCount = Math.max(0, lockCount - 1);
        if (lockCount === 0) {
          document.body.style.overflow = originalBodyOverflow;
          document.body.style.paddingRight = originalBodyPaddingRight;
          document.documentElement.style.overflow = originalHtmlOverflow;
        }
      }
    };
  }, [isOpen]);
}
