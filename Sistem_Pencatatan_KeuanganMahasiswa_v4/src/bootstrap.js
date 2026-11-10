const partials = [
  { file: "auth.html", target: "#auth-root" },
  { file: "home.html", target: "#view-root" },
  { file: "transactions.html", target: "#view-root" },
  { file: "history.html", target: "#view-root" },
  { file: "accumulation.html", target: "#view-root" },
  { file: "activity.html", target: "#view-root" },
  { file: "report.html", target: "#view-root" },
  { file: "settings.html", target: "#view-root" },
  { file: "navigation.html", target: "#navigation-root" },
  { file: "dialogs.html", target: "#shared-ui-root" }
];

async function fetchPartial({ file }) {
  const response = await fetch(new URL(`./partials/${file}`, import.meta.url));

  if (!response.ok) {
    throw new Error(`Gagal memuat ${file} (HTTP ${response.status}).`);
  }

  return response.text();
}

try {
  const markup = await Promise.all(partials.map(fetchPartial));

  partials.forEach(({ target }, index) => {
    const container = document.querySelector(target);

    if (!container) {
      throw new Error(`Wadah komponen ${target} tidak ditemukan.`);
    }

    container.insertAdjacentHTML("beforeend", markup[index]);
  });

  await import("../script.js");
} catch (error) {
  console.error("Gagal memulai aplikasi.", error);

  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  message.textContent = `Gagal memuat tampilan aplikasi: ${error.message}`;
  document.body.prepend(message);
}
