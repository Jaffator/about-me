// Blog: graf v článku se nakreslí, až najede do okna. Bez JS nebo při omezeném pohybu je rovnou celý.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("js-viz");
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -15% 0px" });
  document.querySelectorAll("[data-in]").forEach((el) => io.observe(el));
})();
