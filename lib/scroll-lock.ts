/**
 * Stops the page behind a dialog from scrolling. The space the scrollbar took is kept as padding, so the page
 * does not jump sideways on desktop when the scrollbar goes away. Returns the function that undoes it.
 */
export function lockPageScroll(): () => void {
  const { style } = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  style.overflow = "hidden";
  if (scrollbar > 0) style.paddingRight = `${scrollbar}px`;
  return () => {
    style.overflow = "";
    style.paddingRight = "";
  };
}
