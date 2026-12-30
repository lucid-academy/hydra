# Hydra: ustalenia z rozmów

Kopia bezpieczeństwa ustaleń z rozmów w projekcie Hydra w aplikacji Claude: czat projektu i 29 wątków, od 2026-10-03 do 2026-12-30 (daty według UTC). Spisana 2026-12-30 na prośbę Piotra, żeby nic ważnego nie przepadło. Przyda się też Astrze i każdemu nowemu wątkowi.

- **Źródłem prawdy jest nadal `GAME_DESIGN.md`.** Ten plik niczego w nim nie zmienia. Tam, gdzie rozmowy mówią co innego niż dokument, opisuje to sekcja 6. Takie miejsca rozstrzyga Piotr.
- **Nowsze zastępuje starsze.** Gdy Piotr zmienił zdanie, podaję obie wersje z datami. Obowiązuje późniejsza.
- **Kto zdecydował.** Punkt bez dopisku to decyzja Piotra: wybór na karcie albo jego własne słowa. „Hurtem” znaczy, że Piotr zatwierdził cały plan z polecanymi odpowiedziami. *Roboczo (Claude)* albo *roboczo (koordynator)* to wybór, na którym zbudowano grę, zanim Piotr odpowiedział. Takie wybory są zebrane w sekcji 3 i Piotr może je zmienić.
- `§` wskazuje sekcję `GAME_DESIGN.md`, w której decyzja już jest. **[brak w GD]** oznacza ustalenie z rozmowy, którego `GAME_DESIGN.md` nie zawiera.
- Rozmowy sprzed 2026-10-03 (osobny projekt i praca na serwerze) nie są tu dostępne. Ich wynik jest w `GAME_DESIGN.md`, `docs/HANDOFF.md` i `CLAUDE.md`.
- Repozytorium jest publiczne, więc są tu tylko sprawy gry. Linki do prywatnych stron w aplikacji Claude pominąłem. Dokumenty Claude nazywam tak jak `GAME_DESIGN.md`, np. „Hydra M4: powierzchnia”.

Spis treści:
1. Sposób pracy
2. Decyzje Piotra
3. Wybory robocze (zbudowane, czekają na Piotra)
4. Odrzucone pomysły
5. Otwarte pytania
6. Rozbieżności z `GAME_DESIGN.md` i innymi plikami
7. Narzędzia testowe i strony pomocnicze
8. Źródła

## 1. Sposób pracy

- 2026-10-03: projekt gry i budowa są w jednym projekcie Hydra w aplikacji Claude. Zatwierdzone decyzje trafiają od razu do `GAME_DESIGN.md`, a budowa przychodzi dopiero w swoim etapie (`CLAUDE.md`).
- 2026-10-03: grafika powstaje w GPT, animacje najpierw w kodzie. Plan grafiki zatwierdzony: kąt kamery ok. 45°, potok `npm run art` (`CLAUDE.md`, `docs/HANDOFF.md` 3.2).
- 2026-12-12: osobna wersja v2, żeby podkręcić grafikę bez utraty postępu: gałąź `claude/project-thread-v6w5j1` i podgląd https://lucid-academy.github.io/hydra/v2/. v2 ma własne zapisy w przeglądarce. Nic z v2 nie trafia do main bez decyzji Piotra.
- 2026-12-12: Astra (model GPT w Codex) pracuje na gałęzi `astra-v2` i otwiera PR-y tylko do v2, nigdy do main. Czyta `AGENTS.md`. Od 2026-12-28, *roboczo (koordynator)*: PR-y Astry scala Claude po sprawdzeniu testów, lore i sensu obrazków, a Piotr daje znać, że „Astra skończyła”.
- 2026-12-22: przy podmianie grafiki stary plik idzie do `art/archive/<data>-<powód>/`, nic się nie usuwa (`AGENTS.md`).
- 2026-12-23: oficjalne skille Phasera są w repo (`.claude/skills`, dla Codex `.agents/skills`, odświeżanie `npm run skills`). Nieoficjalnych Claude nie instalował, bo nikt ich nie sprawdza.
- 2026-12-28, karta „Tak, wgraj do v2”: pozycje animowanych efektów na mapie głębin są w danych (`src/data/mapEffects.json`), nie w kodzie (`AGENTS.md`).
- 2026-12-29, stała zgoda Piotra: Claude może sam scalać zmiany do v2, gdy testy przechodzą. Wersja główna (main) wymaga zgody Piotra za każdym razem.
- 2026-12-29: publikacja sprawdza main i v2 naraz (typecheck, testy, build). Gdy któraś wersja nie przejdzie, nic się nie publikuje.
- 2026-12-29: Biblioteka Hydry, prywatna strona Piotra poza grą: lore, mechaniki, ponumerowane grafiki, jego pomysły i poprawki z dziennikiem do przekazania Claude'owi i Astrze. Numery grafik są stałe (`tools/library/art-numbers.json`), więc „#57” w notatce Piotra to zawsze ta sama grafika. Wpisy Piotra w bibliotece to notatki: do gry trafiają dopiero po jego OK. „Sprawdź bibliotekę” znaczy, że Claude czyta te zapisy sam.
- 2026-12-30: projektu nie przenosimy teraz do nowego. Zamiast tego powstał ten plik.

## 2. Decyzje Piotra

### 2.1 Kierunek gry

- 2026-10-04, karta „Kierunek Hydry”: **fabularny roguelite** z pokoleniami, z naciskiem na odkrywanie świata, mini questy, tajemnicę Węża i kilka zakończeń. Bitwy rzadsze, ale ważne. Wiedza o świecie przechodzi na kolejne pokolenia (filar 6) (§1, §4, §6.1, §12).
- 2026-10-04 (jego słowa): gracz ma chcieć odkrywać kolejne biomy i poziomy, bo tam się wzmacnia (lepsze kapliczki, nagrody), ale nie może zapuścić się za daleko, bo musi bronić leża przed ludźmi. Większa mapa nie może być pusta, a lokacje mają być widowiskowe i coś dawać (§1, §9).
- 2026-10-04, karta „Kolejność etapów”: **najpierw mapa**, czyli M2c, M5, M6, M2a, M3, M4, M7 (§15).
- 2026-11-07: bitwy na razie nie są w centrum, ważniejszy jest świat i poruszanie się po nim. Wzory: Songs of Conquest i Heroes (wygląd, mapy), Terraria (eksploracja, biomy), FTL i Tomb Guard (mechaniki roguelike, powtarzalność) (§2). Tego samego dnia etap „Wielki świat”, hurtem (§15).
- 2026-12-22: **główna oś gry to eksploracja i odkrywanie lore.** Bitwy są na drugim planie, a ich model trzeba będzie zmienić, więc nie rozbudowujemy go ponad potrzebę. Gra ma jednak grać aktywnie, a nie tylko „zwiedzać i spać” (§1). 2–3 tryby albo poziomy trudności, np. fabularny z małą ilością walki i agresywny z walką i combosami głów, to pomysł na później (§16).
- 2026-12-29: wchodząc w każdy biom, gracz ma czuć ekscytację, co w nim odkryje. Piotr nazwał to „mega ważnym”, bo w Kopalniach Soli było wtedy prawie nic do roboty (częściowo §9.2).
- 2026-12-30: na powierzchni hydra może szaleć, a im głębiej, tym jest bardziej stonowana (§10.3).
- 2026-12-30, udostępnienie gry (nic do budowania): gdy gra będzie dopracowana, najpierw link dla kilku osób, potem itch.io z informacją o użyciu AI, dalej się zobaczy **[brak w GD]**.

### 2.2 Świat i lore

