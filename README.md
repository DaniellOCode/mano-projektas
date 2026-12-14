# GitHub atradimai

Lietuviškas pirmųjų dešimties savaitės „GitHub Trending“ projektų katalogas.

## Savaičių archyvas

Laukelyje **Savaitė** galima pasirinkti ankstesnį dešimtuką. Temų filtras rodo pasirinktos savaitės temas, o datos ir šaltinio nuoroda keičiasi kartu su sąrašu. Pradiniame archyve yra 2026 m. lapkričio 16 ir 23 d. „GitStock“ išsaugoti savaitės reitingai. Kiekvienai kalendorinei savaitei paliekamas naujausias tos savaitės nuskaitymas.

Laukelyje **Projekto pavadinimas** galima įvesti dalį pavadinimo. Paieška rodys pasirinktos savaitės projektus, kurie atitinka ir pasirinktą temą. Įvestas tekstas išlieka keičiant savaitę.

Laukelyje **Rikiavimas** galima pasirinkti „Trending“ tvarką arba išdėstyti rezultatus pagal per savaitę gautas žvaigždutes didėjančia ar mažėjančia tvarka. Kortelėse rodoma projekto vieta savaitės „Trending“ sąraše.

Norėdamas pasidalyti pasirinkta savaite, paieška, tema ir rikiavimu, spustelėk **Kopijuoti nuorodą**. Nuoroda išsaugo savaitę net paskelbus naujesnį dešimtuką.

Mygtukas **Išvalyti filtrus** grąžina naujausią savaitę, tuščią paiešką, visas temas ir „Trending“ tvarką. Adreso juostoje lieka naujausios savaitės nuoroda.

Laukelyje **Kalba** galima pasirinkti lietuvių arba anglų kalbą. Bendrinama nuoroda išsaugo pasirinktą kalbą.

## Savaitinis atnaujinimas

„GitHub Actions“ atnaujina katalogą pirmadieniais 06:17 UTC. Antradieniais tuo pačiu laiku vykdomas atsarginis paleidimas, kuris praleidžia jau paskelbtą savaitę. Darbo eiga paleidžiama ir pasikeitus katalogo šaltiniams šakoje `main`. Atnaujinimą galima paleisti rankiniu būdu skiltyje **Actions → Atnaujinti savaitės GitHub Trending → Run workflow**, pasirinkus `main`.

Darbo eiga išsaugo patikrintą dešimtuką ir savaičių archyvą šakos `trending-data` faile `trending.json`. „GitHub Pages“ svetainės kodą skelbia iš `main`, o puslapis įkelia katalogą iš duomenų šakos. Nepavykus nuskaityti reitingo, ankstesnis failas lieka prieinamas. Jei naršyklė negali įkelti duomenų šakos failo, puslapis rodo pradinę atranką ir pridėtus istorinius sąrašus iš `projektai.json`.

Temos priskiriamos automatiškai pagal saugyklos pavadinimą ir aprašymą. Pradinės atrankos projektams išsaugomi lietuviški aprašymai ir pritaikymo idėjos. Kitų projektų aprašymai rodomi tokie, kokius pateikia „GitHub Trending“.
