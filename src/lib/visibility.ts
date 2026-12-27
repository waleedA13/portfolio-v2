/** Reports when an element enters or leaves the screen. */
export function watchVisibility(
  element: Element,
  onChange: (visible: boolean) => void,
  options?: IntersectionObserverInit,
): void {
  new IntersectionObserver((entries) => onChange(entries[entries.length - 1].isIntersecting), options).observe(element);
}
