const topicSelect = document.querySelector("#tema");
const projectList = document.querySelector("#projektai");
const statusLine = document.querySelector("#rezultatai");
const cardTemplate = document.querySelector("#kortele");
const numberFormat = new Intl.NumberFormat("lt-LT");
const dateFormat = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long", timeZone: "UTC" });
const liveSnapshot = "https://raw.githubusercontent.com/DaniellOCode/mano-projektas/trending-data/trending.json";

async function fetchSnapshot(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) {
    throw new Error("Nepavyko gauti projektų sąrašo.");
  }
  const snapshot = await response.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshot?.date)
      || !Number.isFinite(Date.parse(snapshot.date))
      || !Array.isArray(snapshot.projects)
      || snapshot.projects.length !== 10
      || !snapshot.projects.every((project) => project
        && /^[\w.-]+\/[\w.-]+$/.test(project.repository)
        && typeof project.name === "string"
        && typeof project.topic === "string"
        && Number.isInteger(project.stars))) {
    throw new Error("Projektų sąrašas netinkamo formato.");
  }
  return snapshot;
}

async function showProjects() {
  const { date, projects } = await fetchSnapshot(liveSnapshot).catch(() => {
    document.querySelector("#saltinis").href = "https://gitstock.org/trending/weekly/2026-12-02";
    return fetchSnapshot("./projektai.json");
  });
  const editionDate = document.querySelector("#atnaujinta");
  editionDate.dateTime = date;
  editionDate.textContent = dateFormat.format(new Date(date));
  editionDate.hidden = false;

  const cards = projects.map((project, index) => {
    const card = cardTemplate.content.firstElementChild.cloneNode(true);
    const link = card.querySelector(".project-link");
    link.textContent = project.name;
    link.href = `https://github.com/${project.repository}`;
    card.querySelector(".rank").textContent = `${index + 1} vieta`;
    card.querySelector(".topic").textContent = project.topic;
    const stars = card.querySelector(".stars");
    stars.textContent = `+${numberFormat.format(project.stars)} ★`;
    stars.title = "Naujos žvaigždutės per savaitę";
    card.querySelector(".repo").textContent = project.repository;
    card.querySelector(".description").textContent = project.description || "Saugyklos aprašymas nepateiktas.";
    if (project.idea) {
      card.querySelector(".idea p").textContent = project.idea;
    } else {
      card.querySelector(".idea").remove();
    }
    projectList.append(card);
    return card;
  });

  const topics = [...new Set(projects.map((project) => project.topic))].sort((a, b) => a.localeCompare(b, "lt"));
  for (const topic of topics) {
    topicSelect.add(new Option(topic, topic));
  }

  function applyFilter() {
    let count = 0;
    cards.forEach((card, index) => {
      const shown = !topicSelect.value || projects[index].topic === topicSelect.value;
      card.hidden = !shown;
      if (shown) count += 1;
    });
    statusLine.textContent = `Rodoma ${count} iš ${projects.length} projektų`;
  }

  topicSelect.addEventListener("change", applyFilter);
  topicSelect.disabled = false;
  applyFilter();
}

showProjects().catch(() => {
  statusLine.textContent = "Nepavyko įkelti projektų. Pabandyk atnaujinti puslapį.";
});
