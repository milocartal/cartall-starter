import * as React from "react";

const MOBILE_BREAKPOINT = 768;

/**
 * A React hook that detects whether the current viewport is mobile-sized.
 *
 * @remarks
 * This hook uses the `window.matchMedia` API to listen for viewport changes
 * and determines if the current width is below the mobile breakpoint.
 * The initial value is `undefined` until the effect runs on the client side.
 *
 * @returns A boolean indicating whether the viewport is mobile-sized.
 * Returns `false` if the initial value is `undefined` (during SSR or initial render).
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const isMobile = useIsMobile();
 *
 *   return (
 *     <div>
 *       {isMobile ? 'Mobile View' : 'Desktop View'}
 *     </div>
 *   );
 * }
 * ```
 */
export function useIsMobile() {
  const query = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;
  return React.useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}
