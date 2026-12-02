const topicSelect = document.querySelector("#tema");
const projectList = document.querySelector("#projektai");
const statusLine = document.querySelector("#rezultatai");
const cardTemplate = document.querySelector("#kortele");
const numberFormat = new Intl.NumberFormat("lt-LT");

async function showProjects() {
  const response = await fetch("./projektai.json");
  if (!response.ok) {
    throw new Error("Nepavyko gauti projektų sąrašo.");
  }
  const projects = await response.json();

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
    card.querySelector(".description").textContent = project.description;
    card.querySelector(".idea p").textContent = project.idea;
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
