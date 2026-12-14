"""Write a complete weekly GitHub Trending snapshot in source order."""

import argparse
import json
import re
from datetime import date, datetime
from html import unescape
from pathlib import Path
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

TRENDING_URL = "https://github.com/trending?since=weekly"
ROW = re.compile(r'<article\b[^>]*\bclass="[^"]*\bBox-row\b[^"]*"[^>]*>(.*?)</article>', re.S)
REPOSITORY = re.compile(r'<h2\b[^>]*>\s*<a\b[^>]*\bhref="/([\w.-]+/[\w.-]+)"', re.A)
STARS = re.compile(r'([0-9][0-9,]*)\s+stars? this week\s*</span>')
DESCRIPTION = re.compile(r'<p\b[^>]*>(.*?)</p>', re.S)

TOPICS = [
    ("Finansai", r"\b(financ\w*|trading|stocks|invest\w*|accounting|budget\w*)\b"),
    ("Dizainas", r"\b(design\w*|typography|figma|illustration|ui kit)\b"),
    ("Tyrimai", r"\b(research\w*|literature review|scientific|search engine)\b"),
    ("Automatizavimas", r"\b(automat\w*|workflows?|personal agents?)\b"),
    ("Programavimas", r"\b(cod(?:e|ing)|developer\w*|software|sdk|api|framework|library|mcp)\b"),
    ("Dirbtinis intelektas", r"\b(ai|llms?|models?|agents?)\b"),
]


def classify(repository, description):
    text = repository.replace("-", " ") + " " + description
    for topic, pattern in TOPICS:
        if re.search(pattern, text, re.I):
            return topic
    return "Kita"


def parse_weekly_page(html, curated):
    rows = ROW.findall(html)[:10]
    if len(rows) != 10:
        raise ValueError(f"Expected 10 Trending rows, got {len(rows)}.")

    projects = []
    seen = set()
    for rank, row in enumerate(rows, start=1):
        repository_match = REPOSITORY.search(row)
        stars_match = STARS.search(row)
        if not repository_match or not stars_match:
            raise ValueError(f"Missing repository or weekly stars in Trending row {rank}.")

        repository = repository_match[1]
        key = repository.lower()
        if key in seen:
            raise ValueError(f"Duplicate repository in Trending: {repository}.")
        seen.add(key)

        paragraph = DESCRIPTION.search(row)
        description = ""
        if paragraph:
            plain_text = unescape(re.sub(r"<[^>]*>", "", paragraph[1]))
            description = " ".join(plain_text.split())
        project = {
            "name": repository.split("/")[1],
            "topic": classify(repository, description),
            "description": description,
        }
        project.update(curated.get(key, {}))
        project.update(repository=repository, stars=int(stars_match[1].replace(",", "")))
        projects.append(project)

    return projects


def merge_editions(*catalogs):
    """Keep the newest complete snapshot for each ISO week."""
    weeks = {}
    for catalog in catalogs:
        for edition in [catalog, *catalog.get("archive", [])]:
            captured = date.fromisoformat(edition["date"])
            projects = edition["projects"]
            if len(projects) != 10 or len({project["repository"].lower() for project in projects}) != 10:
                raise ValueError(f"Incomplete or duplicate projects for {captured}.")

            key = captured.isocalendar()[:2]
            if key not in weeks or edition["date"] >= weeks[key]["date"]:
                weeks[key] = {field: value for field, value in edition.items() if field != "archive"}

    latest, *archive = sorted(weeks.values(), key=lambda edition: edition["date"], reverse=True)
    return {**latest, "archive": archive}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, help="Read a saved GitHub Trending page for a local check.")
    parser.add_argument("--previous", type=Path, help="Path to the last published catalog.")
    parser.add_argument("--skip-current-week", action="store_true", help="Skip a week already published.")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    seed_path = Path(__file__).resolve().parents[1] / "projektai.json"
    seed = json.loads(seed_path.read_text(encoding="utf-8"))
    previous = json.loads(args.previous.read_text(encoding="utf-8")) if args.previous else seed
    today = datetime.now(ZoneInfo("Europe/Vilnius")).date()
    if args.skip_current_week and args.previous:
        published = date.fromisoformat(previous["date"])
        if published.isocalendar()[:2] == today.isocalendar()[:2]:
            print(f"This week's catalog was already published on {published}.")
            return

    curated = {project["repository"].lower(): project for project in seed["projects"]}
    if args.html:
        html = args.html.read_text(encoding="utf-8")
    else:
        request = Request(TRENDING_URL, headers={"User-Agent": "GitHub-atradimai-weekly"})
        with urlopen(request, timeout=30) as response:
            html = response.read().decode("utf-8")

    snapshot = {
        "date": today.isoformat(),
        "projects": parse_weekly_page(html, curated),
    }
    catalog = merge_editions(seed, previous, snapshot)
    args.output.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Collected 10 repositories for {snapshot['date']}; {len(catalog['archive'])} weeks archived.")


if __name__ == "__main__":
    main()