- 2026-10-04 (jego słowa, §1): Wąż mówi do każdej głowy trochę inaczej, stąd ich niezgoda. Komunikaty są niejasne i oniryczne. Old Mother Toad pomaga je tłumaczyć, ale do niej Wąż od dawna nie mówi. Hushed podtrzymywali rytm i melodię Węża. The Discordant słyszą strzępki pieśni i od kakofonii wariują. Cinderkin przetapiają się między warstwami i zachowują jak rój. Grzybnia jest przewodnikiem po częstotliwościach: daje bliss, ale kakofonia innych wymiarów doprowadza do szaleństwa. Wymiary i istoty z nich pojawiają się bardzo oszczędnie.
- 2026-10-04, karty: kultyści to **mała frakcja** (tylko w podziemiach, bez Alertu i wypraw, głównym wrogiem zostaje Zakon) o nazwie **The Discordant** (§1, §3).
- 2026-10-04: Hushed widać tylko na niewyraźnych grafikach, jak ryciny ze starych ksiąg (§13).
- 2026-10-25, **kierunek ukrytej prawdy** (długa wiadomość Piotra, „żeby nadać kierunek reszcie”). SPOILER: gracz w części 1 dostaje z tego najwyżej strzępy. **[brak w GD, czeka na pytania z sekcji 5.1]**
  - Wąż śpi albo żyje, nikt nie wie. Bardzo rzadko lekko się przesuwa, może wysiaduje jajo. Oplata wnętrze planety i korzysta z jej ciepła. **Sam z siebie nie śpiewa.**
  - W planecie pojawiły się osobliwe grzyby, nie wiadomo skąd. Część doszła do skóry Węża i **stąd wzięła się pieśń**: prawie bez słów, niskie częstotliwości jak ambient, dostrojone do węża.
  - Hushed mieli w sobie więcej z węża niż z człowieka. Usłyszeli pieśń i dostali obsesji, żeby ją wzmacniać i nieść dalej, stąd maszyny zasilane ciepłem planety. Ich zniknięcie to wielka tajemnica: gracz powoli odkrywa, że w ogóle istnieli, jak Dwemerów w Morrowind. Niewielka część przeżyła, bo odmówiła Transcendencji.
  - **Transcendencja (materiał na część 2):** pieśń to sygnał od cywilizacji z innego wymiaru, istot, które żyją w dźwięku. Grzybnia z nimi współpracuje i swoimi związkami dostraja odbiorców. Najbardziej podatni Hushed zostali nauczycielami: oficjalnie czcili Węża, a po cichu przygotowywali przejście, dlatego zostało mało zapisów. Prawie wszyscy przeszli i porzucili niesienie pieśni, bo uznali inne rasy za niegodne. Ocaleni próbowali utrzymać maszyny, ale Cinderkin zniszczyły resztki cywilizacji w poszukiwaniu ciepła.
  - *Roboczo (Claude):* wymiar dźwięku nigdy nie dostaje pełnego wykładu, także w części 2, tylko strzępy i sprzeczne relacje. Własna nazwa Hushed to może „Hushan”.
- 2026-12-22 (odpowiedzi na pytania A–G i wiadomości z wieczoru, §1, §5.1):
  - robale z głębin to Cinderkin. Ciepło to dla nich życie, więc ich ule leżą najbliżej jądra;
  - Hushed luźno jak Dwemerowie. Dla gracza zniknęli nie wiadomo dlaczego, a gra daje tylko wskazówki, czy byli rasą mieszaną. Może kiedyś gracz spotka jednego z nich;
  - kultyści słyszą pieśń i myśli Węża, ale nic nie wiedzą o mocy głosu: **nie używają trąb ani maszyn dźwiękowych i nie budują miast**, bo to domena Hushed;
  - jedni kultyści Węża wyznają, inni tylko się do niego upodabniają i nie wiedzą dlaczego. Dla większości hydra jest abominacją. Ninefold widzą w niej manifestację Węża: część się jej boi, część chce ją czcić (np. nadgorliwy obóz). Poza Ninefold nikt hydry nie czci. Wcześniej tego dnia Piotr napisał „nikt nie czci hydry”, a zaraz potem dopuścił Ninefold;
  - **głowy Węża nigdy nie widać**, także na rycinach. Jego cielsko wypełnia dużą część planety, a kula świata jest umowna;
  - od jądra w górę: jądro owinięte Wężem, ule Cinderkin, miasta Hushed, wyżej wiedza o Hushed, pojedyncze robale i ich ślady;
  - miasta to odległy endgame, bo za szybko odkryta potężna cywilizacja traci mistycyzm (jak w Morrowind). Zejście do miast, a potem do uli, ma być wydarzeniem i przytłaczać ogromem, a gracz i tak odkrywa tylko fragment;
  - pieśń musiała którędyś wychodzić, więc kanały, kaniony, rozpadliny i jaskinie są też na wyższych poziomach, głównie do oglądania;
  - szkice w stylu notatnika da Vinci to strony kodeksu i ekrany odkrycia, nie grafika mapy. Maszyny ze szkiców to dzieło Hushed.
- 2026-12-24: zwykły Cinderkin jest mniejszy od hydry, więc jego otwór w skale nigdy nie jest przejściem. Przejście daje tylko rzadkie zdarzenie, w którym wynurza się **wielki** Cinderkin (§5.1).
- 2026-12-30: urządzenia Hushed działają według prawdziwej akustyki: rogi, lustra wklęsłe, rury i tuby głosowe, dzbany rezonansowe, piasek na drgającej płycie, sklepienia szeptów, harfy wiatrowe, rowki rylca. Mogą być dziwne i trochę magiczne, ale zasada działania ma być wiarygodna na pierwszy rzut oka (`AGENTS.md`) **[brak w GD]**.
- 2026-12-30: więcej „mistycznej fizyki”: budowa fali, także dźwiękowej, i wzory liczb pierwszych. Koordynator zaproponował trzy rzeczy: liczby pierwsze jako podpis pieśni, widoczne fale i miejsca ciszy (tam szaleństwo nie rośnie) oraz spiralę Ulama w mieście Hushed jako rzadkie odkrycie. Piotr: „świetne, tak rozpisz”. Plan z wątku „Rozpisz fizykę pieśni i liczby pierwsze” jest gotowy i czeka na Piotra (5.1, pytanie 12) **[brak w GD]**.

### 2.3 Poziomy i zejście

- 2026-12-22, wariant 1: każdy poziom głębokości to osobna mapa, na którą hydra schodzi w trakcie runu (§5.1).
- 2026-12-22 (A–G, §4, §5.1):
  - leże zostaje na -1;
  - każde pokolenie zaczyna od -1, a pamięć rodu odkrywa znane już przejścia;
  - zejście nie jest dostępne od razu, ale bystry gracz znajdzie skrót;
  - **głębsze mapy mają tę samą skalę co -1** (w razie kłopotów z wydajnością wczytywane osobno);
  - zmiana generatora od Astry zostaje („leże jest ok”): szersze bagno wokół leża, pierwszy biom dalej od niego.
