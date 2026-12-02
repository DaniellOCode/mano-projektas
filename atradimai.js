const weekSelect = document.querySelector("#savaite");
const topicSelect = document.querySelector("#tema");
const sortSelect = document.querySelector("#rikiavimas");
const nameSearch = document.querySelector("#pavadinimas");
const projectList = document.querySelector("#projektai");
const statusLine = document.querySelector("#rezultatai");
const cardTemplate = document.querySelector("#kortele");
const editionDate = document.querySelector("#atnaujinta");
const sourceLink = document.querySelector("#saltinis");
const numberFormat = new Intl.NumberFormat("lt-LT");
const dateFormat = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long", timeZone: "UTC" });
const liveSnapshot = "https://raw.githubusercontent.com/DaniellOCode/mano-projektas/trending-data/trending.json";
const weeklySource = "https://github.com/trending?since=weekly";

function isEdition(edition) {
  return /^\d{4}-\d{2}-\d{2}$/.test(edition?.date)
    && Number.isFinite(Date.parse(edition.date))
    && Array.isArray(edition.projects)
    && edition.projects.length === 10
    && edition.projects.every((project) => project
      && /^[\w.-]+\/[\w.-]+$/.test(project.repository)
      && typeof project.name === "string"
      && typeof project.topic === "string"
      && Number.isInteger(project.stars));
}

async function fetchSnapshot(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) {
    throw new Error("Nepavyko gauti projektų sąrašo.");
  }
  const snapshot = await response.json();
  if (!isEdition(snapshot)
      || (snapshot.archive !== undefined
        && (!Array.isArray(snapshot.archive) || !snapshot.archive.every(isEdition)))) {
    throw new Error("Projektų sąrašas netinkamo formato.");
  }
  return snapshot;
}

async function loadEditions() {
  const live = await fetchSnapshot(liveSnapshot).catch(() => null);
  if (live?.archive?.length) {
    return [live, ...live.archive];
  }
  if (live) {
    const seed = await fetchSnapshot("./projektai.json").catch(() => null);
    return [live, ...(seed?.archive ?? [])];
  }
  const seed = await fetchSnapshot("./projektai.json");
  return [seed, ...(seed.archive ?? [])];
}

function applyFilter() {
  const topic = topicSelect.value;
  const query = nameSearch.value.trim().normalize().toLowerCase();
  let count = 0;
  for (const card of projectList.children) {
    const matchesTopic = !topic || card.dataset.topic === topic;
    const matchesName = card.dataset.projectName.includes(query);
    card.hidden = !(matchesTopic && matchesName);
    if (!card.hidden) count += 1;
  }
  statusLine.textContent = count
    ? `Rodoma ${count} iš ${projectList.children.length} projektų`
    : "Projektų pagal pasirinktus filtrus nerasta.";
}

function showEdition({ date, projects, source }) {
  editionDate.dateTime = date;
  editionDate.textContent = dateFormat.format(new Date(date));
  editionDate.hidden = false;
  sourceLink.href = source === "gitstock" ? `https://gitstock.org/trending/weekly/${date}` : weeklySource;

  const rankedProjects = projects.map((project, index) => ({ project, rank: index + 1 }));
  if (sortSelect.value !== "trending") {
    const direction = sortSelect.value === "stars-desc" ? -1 : 1;
    rankedProjects.sort((a, b) => direction * (a.project.stars - b.project.stars) || a.rank - b.rank);
  }

  const cards = rankedProjects.map(({ project, rank }) => {
    const card = cardTemplate.content.firstElementChild.cloneNode(true);
    card.dataset.topic = project.topic;
    card.dataset.projectName = project.name.normalize().toLowerCase();
    const link = card.querySelector(".project-link");
    link.textContent = project.name;
    link.href = `https://github.com/${project.repository}`;
    card.querySelector(".rank").textContent = `${rank} vieta`;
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
    return card;
  });
  projectList.replaceChildren(...cards);

  const topics = [...new Set(projects.map((project) => project.topic))].sort((a, b) => a.localeCompare(b, "lt"));
  const selectedTopic = topicSelect.value;
  topicSelect.replaceChildren(new Option("Visos temos", ""), ...topics.map((topic) => new Option(topic, topic)));
  topicSelect.value = topics.includes(selectedTopic) ? selectedTopic : "";
  applyFilter();
}

async function showCatalog() {
  const editions = await loadEditions();
  const byDate = new Map(editions.map((edition) => [edition.date, edition]));
  const dates = [...byDate.keys()].sort().reverse();
  const options = dates.map((date, index) => {
    const label = dateFormat.format(new Date(date));
    return new Option(index === 0 ? `${label} (naujausia)` : label, date);
  });
  weekSelect.replaceChildren(...options);
  weekSelect.value = dates[0];
  const showSelectedEdition = () => showEdition(byDate.get(weekSelect.value));
  weekSelect.addEventListener("change", showSelectedEdition);
  sortSelect.addEventListener("change", showSelectedEdition);
  topicSelect.addEventListener("change", applyFilter);
  nameSearch.addEventListener("input", applyFilter);
  weekSelect.disabled = dates.length < 2;
  topicSelect.disabled = false;
  sortSelect.disabled = false;
  nameSearch.disabled = false;
  showSelectedEdition();
}

showCatalog().catch(() => {
  statusLine.textContent = "Nepavyko įkelti projektų. Pabandyk atnaujinti puslapį.";
});
