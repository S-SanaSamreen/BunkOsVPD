import { useEffect } from "react";

export function useReveal(ref: React.RefObject<HTMLElement | null>, className: string, threshold = 0) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add(className);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, className, threshold]);
}
