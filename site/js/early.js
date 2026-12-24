// Runs before the page is drawn, so a chosen setting never flashes.
document.documentElement.classList.add("js");
try {
  const take = document.documentElement.dataset.take;
  if (localStorage.getItem(`setting-${take}`) === "alternate") {
    document.documentElement.dataset.setting = "alternate";
  }
} catch {}
