import { ViewTransition } from "react";

/**
 * A whole page, so a move from one to another can fade instead of cut: a
 * project opened from the index rises in, the index it is closed back to
 * settles in from above. Plain loads and every other move change at once.
 */
export default function PageMotion({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-forward": "page-forward", "nav-back": "page-back", default: "none" }}
      exit={{ "nav-forward": "page-forward", "nav-back": "page-back", default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