- 2026-12-22, „numery się zgadzają”: powrót wyżej tym samym przejściem; zwykłą drogę na -2 otwiera przetrwany Great Burning, niższe poziomy klucze z questów; skrót Cinder Scar (zwabić Cinderkin czymś gorącym, a rój przetapia skałę w dół); każdy poziom ma główny biom, a biomy zazębiają się między poziomami (Fungal Deeps na -1 i -2, Salt Mines także na -2), ale zostają duże i spójne (§5.1).
- 2026-12-22 wieczorem: rycerzy Zakonu wyrzucić z dolnych poziomów, na dole są kultyści i robale. Walka rzadka: z kultystami częściej, z robalami mało. Zobacz sekcję 6, punkty 1 i 2, bo dokument mówi tu co innego.
- 2026-12-22 wieczorem, plan kultystów od Claude z polecanymi odpowiedziami (Piotr: „ok”, „ok jak wolisz”, „ok”): trzy rodzaje kultystów (One Coil, naśladowcy, Ninefold); bitwy z nimi od razu, na zastępczej grafice, choć model bitwy trzeba będzie zmienić, bo walka nie jest główną osią; Zakon znika poniżej -1; na -1 tylko małe obozy bez patroli, główna siła na -2, a łańcuch zadań w obozie na -2 daje klucz do -3; robale na -3 są pojedyncze i same nie atakują **[brak w GD, §1 ma tu `TODO(design)`]**.
- 2026-12-22: sześć poziomów (-4 kanały pieśni, -5 miasta Hushed, -6 ule). **Zastąpione 2026-12-29 siedmioma.**
- 2026-12-24, „ok A”: żywe głębiny, czyli robale wędrujące po mapie oraz urwiska i kaniony.
- 2026-12-24: małe rozpadliny zostają też na -1; krawędź rozpadliny daje +1 do wzroku; talent do chodzenia po krawędziach (dawny Wall-Crawler) czeka, aż Piotr pogra z rozpadlinami (§5.1).
- 2026-12-29, wizja zejścia do miasta Hushed: ok. -3/-4 pierwsze pojedyncze elementy (rury, tuby, fragmenty mechanizmów), klikalne, a każdy dokłada coś do lore; niżej więcej takich rzeczy i fragmenty budowli, zniszczone albo zasypane; potem fragmenty miasta, budynki bliżej siebie, coś widać z oddali; ostatni poziom Hushed to w całości jedno zniszczone miasto. Gracz ma czuć, że odkrywa ogromną cywilizację, jej budowle i kulturę. Źle było, gdy pięć zaworów stało obok siebie, a budynki leżały bez ładu (§5.1).
- 2026-12-29, karta: **siedem poziomów**: -1 bagno leża i wstęp do The Discordant, -2 kopalnie kultystów, -3 Ash Veins z pierwszymi drobiazgami Hushed, -4 Song Channels z rozbitymi i zasypanymi budynkami, -5 The Hushed Quarters, -6 The Hushed City (cały poziom), -7 ule Cinderkin (§5.1).
- 2026-12-29: teksty w grze podają **nazwy** poziomów, nigdy numery, bo poziomy będą jeszcze przebudowywane (§5.1).

### 2.4 Mapa podziemi, biomy, ruch

- 2026-10-04 (jego słowa, §5.1, §9): pierścienie mogą być, ale umowne i nierówne, a do kolejnych trzeba pokluczyć. Węższe korytarze, a ślepe zaułki zawsze z czymś (zwłoki, kapliczka). W pierścieniu 1 Flooded Caves i Root Tangle z kawałkami Old Crypts i Salt Mines, w pierścieniu 2 dużo więcej Crypts i Mines i już fragmenty Fungal Deeps. Biomy mają zaskakiwać. Przejść między pierścieniami jest niewiele i trzeba je znaleźć, czasem wykonać zadanie albo coś odkryć na powierzchni. Cinderkin mogą otworzyć dodatkowe przejście, ale nie za łatwo na początku. Świat generuje się od nowa jak w Terrarii.
- 2026-10-04, karta „Buduj”: plan M2c z domyślnymi odpowiedziami (§9, §15).
- 2026-10-21: lokacje mniejsze i lepiej wtopione w podziemia; hydra ma się ruszać przy chodzeniu; sterowanie myszą jak w Heroes (pierwszy klik planuje trasę, drugi rusza), obok dotychczasowego **[brak w GD]**.
- 2026-10-23, karta: w losowaniu modyfikatora jest też **zwykły rok** (§9.6).
- 2026-11-07: mapa w skali Heroes, bo eksploracja jest podstawą gry; odkrycie biomu ekscytujące jak w Terrarii; zoom kółkiem albo choć dwa przybliżenia; mutacje wydłużające ruch (§5.1, §5.2, §5.9, §9.2).
- 2026-11-14, karta: zasady biomów, warianty A wszędzie (§9.2).
- 2026-11-16: elementy nie za duże i bez powtórzeń („nie 6 hełmów obok siebie”); elementy nieinteraktywne można łączyć, żeby teren był ciekawszy; odkrycie nowego biomu ma być wydarzeniem, a nie trzy nowe biomy kilka kroków od leża; Fungal Deeps dużo ciemniejsze, światło tylko z grzybów, więcej fioletu; światło ogólnie może za intensywne; ekran odkrycia na pełny ekran, z obrazem krainy (pomysł Piotra) **[poza zasadą odkrycia z §9.2 brak w GD]**.
- 2026-12-22: grafiki na mapie nie mogą być za duże, chaotyczne ani monotonne jak kopiuj-wklej. Generator ma dawać spójność i różnorodność w każdym runie.
- 2026-12-23 (po grze w v2) **[brak w GD poza dębem w §9.2]**:
  - skalę każdej grafiki ustawiać osobno: hełm w leżu był za duży (w końcu zniknął z kopii obrazka leża), trzciny też; kaplica dobra; grzyby i pnie w leżu świetne;
  - łączyć obiekty w sensowne zestawy, bez przesady, i trochę zagęścić;
  - **bez przezroczystości większych obiektów**, mogą zasłaniać hydrę;
  - prąd w wodzie spokojniejszy, naturalny (wyglądał jak autostrada);
  - **na razie bez śladów** hydry; hydra wciąż chodziła za szybko;
  - schody między poziomami stoją przy skale albo większej kolumnie, nie na środku komnaty;
  - obiekty mają się wtapiać w ziemię jak w Songs of Conquest, nie odstawać;
  - Sunken Oak nie może prześwitywać przez ścianę i ma być jaśniejszy, bo zlewał się z tłem;
  - wejście do krainy ma być spektakularne, z ekscytacją i zaskoczeniem, a nie sam pasek.
- 2026-12-29 (po grze w v2): żadnych identycznych układów obok siebie (np. podpory) i za dużych młotków na teksturze; **żadnych torów nigdzie**, bo świat jest umownie średniowieczny (`AGENTS.md`); ekran krainy **przy każdej zmianie biomu** (sekcja 6, punkt 3); spacja używa miejsca, na którym stoi hydra, np. schodów w następnej turze **[brak w GD]**.
- 2026-12-30: sterowanie mapą jak w Heroes: mapę przesuwa się myszą, a hydrę rusza strzałkami i klawiaturą numeryczną **[brak w GD]**.

### 2.5 Powierzchnia, mgła i najazdy

- 2026-11-07: powierzchnia rośnie razem z podziemiami: więcej wsi i obozów, a kapliczek Płomienia dalej 5 (§5.6).
- 2026-12-29, **mgła na powierzchni** (pomysł Piotra): na górze hydra porusza się we mgle, czuje się w niej pewnie i jest niewidoczna, a ogień mgłę rozwiewa. Gracz ma ją rozprzestrzeniać bez nudnego grindu. Bez mgły też może chodzić, ale wolniej i niebezpieczniej. Środowisko ma być dynamiczne, a hydra może wpływać na otoczenie, np. niszczyć drzewa albo zalewać teren (§5.6).
- 2026-12-29, odpowiedź na trzy warianty: głównie **źródła mgły**, do tego **grzyby od dołu** tam, gdzie trudno dojść górą, i **bagno** z długo utrzymanej wilgoci, którym hydra sama wychodzi na powierzchnię bez Passage. Do tego **pogoda**: mgła naturalnie płynie, a wiatr ją przesuwa. Zakon ma rycerzy z prymitywnymi wiatrakami i narzędziami, którzy mgłę rozwiewają (§5.6).
- 2026-12-30: mgła ma ładnie wyglądać, trochę się ruszać i trochę przykrywać hydrę; może minimalnie się rozlewać i zmieniać teren na podmokły (te dwa punkty Piotr napisał ze znakiem zapytania). Po poprawce: mgła dalej nie przykrywała hydry, a ma ją przykrywać. Ropucha ma radzić, że z Mist Breatherem mgła roznosi się szybciej **[brak w GD poza Mist Breatherem w §5.6]**.
- 2026-12-30, karta (wariant 3): **najazdy na wsie, młyny i wieże, pamięć ras i szał, który obniża Fraying** (§5.6, §10.3).
- 2026-12-30: najazd ma dawać poczucie siania zniszczenia, a nie „wchodzisz, klikasz, efekt”. Astra ma narysować kilka wersji zniszczeń, które potem animujemy.
- 2026-12-30, „tak, zrób A, B i C, nie zawsze muszą wystąpić wszystkie”: więcej akcji w samym najeździe. A: uderzenia głowami (kilka kroków, wybór celu i głowy). B: seria szału (kolejny najazd w tej samej turze daje więcej łupu, mocniej ucisza pieśń i oddaje trochę ruchu, a ogień przechodzi na pola wokół ruiny). C: obrona wsi (czasem wieś albo wieża ma straż i najazd zaczyna się krótką bitwą). Najazdy mają się mieszać. C idzie wbrew zasadzie, żeby nie rozbudowywać bitew, ale Piotr ją wybrał (§5.6, „Najazd z akcją”).

