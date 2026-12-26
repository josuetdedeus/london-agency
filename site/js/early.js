// Runs before the page is drawn, so a chosen setting never flashes.
document.documentElement.classList.add("js");
// The house diaries open at the season the visitor is in. December counts as winter.
document.documentElement.dataset.season = ["winter", "spring", "summer", "autumn"][Math.floor(((new Date().getMonth() + 1) % 12) / 3)];
try {
  const take = document.documentElement.dataset.take;
  if (localStorage.getItem(`setting-${take}`) === "alternate") {
    document.documentElement.dataset.setting = "alternate";
  }
} catch {}
// The mark opens onto the film once in a visit. Pages without an opening have nothing to open.
try {
  if (location.pathname === "/" && !sessionStorage.getItem("opened") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("intro-on");
    sessionStorage.setItem("opened", "1");
  }
} catch {}
