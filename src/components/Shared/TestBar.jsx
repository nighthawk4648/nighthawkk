import { createPortal } from "react-dom";

// Shown only in the window the panel opened to test a draft. In the body, so no section can cover it
export default function TestBar() {
  return createPortal(
    <div className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-4 whitespace-nowrap rounded-full bg-fg py-2 pl-5 pr-2 text-sm text-surface shadow-float">
      Test. Only you see this
      <button type="button" onClick={() => window.close()} className="h-9 cursor-pointer rounded-full bg-surface px-4 text-[13px] font-medium text-fg">
        Close the test
      </button>
    </div>,
    document.body,
  );
}
