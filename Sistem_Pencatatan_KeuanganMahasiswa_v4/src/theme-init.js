// Terapkan tema sebelum halaman tampil agar tidak berkedip.
try {
  const preference = localStorage.getItem("theme-pref") || "system";
  const isDark =
    preference === "dark" ||
    (preference === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  document.documentElement.dataset.theme = isDark ? "dark" : "light";
} catch {
  // Tema akan diterapkan oleh script.js setelah komponen dimuat.
}
