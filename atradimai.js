const weekSelect = document.querySelector("#savaite");
const topicSelect = document.querySelector("#tema");
const sortSelect = document.querySelector("#rikiavimas");
const nameSearch = document.querySelector("#pavadinimas");
const resetFiltersButton = document.querySelector("#isvalyti-filtrus");
const copyLinkButton = document.querySelector("#kopijuoti-nuoroda");
const copyFeedback = document.querySelector("#kopijavimo-busena");
const projectList = document.querySelector("#projektai");
const statusLine = document.querySelector("#rezultatai");
const cardTemplate = document.querySelector("#kortele");
const editionDate = document.querySelector("#atnaujinta");
const sourceLink = document.querySelector("#saltinis");
const numberFormat = new Intl.NumberFormat("lt-LT");
const dateFormat = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long", timeZone: "UTC" });
const liveSnapshot = "https://raw.githubusercontent.com/DaniellOCode/mano-projektas/trending-data/trending.json";
const weeklySource = "https://github.com/trending?since=weekly";

function weekStart(date) {
  const monday = new Date(date);
  const daysSinceMonday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);
  return monday.toISOString().slice(0, 10);
}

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

function updateLink() {
  const url = new URL(location.href);
  const filters = {
    savaite: weekSelect.value,
    paieska: nameSearch.value,
    tema: topicSelect.value,
    rikiavimas: sortSelect.value === "trending" ? "" : sortSelect.value,
  };
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      url.searchParams.set(key, value);
    } else {
      url.searchParams.delete(key);
    }
  }
  if (url.href !== location.href) {
    history.replaceState(history.state, "", url);
    copyFeedback.textContent = "";
  }
}

async function copyLink() {
  const link = location.href;
  let message = "Nuoroda nukopijuota.";
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    message = "Nuorodos nukopijuoti nepavyko. Nukopijuok ją iš adreso juostos.";
  }
  if (location.href === link) {
    copyFeedback.textContent = message;
  }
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
  updateLink();
}

function showEdition({ date, projects, source }, selectedTopic) {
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
  topicSelect.replaceChildren(new Option("Visos temos", ""), ...topics.map((topic) => new Option(topic, topic)));
  topicSelect.value = topics.includes(selectedTopic) ? selectedTopic : "";
  applyFilter();
}

async function showCatalog() {
  const editions = await loadEditions();
  const byWeek = new Map(editions.map((edition) => [weekStart(edition.date), edition]));
  const weeks = [...byWeek.keys()].sort().reverse();
  const options = weeks.map((week, index) => {
    const label = dateFormat.format(new Date(byWeek.get(week).date));
    return new Option(index === 0 ? `${label} (naujausia)` : label, week);
  });

  const params = new URLSearchParams(location.search);
  const requestedWeek = params.get("savaite");
  const requestedSort = params.get("rikiavimas");
  weekSelect.replaceChildren(...options);
  weekSelect.value = byWeek.has(requestedWeek) ? requestedWeek : weeks[0];
  nameSearch.value = params.get("paieska") ?? "";
  if ([...sortSelect.options].some((option) => option.value === requestedSort)) {
    sortSelect.value = requestedSort;
  }

  const showSelectedEdition = () => showEdition(byWeek.get(weekSelect.value), topicSelect.value);
  weekSelect.addEventListener("change", showSelectedEdition);
  sortSelect.addEventListener("change", showSelectedEdition);
  topicSelect.addEventListener("change", applyFilter);
  nameSearch.addEventListener("input", applyFilter);
  resetFiltersButton.addEventListener("click", () => {
    weekSelect.value = weeks[0];
    nameSearch.value = "";
    topicSelect.value = "";
    sortSelect.value = "trending";
    showSelectedEdition();
  });
  copyLinkButton.addEventListener("click", copyLink);
  weekSelect.disabled = weeks.length < 2;
  topicSelect.disabled = false;
  sortSelect.disabled = false;
  nameSearch.disabled = false;
  showEdition(byWeek.get(weekSelect.value), params.get("tema") ?? "");
  resetFiltersButton.disabled = false;
  copyLinkButton.disabled = false;
}

showCatalog().catch(() => {
  statusLine.textContent = "Nepavyko įkelti projektų. Pabandyk atnaujinti puslapį.";
});
