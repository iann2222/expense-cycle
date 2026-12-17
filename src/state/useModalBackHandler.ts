import { useLayoutEffect, useRef } from "react";

const stack: Array<() => void> = [];

export function handleModalBack() {
  const close = stack.at(-1);
  if (!close) return false;
  close();
  return true;
}

// The page guard owns history. A modal stays registered until it actually
// closes, including when Back opens an unsaved-changes confirmation.
export function useModalBackHandler(open: boolean, onBackClose: () => void) {
  const latest = useRef(onBackClose);
  useLayoutEffect(() => {
    latest.current = onBackClose;
  });
  useLayoutEffect(() => {
    if (!open) return;
    const close = () => latest.current();
    stack.push(close);
    return () => {
      const index = stack.indexOf(close);
      if (index >= 0) stack.splice(index, 1);
    };
  }, [open]);
}
