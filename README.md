# GitHub atradimai

Lietuviškas pirmųjų dešimties savaitės „GitHub Trending“ projektų katalogas su filtru pagal temą.

## Savaitinis atnaujinimas

„GitHub Actions“ atnaujina katalogą pirmadieniais 06:17 UTC ir pirmą kartą po darbo eigos sujungimo su `main`. Atnaujinimą galima paleisti ir rankiniu būdu skiltyje **Actions → Atnaujinti savaitės GitHub Trending → Run workflow**, pasirinkus `main`.

Darbo eiga išsaugo patikrintą dešimtuką šakos `trending-data` faile `trending.json`. „GitHub Pages“ svetainės kodą toliau skelbia iš `main`, o puslapis perskaito naujausią sąrašą iš duomenų šakos. Nepavykus nuskaityti reitingo, ankstesnis failas lieka prieinamas. Jei naršyklė negali įkelti duomenų šakos failo, puslapis rodo pradinę atranką iš `projektai.json` su jos data.

Temos priskiriamos automatiškai pagal saugyklos pavadinimą ir aprašymą. Pradinės atrankos projektams išsaugomi lietuviški aprašymai ir pritaikymo idėjos. Kitų projektų aprašymai rodomi tokie, kokius pateikia „GitHub Trending“.