### 2.6 Stawka runu

- 2026-12-28 (jego słowa): w łatwej wersji z ograniczonymi walkami brakuje elementu roguelike i ekscytacji, a wydarzenia muszą dawać coś poza lore.
- 2026-12-28: warianty **1 (szaleństwo od pieśni) i 3 (relikty i proroctwo)** (§10.1, §10.2).
- 2026-12-28, „1, tak pasują”: **jeden pasek szaleństwa dla całej hydry** (Fraying) zamiast liczników na głowach. Obsesje siadają na głowach, ale **głowa nigdy nie przepada przez szaleństwo**. Pełny pasek kończy życie hydry (zmienione następnego dnia, niżej). Relikty przepadają z hydrą, a kodeks je pamięta. Niespełnione proroctwo niczego nie odbiera (§10.1, §10.2).
- 2026-12-29: odpoczynek w leżu też obniża pasek. **Pełny pasek najpierw osłabia, a zabija dopiero po kilku turach**, jak stres w Darkest Dungeon. To zastępuje śmierć od razu przy pełnym pasku z 2026-12-28 (§10.1).
- 2026-12-29: znaczki obsesji przy głowach i pełny pasek muszą się same tłumaczyć. Gracz nie może utknąć bez informacji, co się dzieje **[brak w GD]**.

### 2.7 Głowy, bitwy, talenty

- 2026-10-04, „ok”: komplet **9 klas głów** w trzech grupach, combosy, 3 umiejętności i ult na głowę (§6.4, §6.5, §6.9).
- 2026-10-04: głowy są mroczne, bardziej wężowe niż smocze, a humor siedzi w kwestiach, nie w wyglądzie. Tułów ma być potężny i pasować do okładki i głów (§13).
- 2026-10-21: głos Węża w bitwie to krótka kwestia bez pauzy, a pełny dialog z Wężem tylko na mapie (§11).
- 2026-10-23, „Ok” w czacie, które koordynator przyjął jako warianty 1 etapu M2a: z odrostu losuje się każda z 9 klas, odrost trwa 8 s, słabszych nowych głów jeszcze nie ma (§6.3, §6.4, §16).
- 2026-10-23, karta „Buduj z polecanymi”: plan M3, Zakon kontratakuje, hurtem (§4, §5.5, §6.6, §7, §8, §12, §15).
- 2026-12-23, „Biorę 4” (wszystkie cztery polecane odpowiedzi): drzewka **The Flesh** (mutacje jak ewolucja Zergów, za Bones) i **The Song** (spirala wersów z medytacji, za Resonance). Resonance nie jest czwartym zasobem. Bones są także spoza ludzi. Mutacje z eventów to formy drzewka. Pieśń zostaje w rodzie. Dissonance z grzybni jest mocna, ale grozi szaleństwem. Ekran każdego drzewka w jego klimacie (§12.1, §5.2, §6.9, §7, §12).
- 2026-12-23: grafiki drzewek: The Song wokół ciała Węża ze znakami pieśni, The Flesh wokół hydry, łusek i mutacji. Oba trochę w stylu pieczęci z menu, ale wyraźnie różne **[brak w GD]**.
- 2026-12-26 i 2026-12-27: drzewka są chaotyczne i nieczytelne, choć kierunek dobry; mają być bardziej intuicyjne i ładniejsze. 2026-12-28: wzorem są ekrany talentów z WoW: osobna ikona każdego talentu (co do ikon Piotr nie jest pewien), grafika w tle albo obok, połączenia pokazujące ewolucję i mistykę zamiast kresek **[brak w GD]**.

### 2.8 Wydarzenia, dialogi, kodeks, tutorial

- 2026-10-04: dialogi jak w Hadesie, ale nie na cały ekran: 1–4 portrety zależnie od rozmowy. Języki głów krótsze. Mroczny, ale zabawny humor opisów głów się podoba **[1–4 portrety: brak w GD]**.
- 2026-10-04: mini questy to krótkie łańcuchy eventów przypięte do miejsc i postaci (§10).
- 2026-10-21, „pisz dialogi”: treść dialogów pisze Claude. Old Mother Toad mówi, gdy hydra odpoczywa w leżu (§11).
- 2026-10-21, karta „Buduj z propozycjami”: plan M6, pokolenia, hurtem (§9.6, §11, §12).
- 2026-11-16, „1 i 3, szczególnie 3”: polerka mapy i losowe wydarzenia w stylu FTL.
- 2026-12-23: przedmioty i miejsca z grafik mają dawać wydarzenia i nagrody, odwiedzone są oznaczone, a interaktywne mają delikatną poświatę. Potem dwa razy: poświata mniejsza (§5.4).
- 2026-12-23: po pytaniu o menhiry ze znakiem węża znacznik miejsca wydarzenia zdradza jego rodzaj (§5.4).
- 2026-12-28: obraz „Hushed Footnote” (kamienna płyta z wyrytymi ustami w szybie) jest genialny i ten styl warto rozwijać. Karta: **A i C**, czyli ilustrowane wydarzenie otwiera się żywą sceną na cały ekran, a obrazy i strony kodeksu trafiają do Księgi Miejsc. „Tak, przygotuj”: prompty na kolejne kadry (miejsca na mapie, śmierć pokolenia) (§12).
- 2026-12-29: obrazek miejsca zawsze zgadza się z treścią wydarzenia (§5.4).
- 2026-12-29: kodeks „kto jest kim” (nazwa później): rodzaje kultystów i ich podejście, wiedza o Hushed. Prawy przycisk na obiekcie pokazuje opis, a wiedza buduje się po kawałku (np. na -3 pierwszy fragment Hushed). Ta interakcja służy tylko lore **[brak w GD]**.
- 2026-12-30: tutorial w czasie gry, zaczynając od większej karty z zasobami i interfejsem. Ma być **wolny i wizualny, jedna rzecz naraz**: np. pełna strona z obrazkami trzech zasobów, które po Next lądują na górnym pasku, potem głowy, Alert i szaleństwo **[brak w GD]**.

### 2.9 Interfejs

Wszystko z 2026-12-23, po grze w v2, chyba że podano inną datę **[brak w GD]**.
- Przycisk „kontynuuj zaznaczony ruch”. Pasek akcji z motywem hydry, Węża, mgły, grzybów i bagna: kontynuuj, czekaj, koniec tury, medytacja i dwa przyciski od Claude (zrobione Lair i Find).
- Okrągły interfejs w stylu starożytnej pieczęci, w klimacie Ameryki Południowej.
- End Turn na środku z małą klepsydrą, reszta przycisków w zwartym kole wokół (luźno jak w Heroes VII). Pierścień z klepsydrą cały, z grzybami i mgłą po drugiej stronie, a całe koło mniejsze.
- Licznik głów to kłąb wszystkich głów jak na obrazku Piotra: posiadane w pełnym kolorze, brakujące przyćmione, bez kolorowych strzałek. Kliknięcie otwiera stronę głowy: duża głowa, mocne i słabe strony, combo, stan i coś jeszcze, humor dozwolony, strona w stylu danej głowy.
- Menu, górny pasek, zasoby i pasek Alertu w stylu grafik Astry, z nowymi ikonkami. Minimapa w ramce, okrągła.
- Gra ma wypełniać cały ekran (pełny ekran). Nieaktywne przyciski szare, ale **nie przezroczyste**. Ekran startowy w stylu menu.
- Grupa głów ok. 2/3 wysokości od dołu ekranu, aktywne większe, nieaktywne mniejsze. To nowsze niż wcześniejsze „głowy wyżej”.
- Ładniejsze dźwięki przycisków.
- 2026-12-29: spacja używa miejsca. 2026-12-30: sterowanie jak w Heroes (2.4).

