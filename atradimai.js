const languageSelect = document.querySelector("#kalba");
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
const liveSnapshot = "https://raw.githubusercontent.com/DaniellOCode/mano-projektas/trending-data/trending.json";
const weeklySource = "https://github.com/trending?since=weekly";
let text;
let numberFormat;
let dateFormat;

function translatePage() {
  const language = languageSelect.value;
  text = messages[language];
  numberFormat = new Intl.NumberFormat(text.locale);
  dateFormat = new Intl.DateTimeFormat(text.locale, { dateStyle: "long", timeZone: "UTC" });
  document.documentElement.lang = language;
  document.title = text.title;
  document.querySelector('meta[name="description"]').content = text.description;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = text[element.dataset.i18n];
  }
}

function topicLabel(topic) {
  return languageSelect.value === "en" ? englishTopics.get(topic) ?? topic : topic;
}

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
    kalba: languageSelect.value === "en" ? "en" : "",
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
  let message = text.copied;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    message = text.copyFailed;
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
    ? text.results(count, projectList.children.length)
    : text.noResults;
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
    card.querySelector(".rank").textContent = text.rank(rank);
    card.querySelector(".topic").textContent = topicLabel(project.topic);
    const stars = card.querySelector(".stars");
    stars.textContent = `+${numberFormat.format(project.stars)} ★`;
    stars.title = text.stars;
    card.querySelector(".repo").textContent = project.repository;
    const english = languageSelect.value === "en" ? englishProjects.get(project.repository.toLowerCase()) : undefined;
    card.querySelector(".description").textContent = english?.[0] || project.description || text.noDescription;
    if (project.idea) {
      card.querySelector(".idea h4").textContent = text.idea;
      card.querySelector(".idea p").textContent = english?.[1] || project.idea;
    } else {
      card.querySelector(".idea").remove();
    }
    return card;
  });
  projectList.replaceChildren(...cards);

  const topics = [...new Set(projects.map((project) => project.topic))];
  topics.sort((a, b) => topicLabel(a).localeCompare(topicLabel(b), text.locale));
  topicSelect.replaceChildren(new Option(text.allTopics, ""), ...topics.map((topic) => new Option(topicLabel(topic), topic)));
  topicSelect.value = topics.includes(selectedTopic) ? selectedTopic : "";
  applyFilter();
}

async function showCatalog() {
  const params = new URLSearchParams(location.search);
  languageSelect.value = params.get("kalba") === "en" ? "en" : "lt";
  translatePage();
  statusLine.textContent = text.loading;
  const editions = await loadEditions();
  const byWeek = new Map(editions.map((edition) => [weekStart(edition.date), edition]));
  const weeks = [...byWeek.keys()].sort().reverse();
  function showWeekOptions(selectedWeek) {
    const options = weeks.map((week, index) => {
      const label = dateFormat.format(new Date(byWeek.get(week).date));
      return new Option(index === 0 ? `${label} (${text.latest})` : label, week);
    });
    weekSelect.replaceChildren(...options);
    weekSelect.value = selectedWeek;
  }

  const requestedWeek = params.get("savaite");
  const requestedSort = params.get("rikiavimas");
  showWeekOptions(byWeek.has(requestedWeek) ? requestedWeek : weeks[0]);
  nameSearch.value = params.get("paieska") ?? "";
  if ([...sortSelect.options].some((option) => option.value === requestedSort)) {
    sortSelect.value = requestedSort;
  }

  const showSelectedEdition = () => showEdition(byWeek.get(weekSelect.value), topicSelect.value);
  languageSelect.addEventListener("change", () => {
    translatePage();
    showWeekOptions(weekSelect.value);
    showSelectedEdition();
  });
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
  languageSelect.disabled = false;
  resetFiltersButton.disabled = false;
  copyLinkButton.disabled = false;
}

showCatalog().catch(() => {
  statusLine.textContent = text.loadFailed;
});