### 2.10 Grafika i dźwięk

- 2026-10-03, karta: nowa, przygaszona tekstura soli w Salt Mines.
- 2026-10-04: wzorem stylu jest okładka gry (key art Piotra) i Hades (§13).
- 2026-10-04, karty: **malowane portrety** w dialogach, wbrew polecanym pixelowym, i to dla **wszystkich** postaci w dialogach. Portret jest wzorem pixelowej głowy do bitwy (§13).
- 2026-10-04, karta: hydra w **brązie z okładki**, a świat zostaje zimny (§13).
- 2026-10-05, karta: **HD**, czyli pixel art ostry w rozdzielczości ekranu (§13, §15). Od 2026-10-21 HD jest jedynym trybem.
- 2026-10-06, karta: krój **„Księga”** (IM Fell English SC, Alegreya, Alegreya Sans). Czcionki na licencji OFL są wyjątkiem od zasady CC0 (§13, `CLAUDE.md`).
- 2026-10-06, karta: **bez palety**. Kolory grafik zostają takie, jak narysował GPT, a do palety wracamy po wszystkich głowach i Zakonie (§13).
- 2026-10-06, „ok” bez uwag do próbnej partii (tułów, Biter, Man-at-Arms, hydra na mapie, oddział Zakonu). Dalej prompty na resztę głów i Zakonu.
- 2026-11-07: grafika bliżej Songs of Conquest. Piotr może zrobić dużo więcej grafik terenu i miejsc (§13).
- 2026-11-16: muzyka prosta, ale mroczniejsza, może osobna dla każdego biomu, może kiedyś z innego narzędzia; „spróbuj muzykę do Fungal Deeps”. 2026-12-23: muzyka tam, gdzie Claude czuje się na siłach **[brak w GD; §16 M7 E to dalej wybór roboczy]**.
- 2026-12-12: grafika v2 z mocniejszym modelem GPT (Astra), w osobnym podglądzie.
- 2026-12-23: na animowanej okładce jedna głowa miała dwie szyje, więc poprawka. Hydra to szyje z jednego tułowia.
- 2026-12-24: na -4 ciemniejsze błoto, mniej niebieska woda, większe rośliny i drobne dekoracje.
- 2026-12-24: Piotr poprosił o prompty trzech paczek dla Astry w jednym miejscu: ruch na mapie (chód hydry i robala, robal wynurzający się ze skały, życie obozów kultystów), ilustracje wydarzeń ze stronami kodeksu oraz poziom 0 (powierzchnia i zamek od nowa). Głowy do bitwy i figury Zakonu Claude pominął, bo model bitwy się zmieni.
- 2026-12-26: namalowana para obok animowanej zgrzyta, a pary jest za dużo. Para może lecieć z rur, ale **z tub Hushed leci pieśń, nie para** **[brak w GD]**.
- 2026-12-28 i 2026-12-29 (Piotr: „ważne”): grafiki mają mieć sens fizyczny. Żadnych rzędów bezużytecznych przedmiotów (kamertony), zakrwawiona strzała nie odbija się od łusek, mało ludzkich ust (w grze jest mało ludzi), a hydra to kilka głów na jednym tułowiu, nie smok ani kilka wężowych ciał (`AGENTS.md`) **[brak w GD §13]**.
- 2026-12-29, „tak, białe”: jaja hydry są blade wszędzie; kuchenny kran w „Cold Machine” zamienić na zawór (`AGENTS.md`).
- 2026-12-30: wzory stylu budowli Hushed z Biblioteki: grafiki #236, #92, #93, #101, #105, #143, #146, #162, #164. Wzory klimatu: #6, #12, #14, #15, #16 (ulubiony), #17. Do ruin w mieście potrzebne wersje zniszczone i zasypane.

## 3. Wybory robocze (zbudowane, czekają na Piotra)

Na tym zbudowano grę, zanim Piotr odpowiedział. Liczby leżą w `src/data/`, zwykle z dopiskiem `TODO(design)`. Piotr może wszystko zmienić.

- **M4 (powierzchnia):** pytania C, D i E (§16) oraz dwa z budowy: zamek i płonące kapliczki widać z daleka; Exposed nie zabija, hydra spada najwyżej do 1 HP. A i B zastąpiła mgła z 2026-12-29, a F najazdy z 2026-12-30.
- **M7 (szturm i finał):** pytania A–E (§16), z jedną zmianą w C: Wieczny Płomień gasi tułów hydry położony obok niego, który parzy się przy tym (`castle.json`).
- **M2c i M5:** teksty miejsc, progów, ech i eventów, 45 dialogów, akcje miejsc i błogosławieństwa kapliczek Węża (`docs/HANDOFF.md` 3.3).
- **Wydarzenia w stylu FTL:** wielostopniowe, nagrody z zakresu, tropy prowadzące do nowych miejsc.
- **Teren:** tarasy tylko na próbę, domyślnie wyłączone (`?terraces=1`). Gęstość scenerii ok. 30% gołej ziemi (koordynator przyjął 40%, potem Piotr chciał trochę gęściej).
- **Nazwy robocze:** angielskie nazwy nowych biomów (np. Discordant Workings, Ash Veins, Song Channels, Hushed Ruins, Hive Cathedrals), nazwy poziomów, imiona kultystów na portretach (Brother Aldous, Sister Maud, Warden Thessaly), nazwa „Codex”, rycerze z miechami „Bellows Brothers”.
- **Herb Zakonu:** złoty płomień zamiast lwa z okładki (Claude: „jeśli wolisz lwa, zmienię”).
- **Grzybnia:** pięć dopisków Claude w §1, oznaczonych jako dopiski Claude.
- **Talenty:** uproszczenia przy budowie (Wall-Crawler zastąpiony Coiled Spring, Lullaby, The Serpent Answers pokazuje schody w dół, Grafting bez wyboru klasy), ceny (Bones 8/16/28, Resonance 3/5/8/12), nazwy i opisy (`talents.json`).
- **Wait i Meditate:** przyciski wymyślił Piotr, a zasady Claude. Działają tylko przed ruchem i kończą turę. Wait chowa hydrę w błocie, Meditate daje pewną kwestię Węża i podwójne leczenie, potem 5 tur przerwy.
- **Teksty Claude do poprawki:** strony głów (`headPages.json`), ciekawostki (`curios.json`), kodeks (`codex.json`), Księga Miejsc (które wydarzenie daje którą stronę, tytuły i podpisy, `eventScenes.json`), tutorial (`tutorial.json`), 25 i 23 nowe wydarzenia w głębinach, wydarzenia najazdów (`deeds.json`).
- **Kodeks (koordynator):** jedna księga z zakładkami (Who's Who, Lands, Things, Scenes, Pages), otwierana w trakcie runu, kwestia głowy przy pierwszym oglądaniu, klawisz K. Księga Miejsc stała się jej dwiema ostatnimi zakładkami.
- **Hushed na górze:** na -1 i -2 nigdzie nie pada nazwa „Hushed”, pierwsze ślady są od -3 (Claude i koordynator, z wizji Piotra o powolnym odkrywaniu).
- **Znaczniki wydarzeń:** sześć rodzajów (ludzie, znalezisko, znak, dzika natura, coś starego, ciepło z głębi).
- **Tutorial (koordynator):** głos to zwykła instrukcja i jedno zdanie Old Mother Toad; przewodnik w 10 krokach i 13 jednorazowych podpowiedzi.
- **Szaleństwo, relikty, proroctwo:** progi Fraying 5/10/15, 6 obsesji, 9 reliktów w 3 zestawach, najwyżej 4 naraz. „Lost in the Song” to −2 ruchu i −1 wzroku, śmierć po 4 turach z pełnym paskiem, leże zdejmuje 4 na turę. Pełny pasek działa tak samo w każdej grze, jednym ustawieniem w `madness.json` (koordynator).
- **Cinderkin:** zwykły przebija ścianę z szansą 8% na turę, wielki 2%, a jego tunel najwyżej raz na poziom (`depths.json`).
- **Mgła:** wszystkie liczby z §5.6 (2× ruchu poza mgłą, Zakon widzi hydrę z 3 heksów, pięć rodzajów i 10 źródeł, bagno po 8 turach, zarodniki, wiatr 35%, Bellows Brothers ruszają po 6 turach). Gdy hydrze brak Moisture, zawsze może pełznąć 1 heks na turę, żeby nie utknęła (koordynator).
- **Najazdy:** −2 Fraying za wieś, progi pamięci ras, przydomki, patrol Zakonu po najeździe, wagi losowania, który najazd ma kroki albo straż (`deeds.json`). Jeńców nie ma.
- **Miasto Hushed:** trzy plany (Spoked City, Canals, Long Streets) zbudowane decyzją koordynatora. W grze losuje się jeden (`?depth=6&city=…`).
- **Klawiatura:** ↑/8 i ↓/2 prowadzą zygzakiem po skosach, bo heks pointy-top nie ma sąsiada w pionie (Claude).
- **Dźwięk:** 12 utworów zapisanych nutami, w każdym wraca motyw pieśni Węża (Claude ich nie słyszy). Dźwięki przycisków z kamienia i brązu.
- **Technika:** Phaser 4.3.0 (koordynator; `CLAUDE.md` każe brać najnowsze 4.x). Biblioteka nie jest skopiowana w całości na GitHub, tylko ma krótki adres, bo pełna kopia nie zapisywałaby wpisów Piotra i pokazałaby je publicznie (koordynator).

## 4. Odrzucone pomysły

Z powodem, jeśli Piotr go podał. „Nie wybrane” znaczy, że Piotr wybrał inną opcję, nie odrzucając tej wprost.

- 2026-10-04, nazwy kultystów „The Unquiet” (polecana) i „The Choirless”: nie wybrane, jest The Discordant.
- 2026-10-04, kierunek „Pełne RPG” (jedna hydra, ręcznie robiony świat, bez pokoleń) i „Jak w planie” (bitwy, cienka fabuła): nie wybrane. Claude odradzał pełne RPG i „bitwy przy okazji”.
- 2026-10-04, kolejność „Najpierw opowieść” (polecana) i „Najpierw głowy”: nie wybrane, najpierw mapa.
- 2026-10-04, kultyści „Bez walk” albo „Pełna frakcja”: nie wybrane, jest mała frakcja.
- 2026-10-04, grzybnia jako „Pamięć świata” (polecana), „Drugie ucho” albo „Lek na kakofonię”: Piotr opisał ją po swojemu.
- 2026-10-04, pixelowe portrety w dialogach (polecane przez Claude): są malowane.
- 2026-10-04, hydra zimna jak podziemia albo brąz z patyną: jest brąz z okładki.
- 2026-10-04, mapa „Większa płaska” albo „Warstwy od razu”: są pierścienie, ale nierówne.
- 2026-10-06, kroje Piksel, Gotyk i systemowe: jest „Księga”.
- 2026-10-06, paleta z okładki albo z okładki i gry. Powód (§13): paleta okładki zabierała podziemiom turkus i fiolet, a rycerzom czerwone płaszcze, a pełniejsza zdejmowała z głów kolory klas.
- 2026-10-23, warianty 2 w M2a (sześć klas od startu, odrost 6 s, od razu słabsze nowe głowy): na razie nie.
- 2026-12-22, mapy głębszych poziomów o połowę mniejsze. Powód: skala zostaje taka sama, w razie potrzeby poziomy wczytują się osobno.
- 2026-12-22, Zakon na niższych poziomach: rycerze tylko na -1.
- 2026-12-22, kultyści z trąbami i maszynami dźwiękowymi albo budujący miasta. Powód: nic nie wiedzą o głosie, to domena Hushed. Siedem grafik z tym błędem leży w `art/archive/2026-12-22-lore/`.
- 2026-12-22, ktokolwiek poza Ninefold czci hydrę.
- 2026-12-22, głowa Węża na rycinach i mapach.
- 2026-12-23, przezroczystość większych obiektów (mają móc zasłaniać hydrę), ślady hydry (na razie), kolorowe strzałki w liczniku głów, przezroczyste nieaktywne przyciski (mają być szare).
- 2026-12-23, za duży hełm w leżu. Piotr: zmniejszyć albo usunąć, więc zniknął z kopii obrazka leża.
- 2026-12-24, otwór po zwykłym Cinderkinie jako przejście. Powód: zwykły Cinderkin jest mniejszy od hydry.
- 2026-12-26, namalowana para obok animowanej i para z tub Hushed. Powód: tuby niosą pieśń.
- 2026-12-28, wariant 2 stawki (głód i powrót z wyprawy): nie wybrany. Claude ostrzegał, że pilnowanie jedzenia męczyło wielu graczy Sunless Sea.
- 2026-12-28, osobny licznik szaleństwa dla każdej z dziewięciu głów. Powód: przytłoczy gracza.
- 2026-12-28, utrata głowy przez szaleństwo. Powód: niektóre głowy otwierają questy i eventy, jak rasy w FTL.
- 2026-12-28, jedna głowa-słuchacz zamiast paska (wariant 2): nie wybrany.
- 2026-12-28, wariant B przy artach lokacji (drugi kadr po wyborze): nie wybrany.
- 2026-12-28 i 2026-12-29, grafiki bez sensu fizycznego: rzędy kamertonów, zakrwawiona strzała odbita od łusek, wiele ludzkich ust, hydra jak smok albo kilka wężowych ciał. Claude znalazł jeszcze ludzkie ucho, rogi, krzyż na kokonie i róg u kultystów (`AGENTS.md`).
- 2026-12-29, śmierć od razu przy pełnym pasku szaleństwa: zastąpiona osłabieniem i śmiercią po kilku turach.
- 2026-12-29, zielone jaja i kuchenny kran.
- 2026-12-29, tory w kopalniach i gdziekolwiek. Powód: świat jest umownie średniowieczny.
- 2026-12-29, numery poziomów w tekstach gry. Powód: poziomy będą jeszcze przebudowywane.
- 2026-12-29, sześć poziomów z miastem Hushed na -5 i przedmieściami na jego brzegu: nie wybrane, jest siedem poziomów.
- 2026-12-30, najazd jako jedno kliknięcie z gotowym efektem. Powód: gracz ma czuć, że sieje zniszczenie.
- 2026-12-30, najazdy bez pamięci ras (wariant 1) albo bez szału (wariant 2): nie wybrane.

## 5. Otwarte pytania

Sprawdzone z późniejszymi rozmowami 2026-12-30. Pytania już spisane w §16 i w `TODO(design)` tylko wskazuję.

### 5.1 Lore

1. **Kto mówi do głów**, skoro Wąż sam nie śpiewa (2026-10-25)? Claude polecał: pieśń nie ma słów, a głowy same dokładają słowa. Inne opcje: Wąż naprawdę śni na głos, osobno od pieśni, albo mówią istoty z dźwięku przebrane za Węża. 2026-12-22 Piotr napisał, że kultyści słyszą „myśli Węża”, ale wprost tego nie rozstrzygnął.
2. Czy Hushed sami nazywali się Hushan, a „the Hushed” to nazwa z zewnątrz (w grze zostaje the Hushed)?
3. Dlaczego hydra słyszy pieśń dopiero teraz? Propozycja Claude: niedawno ostygła ostatnia maszyna Hushed i pieśń wróciła do surowej, wężowej częstotliwości.
4. Ocaleni Hushed: gracz trafia na nich pod koniec części 1 (np. ocalały z mini questem) czy dopiero w części 2? 2026-12-22 Piotr napisał tylko „może kiedyś jakiegoś spotkamy” (§1, `TODO(design)`).
5. Czy pieśń przestała docierać do Ropuchy, bo nie jest wężowata i słyszała ją tylko dzięki maszynom Hushed? Czy zostawić to w całkowitej tajemnicy?
6. Jak wpisać kierunek z 2026-10-25 do §1 (sekcja 6, punkt 4). Szkic nowego §1 w dwóch warstwach, dla gracza i ukrytej prawdy, jest w dokumencie Claude „Hydra: lore podziemnych frakcji” i czeka na odpowiedzi 1–5.
7. Które z pięciu dopisków Claude do grzybni skreślić? Pytanie z 2026-10-04 bez odpowiedzi.
8. Odpowiedzi na tajemnice z §1 i zakończenia gry (§16).
9. Czy Cinderkin walczą w bitwach (§1; sekcja 6, punkt 2).
10. Kultyści pomagający rozprzestrzeniać mgłę na powierzchni (pomysł Piotra z 2026-12-29). Wymaga zmiany §1, bo kultyści są tylko w podziemiach.
11. Herb Zakonu: złoty płomień czy lew z okładki?
12. Fizyka pieśni (plan z 2026-12-30: 11 wydarzeń, w tym miejsca ciszy i rzadki Plac Liczenia ze spiralą w mieście, oraz 12 promptów dla Astry): czy budować i co wyrzucić. Na karcie: skąd w pieśni biorą się liczby pierwsze. Opcje: obie warstwy (polecane przez Claude), tylko inżynieria Hushed albo pieśń jako sygnał z innego wymiaru, co wymaga zmiany §1. Do tego: czy miejsca ciszy mają szaleństwo także obniżać, a nie tylko zatrzymywać.

### 5.2 Poziomy i miasto Hushed

- Klucze z questów do poziomów od -3 w dół, ile poziomów przeskakuje Cinder Scar i co jest „gorące” (§5.1, §16).
- Angielskie nazwy nowych biomów i nazwy poziomów (§5.1).
- Jak powstaje mapa miasta (ręczne plany czy generator), które z trzech planów zostają i czy dorobić czwarty i piąty. Edytor miast jest gotowy, ale Piotr nie przysłał jeszcze pliku ze swoim stylem.
- Szansa na wielkiego Cinderkina i liczba jego tuneli na poziom (§5.1).
- Astra wyczyściła ściany Old Crypts, Fungal Deeps i Hushed Ruins: zniknęły nisze z kośćmi, grzyby i tuba. Przywrócić którąś?
- Czy 23 wydarzenia na -4…-7 budzą ciekawość i nie zdradzają za wcześnie.
- Talent „The Hushed Measure” ma w nazwie „Hushed”, a ta nazwa ma się pojawiać dopiero od -3.
- Talent do chodzenia po krawędziach (dawny Wall-Crawler), po graniu z rozpadlinami.

### 5.3 Mapa, ruch, interfejs

- Cel balansu z §8 (40–80 znanych heksów przed pierwszą wyprawą) nie pasuje do dużej mapy, bo bot zna wtedy ok. 250 heksów. Zmienić cel czy tempo Zakonu? Na dużej mapie pierwsza wyprawa rusza ok. 43. tury, a Great Burning przychodzi ok. 76.
- Gęstość scenerii (ok. 30% gołej ziemi), tarasy (próba), tempo chodu (500 ms na heks), ślady kiedyś później.
- Czy krótki ekran krainy przy każdej zmianie biomu nie męczy przy częstym przechodzeniu granicy.
- Czy przesuwanie mapy przy krawędzi ekranu nie przeszkadza przy przyciskach górnego paska.
- Czy rozciągać układ na ekrany szersze niż 16:9 (dziś czarne pasy).
- Ruch ułamkowy w korytarzach (np. 6,5/8): zostawić czy zaokrąglać?
- Zasady Wait i Meditate: zatwierdzić i dopisać do `GAME_DESIGN.md`?

### 5.4 Powierzchnia, mgła, najazdy

- M4: pytania C, D i E (§16), czy zamek i kapliczki widać z daleka, czy Exposed może zabić. Ile kapliczek trzeba zgasić (§16).
- M7: pytania A–E (§16) i zmiana w C. Czy przerwana bitwa liczy się jak ucieczka albo przegrana (dziś wyjście do tytułu pozwala ją powtórzyć).
- Mgła: czy budzenie źródła cieszy, tempo bez mgły, wiatr, grzybowe kominy, liczby Bellows Brothers, gęstość mgły (§5.6).
- Najazdy: czy −2 Fraying za wieś to dobra nagroda; tempo i siła efektów; tekst młyna „The sails lie in the field”, choć młyn jest wodny (propozycja: „The wheel lies in the stream”); jeńcy; zakończenia a pamięć ras; progi i przydomki (§10.3).

### 5.5 Stawka runu, głowy, bitwy

- Fraying: progi, lista obsesji, ile naraz, osłabienie, czy 4 tury wystarczą na powrót z głębin, ile zdejmuje leże (§10.1).
- Relikty i proroctwa: ile naraz, lista, zestawy, jak gracz rozpoznaje miejsce z proroctwa, czy proroctwa nie są za łatwe (§10.2).
- Tryby gry: ile, tryby czy poziomy trudności, co zabija w trybie łatwym (dziś pełny pasek w każdej grze) (§16).
- Jak zmienić model bitwy (decyzja z 2026-12-22, bez szczegółów).
- Odblokowania klas głów (§16; propozycja Claude: sześć od startu) i słabsze nowe głowy (§16).
- Ceny i ikony talentów (co do ikon Piotr nie był pewien).
- Świat dnia (§16).

### 5.6 Wydarzenia, kodeks, tutorial, grafika, dźwięk

- Ton kwestii z M5. Claude czekał na uwagi.
- Nazwa kodeksu, jego układ i teksty. Księga Miejsc: która strona z którego wydarzenia, tytuły, podpisy (§12).
- Głos tutorialu i częstotliwość podpowiedzi.
- Imiona kultystów na portretach.
- Muzyka: werdykt Piotra (Claude jej nie słyszy) i czy dźwięki przycisków nie męczą. Brakuje muzyki w bitwie, na powierzchni i na ekranie końcowym.
- Chód hydry: wyraźniejsze klatki od Astry czy chód z kodu.
- Kolejne paczki dla Astry: paczka 7 (miasto) jest gotowa od 2026-12-30, czekają 9 (zniszczone wioski) i 8 (instrumenty Hushed). Claude polecał kolejność 9, potem 8.

### 5.7 Pytania, które się zdezaktualizowały

- Karta „Od czego zaczynamy grafikę v2?” (2026-12-12): Astra zrobiła od tego czasu wszystkie trzy obszary.
- „Dalej eventy na powierzchni czy nowe miejsca w biomach?” (2026-11-16): są już wydarzenia miejsc i ciekawostki (2026-12-23) oraz najazdy na powierzchni (2026-12-30).
- Karta „Które klasy w puli od startu?” (2026-10-04): rozstrzygnięte w M2a, w puli są wszystkie 9.
- Zielona głowa The Spare (2026-10-05): prompt zrobiony w brązie, zgodnie z §13.
- „Czy bitwa staje, gdy Wąż mówi?”: rozstrzygnięte 2026-10-21, krótka kwestia bez pauzy.
- Okrągła minimapa: zrobiona po uwagach z 2026-12-23.
- Exhale Mist bez specjalnej głowy: nie wymaga żadnej (§5.6).
- Odrost 6 s czy 8 s: §6.3 mówi już 8 s.

## 6. Rozbieżności z `GAME_DESIGN.md` i innymi plikami

Nic tu nie jest zmienione. Każdy punkt czeka na decyzję Piotra, który plik poprawić.

1. **Zakon poniżej -1.** §5.1 („Zakon słabnie z głębokością”), §16 („co dokładnie robi Zakon niżej”) i `AGENTS.md` mówią, że Zakon słabnie z głębokością. Piotr 2026-12-22 wieczorem: „wywalić rycerzy z dolnych poziomów”. W grze Zakon nie schodzi niżej niż -1 (`depths.json`).
2. **Bitwy z Cinderkin.** §1: „na razie kontakt tylko przez eventy i dialogi, bez bitew”, a czy walczą: `TODO(design)`. Piotr 2026-12-22 wieczorem: walka rzadka, z kultystami częściej, z robalami mało. W grze dwa wydarzenia mogą skończyć się bitwą z Cinderkin (`cinderSwarmAngry`, `cinderDroneAlone` w `events.json`).
3. **Ekran krainy.** §9.2 opisuje dużą planszę przy pierwszym kroku w biom, którego ta hydra jeszcze nie widziała. Piotr 2026-12-29: ekran przy każdej zmianie biomu. W grze nowa kraina ma pełny ekran, a powrót do znanej krótki.
4. **Pieśń i głos Węża.** §1 i §3: Wąż przez sen mówi do głów, a grzybnia to „ścieżka obok Węża, nie bezpośrednio z nim związana”. Kierunek Piotra z 2026-10-25: Wąż sam nie śpiewa, a pieśń powstała z grzybni przy jego skórze. Czeka na pytania z 5.1.
5. **Kultyści.** §1 ma `TODO(design)` przy jednostkach, spotkaniach i eventach kultystów, a Piotr zatwierdził plan 2026-12-22 (2.3). §1 wymienia trzy odłamy: Wakers, the Ninefold i the One Coil. Zatwierdzony plan mówił o One Coil, naśladowcach (ubierają się jak wąż) i Ninefold, a w grze są też obozy Wakers i krawcy łusek. Warto ujednolicić.
6. **Księga Miejsc.** §12 opisuje osobny ekran obok Księgi Rodów. W grze to zakładki Scenes i Pages w kodeksie (wybór roboczy z 2026-12-29).
7. **Cel balansu w §8** (40–80 heksów) pochodzi sprzed dużej mapy (promień 40, wzrok 5).
8. **Liczba biomów na -1.** §9 wymienia pięć biomów, a §5.1 i gra liczą bagno leża (Lair Swamp) jako szósty (`docs/HANDOFF.md` 3.3).
9. **Liczba poziomów w §4.** Opis runu w §4 mówi jeszcze o poziomach „-1 do -6”, a §5.1 od 2026-12-29 o siedmiu.
10. **Dąb i landmarki.** §9.2 podaje jako decyzję Piotra z 2026-12-23, że niskie landmarki nie prześwitują przez skałę. Piotr mówił tylko o Sunken Oak. Uogólnienie i to, że wysokie landmarki dalej prześwitują, dopisał Claude.
11. **`AGENTS.md`** (zasady dla Astry) jest nieaktualny w dwóch miejscach. Opisuje sześć poziomów z ulami na -6, a od 2026-12-29 jest siedem: dzielnice Hushed -5, miasto -6, ule -7. Do tego mówi, że Zakon słabnie z głębokością (punkt 1).
12. **`docs/HANDOFF.md`** opisuje głównie stan z listopada i pierwsze dni głębin (poziomy -1…-5, potem sześć). Nowsze ustalenia są tylko w wątkach i w tym pliku.
13. **Decyzje Piotra, których brak w `GAME_DESIGN.md`,** są w sekcji 2 oznaczone [brak w GD]. Najważniejsze: kierunek lore z 2026-10-25, plan kultystów, uwagi o wyglądzie mapy i interfejsu, sens fizyczny grafik i akustyka Hushed (są w `AGENTS.md`), kodeks, tutorial i sterowanie jak w Heroes.

## 7. Narzędzia testowe i strony pomocnicze

To nie są zasady gry.

- **Parametry URL** do testów: lista w `README.md` (np. `?seed=`, `?scene=`, `?debug=1`, `?scene=map&surface=1`, `?depth=6&city=spokes`, `?terraces=1`, `?tutorial=1`).
- **Bitwa:** przycisk „Auto (test)” rozstrzyga bitwę jednym kliknięciem, a hydra zawsze wygrywa (prośba Piotra z 2026-12-23; `balance.json`, `testTools`).
- **Panel testowy** (prośba Piotra z 2026-12-29, plan „tak, super”): F2 albo „Test panel” w menu, tylko na mapie. Ruch bez limitu, wyciszenie głów i Węża (Ropucha, matki i Wielki Mistrz mówią dalej), skok między poziomami (także 0 i -7), surowce, głowy, Fraying, leczenie, odkrycie mapy (zdejmuje też mgłę wojny), uspokojenie Zakonu, „Show biomes” z udziałem biomów w mapie, „Reset tips”. Notatki: Piotr zaznacza miejsce, wpisuje uwagę i wysyła plik `hydra-notes-*.json` do czatu (format w `docs/TEST_NOTES.md`).
- **Biblioteka Hydry** (prośba Piotra z 2026-12-29): prywatna strona w aplikacji Claude, krótki adres https://lucid-academy.github.io/hydra/v2/library/, budowana skryptem z `tools/library/`.
- **Edytor miast Hushed** (prośba Piotra z 2026-12-29, „jak edytor map w Heroes”, z szablonami): https://lucid-academy.github.io/hydra/v2/city-editor/ (`docs/CITY_EDITOR.md`). Piotr ma ułożyć w nim miasto i wysłać je jako wzór stylu.

## 8. Źródła

Czat projektu (od 2026-10-03) i wątki projektu Hydra w aplikacji Claude:

1. Repo i potok grafiki (2026-10-03…10-06)
2. Głowy i balans bitwy (2026-10-21…10-23)
3. Następny etap gry (2026-10-21…11-17)
4. Lore podziemnych frakcji (2026-10-23…11-01)
5. Dodaj losowe wydarzenia runów (2026-11-16)
6. Podkręć grafikę w wersji v2 (2026-12-12)
7. Ocenić pracę Astry i zaplanować poziomy (2026-12-22)
8. Przygotuj prompty graficzne dla Astry (2026-12-22…12-30)
9. Popraw rozmieszczenie grafik na mapie (2026-12-22…12-29)
10. Popraw ruch hydry na mapie (2026-12-22…12-30)
11. Dodaj wydarzenia i nagrody miejscom (2026-12-23…12-29)
12. Zrób podstawowy interfejs gry (2026-12-23…12-29)
13. Przywróć efektowne wejście do krain (2026-12-23…12-29)
14. Dodaj autorozstrzyganie bitew do testów (2026-12-23)
15. Dodaj muzykę do gry (2026-12-23)
16. Zainstaluj skille przydatne do gry (2026-12-23)
17. Dodaj dwa drzewka talentów (2026-12-23…12-28)
18. Popraw animowaną okładkę gry (2026-12-23)
19. Ożyw głębiny robalami i kanionami (2026-12-24)
20. Wymyśl ekscytujące mechaniki bez walki (2026-12-28…12-29)
21. Zaprojektuj mgłę na powierzchni (2026-12-29…12-30)
22. Dodaj kodeks i opisy odkryć (2026-12-29)
23. Przebuduj zejście do miasta Hushed (2026-12-29…12-30)
24. Zbuduj bibliotekę lore i grafik (2026-12-29)
25. Zbuduj edytor miast Hushed (2026-12-29)
26. Zbuduj panel testowy w grze (2026-12-29…12-30)
27. Dodaj tutorial w czasie gry (2026-12-30)
28. Wymyśl niszczenie wiosek i jego skutki (2026-12-30, w toku)
29. Rozpisz fizykę pieśni i liczby pierwsze (2026-12-30, w toku)

Do tego notatki w pamięci projektu, Biblioteka Hydry (jeden wpis Piotra, „biblio”, zrobiony 2026-12-29), pliki projektu oraz `GAME_DESIGN.md`, `AGENTS.md` i `docs/HANDOFF.md` w wersji v2 z 2026-12-30.
