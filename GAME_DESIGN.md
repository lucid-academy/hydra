# Hydra — dokument projektu gry

> Tytuł roboczy: **Hydra**. Dokument żyje: Piotr będzie go często zmieniał. Gdy kod przeczy dokumentowi, dokument ma pierwszeństwo, ale zanim cokolwiek zmienisz, zapytaj.

## 1. Wizja

Grasz hydrą z podziemnego bagna. Rycerze Zakonu Wiecznego Ognia z zamku na wzgórzu chcą ją spalić, a jej bagno wypalić do suchej ziemi. Hydra eksploruje podziemia, rośnie w siłę, rozmnaża się i broni leża. Gdy okrzepnie, wychodzi na powierzchnię pod osłoną mgły, gasi kapliczki Płomienia i odpycha ludzi. Przy tym kolejne pokolenia hydry odkrywają po kawałku tajemnicę Wielkiego Węża, który zaczął mówić do jej głów. Gra ma kilka zakończeń; zgaszenie Wiecznego Płomienia i przejęcie powierzchni to jedno z nich.

Gatunek: fabularny roguelite z pokoleniami, z naciskiem na odkrywanie świata: eksplorację, mini questy i tajemnicę Węża. (Decyzja Piotra z 2026-10-04; wcześniej nacisk był na bitwy.) Warstwa strategiczna to turowa mapa heksagonalna z odkrywaniem terenu jak w Cywilizacji. Walka to osobne starcia w czasie rzeczywistym z pauzą, jak w Tomb Guard: rzadsze, ale ważne.

**Główna oś gry: eksploracja i odkrywanie lore** (decyzja Piotra z 2026-12-22). Bitwy są na drugim planie, a ich model trzeba będzie przy okazji trochę zmienić, żeby nie były głównym wątkiem. Gra ma jednak grać aktywnie, a nie tylko zwiedzać: spotkania (kultyści, Cinderkin, Zakon) dają wybory, a walka jest jedną z możliwości. Docelowo gra może mieć 2–3 tryby albo poziomy trudności, np. fabularny z małą ilością walki i agresywny z walką i combosami głów (§16). Mroczne fantasy z absurdalnym humorem, pixel art, gra w przeglądarce, wszystkie teksty w grze po angielsku.

### Filary (każda decyzja projektowa wspiera przynajmniej jeden)

1. **Głowy to drużyna.** Każda głowa to osobna postać z klasą, imieniem i charakterem. Ścięcie nie kończy walki, tylko zmienia skład. Głowy są najsilniejsze razem: ich ataki łączą się w combosy.
2. **Mgła przeciw ogniowi.** Na powierzchni hydra istnieje tylko tam, gdzie jest Mist. Zakon walczy ogniem. Konflikt z Zakonem to mgła kontra płomień.
3. **Eksploracja ma cenę, ale nie ma stopera.** Im więcej hydra odkrywa i zdobywa, tym szybciej Zakon się zbroi. Długie wyprawy po podziemiach są normą, a nie ryzykanctwem.
4. **Każdy run jest inny.** Generowana mapa, losowe głowy, eventy, modyfikatory runu.
5. **Poważny świat, absurdalni ludzie.** Humor bierze się z tego, że Zakon jest śmiertelnie poważny w idiotycznych sprawach.
6. **Świat do odkrycia.** Każde pokolenie odkrywa kawałek tajemnicy Węża: w lokacjach, mini questach, głosie Węża i rozmowach z Old Mother Toad. Śmierć hydry nie zeruje historii, tylko przekazuje ją następnemu pokoleniu. (Decyzja Piotra z 2026-10-04.)

### Świat

Decyzje Piotra z 2026-10-04. Gracz poznaje ten świat po kawałku, a części odpowiedzi jeszcze nie ma.

- **The Great Serpent** (Wielki Wąż) śpi, otulając swoim ciałem środek planety. Jego cielsko wypełnia dużą część planety, a głowy nie widać, także na rycinach (decyzja Piotra z 2026-12-22). Hydra szuka jego błogosławieństw. Może to on sprawia, że głowy rosną (§16, odrost).
- **Głos Węża.** Śpiący Wąż mówi do głów hydry, do każdej trochę inaczej. Głowy różnie rozumieją jego słowa i stąd często ich niezgoda. Komunikaty są niejasne i oniryczne, czasem brzmią jak zagadki i zdradzają fragmenty historii. Pojawiają się w głowach głów w podróży, w walce albo w czasie odpoczynku.
- **Pieśń liczy** (decyzja Piotra z 2026-12-30). Puls pieśni nie jest równy: układa się w grupy 2, 3, 5, 7, 11, 13, a potem znowu od 2, czyli w liczby pierwsze. Liczy sam Wąż: liczby są w pieśni od zawsze i nie wymyślili ich Hushed. Gracz odkrywa to w części 1 wyraźnie, w czterech krokach: pieśń liczy (-1 i -2); liczy tylko liczby, których nie da się złożyć z innych (-3 do -5); liczenie idzie z dołu, nie z maszyn (-4); to liczenie Węża, a Hushed tylko je zapisali (-5 i -6). Każdy krok dopisuje zdanie na stronie kodeksu *The Count*. Słowa „prime” ani cyfr teksty gry nie używają, ale głowy mówią wprost, że pieśń liczy, a gdy Wąż mówi, niski dzwon odlicza puls. Zagadki z liczeniem (rowek, Plac Liczenia, §5.1) są nagrodą, nigdy bramą. Po co Wąż liczy, część 1 nie mówi (`TODO(design)`).
- **Old Mother Toad** pomaga je trochę interpretować, ale do niej Wąż nie mówi od dawna. Nie wie dlaczego, łaknie tej wiedzy i czasem cicho zazdrości głowom. O Hushed coś wie, ale niewiele.
- **The Hushed** zniknęli dawno temu. Nie wiadomo, czy byli humanoidami, czy bliżej im było do węży. Podtrzymywali rytm i melodię Węża, która według nich nadaje rytm i równowagę całemu światu; czy to prawda, nie wiadomo. Zostały po nich ryciny w starych księgach, artefakty i maszyny dźwiękowo-parowe (roboczo: grzane ciepłem z wnętrza planety, trzymały pieśń na właściwej częstotliwości). Luźna inspiracja: Dwemerowie z Morrowinda (decyzja Piotra z 2026-12-22). Piotr widzi ich jako rasę mieszaną, wężowo-ludzką, ale gra tego nie rozstrzyga: daje tylko wskazówki. Dla gracza zniknęli nie wiadomo dlaczego. Może kiedyś gracz spotka jednego z nich (`TODO(design)`). To osobna rasa, nie kultyści: Hushed budowali miasta i maszyny, i to oni zajmowali się głosem (pieśnią Węża). Gracz wie o nich mało: ryciny, ruiny, artefakty (decyzja Piotra z 2026-12-22). Liczenie Węża odkryli i zapisali jako swoją Miarę (*the Hushed Measure*). Budowali według niej, bo rytm z liczb pierwszych nie wpada w krok ze skałą, więc ich tuby i maszyny nie zawaliły stropów (decyzja Piotra z 2026-12-30).
- **Tajemnice do odkrycia w grze:** czy to przez zniknięcie Hushed hydra zaczęła słyszeć głosy? Dlaczego dopiero teraz, skoro Wąż tyle lat milczał, a Hushed zniknęli dawno temu? Czy bez ich interpretacji hydra zrozumie, co się dzieje? Po co Wąż liczy? Odpowiedzi: `TODO(design)`.
- **The Discordant**, kultyści Węża: górnicy, grabarze i ludzie z predyspozycjami słyszą pieśń Węża i strzępki jego myśli. Nie rozumieją ich, wiedzą tylko, że to Wąż. Hushed utrzymywali harmonię pieśni, a odkąd nikt nią nie zarządza, kakofonia doprowadza tych ludzi do szaleństwa. Miejscami są jak kultyści Cthulhu.
  - **Słyszą, ale nic nie wiedzą o głosie** (decyzja Piotra z 2026-12-22): nie znają jego mocy ani sposobów, by nim sterować, więc co do zasady nie używają trąb ani maszyn dźwiękowych i nie budują miast. To domena Hushed.
  - **Każdy idzie własną drogą i inaczej wygląda:** jedni Węża wyznają, inni tylko upodabniają się do niego (ubiór, okaleczenia, łuski malowane na skórze) i sami nie wiedzą dlaczego.
  - **Hydra:** dla większości to abominacja Wielkiego Węża. Nieliczni (the Ninefold) uważają ją za jego manifestację i podchodzą do niej pozytywnie: jedni się jej boją, inni chcą ją czcić. Daje to pole do eventów, np. nadgorliwy obóz Ninefold, który hydrę czci i bardzo jej pomaga. Poza Ninefold nikt hydry nie czci (decyzje Piotra z 2026-12-22).
  - Trzy odłamy (nazwy robocze): **Wakers** wyznają Węża i chcą go obudzić; **the Ninefold** to nieliczni, którzy widzą w hydrze manifestację Węża i są jej przychylni (część się jej boi, część chce ją czcić); **the One Coil** atakują ją jako aberrację, bo „wąż jest tylko jeden".
- **Kultyści w grze: mała frakcja.** Są tylko w podziemiach, w małych grupach: jedni walczą z hydrą, inni jej pomagają. Nie mają Alertu ani wypraw, więc głównym wrogiem zostaje Zakon. Ich jednostki, spotkania i eventy: `TODO(design)`. Gracz poznaje ich na poziomie -1, a ich wątek rozwija się na -2 (§5.1, decyzja Piotra z 2026-12-22).
- **The Cinderkin:** owady z gorącej skały, które jedzą ciepło. Żyją w ulach z królową, a ule to katedry z zastygłej lawy. Ciągnie je każdy ogień, także ogień Zakonu. Łatwo przechodzą między warstwami, bo je topią. Ich cel jest nieznany; zachowują się nieco irracjonalnie, ale jak rój. To „robale” z głębin (decyzja Piotra z 2026-12-22). Ciepło to dla nich życie, więc ich główne miasta (ule) leżą najbliżej jądra planety, niżej niż miasta Hushed. Pojedyncze robale i ich ślady bywają wyżej: tunele i ślady do zbadania od poziomu -3, kontakt od -4, ule na -7 (§5.1; do 2026-12-29 na -6). Na razie kontakt tylko przez eventy i dialogi, bez bitew. Czy walczą w bitwach: `TODO(design)`.
- **Grzybnia** (Mycelium): grzyby i grzybnia, lekka psychodelia, współistnienie wszystkich żywych istot, wielowymiarowość. To ścieżka obok Węża, nie bezpośrednio z nim związana, ale ważna. Grzybnia łączy tak wiele, że ma z tego moc i zrozumienie. To potężna siła, której nikt jeszcze nie okiełznał. Pisać o niej z nutką tajemnicy.
- **Częstotliwości.** Grzybnia jest między innymi przewodnikiem po częstotliwościach. Odpowiednio zgrana pozwala wyraźniej słyszeć pieśń Węża, doznać błogości (bliss) i dostrzegać więcej niż zwykle. Częstotliwość Węża to jednak tylko jedna z wielu, więc czasem kakofonia innych wymiarów doprowadza do szaleństwa. Grzyby mogą więc być odpowiedzią, źródłem wiedzy, która wykracza poza świat Węża, ale dla wielu istot są też klątwą i szaleństwem. Inne wymiary i istoty z nich pojawiają się bardzo oszczędnie, jako ciekawostka.
- **Grzybnia, dopiski Claude** (z wiedzy o grzybach i psychodelikach, na prośbę Piotra):
  - **Widać dźwięk.** W grzybni częstotliwości widać jako kolory i wzory: spirale, kraty i pajęczyny, jak w wizjach po grzybach. Pieśń Węża ma kształt zwiniętej spirali.
  - **Słuchacz i miejsce.** Te same zarodniki jednej głowie dają błogość, a drugiej kakofonię. Zależy to od tego, kto słucha i gdzie.
  - **Jedno ciało.** Pod zarodnikami głowy na chwilę czują się jednym ciałem i pierwszy raz się zgadzają. Potem kłócą się, która zgodziła się pierwsza.
  - **Klątwa.** Istotę, która usłyszała za dużo naraz, grzybnia przerasta od środka i prowadzi, dokąd chce, jak prawdziwy grzyb Ophiocordyceps, który steruje mrówkami.
  - **Ciekawostka.** W kręgach grzybów czas płynie inaczej, a czasem coś patrzy z drugiej strony.

## 2. Referencje

**Wzór całości od 2026-11-07** (decyzja Piotra, etap „Wielki świat”): Songs of Conquest i Heroes of Might and Magic (wygląd, mapy), Terraria (eksploracja, biomy), FTL i Tomb Guard (mechaniki, roguelike, powtarzalność). Świat i poruszanie się po nim są ważniejsze niż bitwy.

- **Tomb Guard** (Studio Siege, demo na Steamie, 2026): główna referencja walki, eventów, stylu i powtarzalności runów. Real-time z pauzą, drużyna z klasami i specjalizacjami, walka aż do bossa, eventy z ryzykiem, błogosławieństwa, odblokowania przez wyzwania, śmierć jako normalna część gry. Pixel art widziany z góry.
- **Cywilizacja:** ruch po heksach, odsłanianie mapy, mgła wojny na terenach już odkrytych.
- **Heroes of Might and Magic II:** podział na mapę przygody i osobny ekran bitwy. Skala i budowa mapy przygody: duża mapa, na każdym ekranie coś do zebrania, drogi. Wygląd hydry (nasza jest mroczniejsza).
- **Hades:** dialogi z dużym portretem i tekstem, postacie reagujące na to, co się wydarzyło, śmierć jako postęp fabuły.
- **Sunless Sea:** wzór historii w roguelicie: eksploracja nieznanego, małe historie przypięte do miejsc, kilka zakończeń, następca po śmierci. Do 2026-11-07 był wzorem całości. Nie bierzemy stamtąd walki na doczepkę: u nas bitwy są rzadsze, ale ważne. (Decyzja Piotra z 2026-10-04.)
- **Into the Breach:** wygląd bitwy. Plansza widziana pod skosem, wyraźne pola, postacie lekko poruszające się na swoim polu. U nas pola to heksy, a walka toczy się w czasie rzeczywistym, nie w turach.
- **FTL:** pauza w czasie rzeczywistym: zatrzymujesz, wydajesz rozkazy, puszczasz. Struktura roguelike'a: krótkie decyzje z ryzykiem, losowe eventy, powtarzalność.
- **Songs of Conquest:** docelowy styl warstwy eksploracji (mapy przygody): teren z wysokością, gęste skupiska roślin i przedmiotów, duże budowle, światło i lekki ruch wszędzie (§13).
- **Terraria:** eksploracja i biomy. Biom to duża kraina z własnym światłem, dźwiękiem, wrogami i znaleziskami, a wejście do nowego biomu jest wydarzeniem (§9.2).
- **Key art** (okładka gry): źródło palety i klimatu.

## 3. Słownik (obowiązuje w kodzie i w tekstach)

| Termin | Znaczenie |
|---|---|
| Body | Tułów hydry. Jego śmierć oznacza śmierć hydry. |
| Head | Głowa, jednostka w walce. 3 na start, maksymalnie 9. |
| Stump | Kikut po ściętej głowie. |
| Severing | Ścięcie głowy. |
| Regrowth | Odrost: z kikuta wyrastają dwie nowe głowy. |
| Cauterize | Przypalenie kikuta ogniem, blokuje odrost. |
| Scar | Blizna po przypalonym kikucie. |
| Hatchling Head | Świeżo odrośnięta głowa: poziom 1, losowa klasa, losowa przypadłość. |
| Quirk | Przypadłość głowy (cecha z plusem, minusem albo absurdem). |
| Status | Efekt nałożony na człowieka przez atak (Corroded, Terrified, Soaked, Stunned, Seized, Entranced). |
| Combo | Połączenie ataków dwóch głów albo ataku ze statusem, daje dodatkowy efekt. |
| Mist | Mgła hydry: zasób i teren na powierzchni. |
| Visibility | Wiedza gracza o mapie (mgła wojny): Unexplored / Remembered / Visible. |
| Alert | Czujność Zakonu, 0–100. |
| Expedition | Wyprawa Zakonu idąca na leże. |
| Great Burning | Wielkie Palenie: szturm Zakonu na leże na koniec aktu, z bossem. |
| Order of the Eternal Flame | Zakon Wiecznego Ognia, główna frakcja ludzi i główny wróg hydry. |
| Eternal Flame | Wieczny Płomień w katedrze na zamku. Jego zgaszenie to zwycięstwo. |
| Flame Shrine | Kapliczka Płomienia na powierzchni, podtrzymuje Wieczny Płomień. |
| The Discordant | Kultyści Węża, mała frakcja ludzi w podziemiach. Rozstrojona pieśń Węża doprowadza ich do szaleństwa. |
| Great Serpent | Wielki Wąż. Śpi owinięty wokół środka planety i przez sen mówi do głów hydry. |
| The Hushed | Rasa, która dawno zniknęła. Podtrzymywała rytm i melodię Węża. |
| The Count | Strona kodeksu o tym, że pieśń liczy. Każdy z czterech kroków odkrycia (§1) dopisuje na niej zdanie. |
| The Hushed Measure | Miara Hushed: zapisane przez nich liczenie Węża. Tak nazywa się też wers drzewka The Song (§12.1). |
| Silence | Cisza: dopóki hydra stoi w miejscu ciszy, pieśń nie dokłada Fraying, a pasek spada (§10.1). W kodzie `silence`. |
| Still Line | Naturalne miejsce ciszy: linia, na której fale pieśni z dwóch kanałów się znoszą. |
| Room With No Echo | Miejsce ciszy zbudowane przez Hushed: okrągła komnata wyłożona klinami filcu z grzybni. |
| Cinderkin | Roje owadów z głębin, które jedzą ciepło i przetapiają się między warstwami. |
| Mycelium | Grzybnia, przewodnik po częstotliwościach. Pozwala wyraźniej słyszeć pieśń Węża i dostrzegać więcej, ale wielu istotom niesie szaleństwo. |
| Lair | Leże hydry. |
| Ring | Pierścień podziemi wokół leża. Umowny: nierówny kształt, własne biomy, od sąsiada oddziela go pas litej skały. |
| Threshold | Próg: przejście między pierścieniami tej samej warstwy. Większość trzeba znaleźć albo otworzyć. Inne niż Passage, które łączy warstwy. |
| Remains | Zwłoki w ślepym zaułku: trochę łupu i jedno zdanie o tym, kto tu zginął. |
| Egg / Broodling | Jajo / wyklute młode. |
| Mutation | Dziedziczna cecha przechodząca na potomków. |
| Lineage Grimoire | Księga zaklęć rodu, przechodzi na potomków. |
| Hidden Egg | Ukryte jajo, jedyny zapis rodu. Pozwala uratować ród przed wymarciem. |
| Generation | Jedno życie hydry, czyli jeden run. |
| Lineage | Ród, ciąg pokoleń. |

**Uwaga:** Mist i mgła wojny to dwie zupełnie różne rzeczy. W kodzie mgła hydry to zawsze `mist`, a wiedza gracza o mapie to zawsze `visibility`. Nigdy nie nazywaj widoczności „fog".

## 4. Struktura gry

Trzy poziomy pętli:

**Tura:** ruch po mapie heksagonalnej, odkrywanie, decyzje. Wejście na heks z ludźmi uruchamia bitwę.

**Run, czyli jedno pokolenie:** hydra startuje w leżu na nowej, wygenerowanej mapie. Eksploruje, odkrywa kawałki tajemnicy Węża (lokacje, mini questy, głos Węża), walczy, zbiera, znosi jaja, buduje komnaty. Czujność Zakonu rośnie razem z tym, co hydra robi i zdobywa. Wyprawy atakują leże, a gaszenie kapliczek na powierzchni czujność obniża. Gdy czujność dojdzie do maksimum, Zakon ogłasza Great Burning: szturm na leże pod wodzą Mistrza Zakonu (boss). Przetrwanie otwiera kolejny akt: Zakon się wzmacnia (nowe typy wrogów), w podziemiach otwiera się głębsza warstwa, a Alert zaczyna od nowa. W M3 akt 2 jest w lekkiej wersji (decyzja Piotra z 2026-10-23): Alert od zera, silniejszy Zakon (nowi wrogowie od początku aktu, więcej patroli), ta sama mapa; głębsza warstwa przyjdzie w osobnym etapie. Od 2026-12-22 każda głębsza warstwa to osobna mapa, na którą hydra schodzi w trakcie runu (poziomy -1 do -6, §5.1). Zejście nie jest dostępne od razu: zwykła droga w dół otwiera się z kolejnym aktem, ale bystry gracz może znaleźć drogę na skróty (`TODO(design)`: jaką). Run trwa, dopóki hydra żyje.

**Ród:** po śmierci wybierasz jedno z ocalałych jaj. Nowa hydra zaczyna od aktu 1 na nowej mapie poziomu -1, ale dziedziczy mutacje i zaklęcia rodu (sekcja 12). Wiedza o świecie przechodzi na kolejne pokolenia i zostaje także po końcu rodu, więc tajemnica Węża odsłania się po kawałku przez całą grę (§12).

**Zakończenia:** gra ma kilka zakończeń związanych z Wężem. Zgaszenie Wiecznego Płomienia i przejęcie powierzchni (sekcja 5.7) to jedno z nich. Pozostałe: `TODO(design)` (propozycje w §16).

## 5. Mapa heksagonalna (warstwa strategiczna)

### 5.1 Warstwy
Dwie osobne mapy heksagonalne: **Underground** (podziemia) i **Surface** (powierzchnia). Łączą je **Passages** (zapadliska, studnie, krypty), czyli heksy przejścia między warstwami. W podziemiach hydra porusza się swobodnie. Na powierzchnię wychodzi przez Passage, a także przez bagno albo grzybowy komin, które może sama stworzyć (§5.6).

**Podziemia aktu 1 to pierścienie** (decyzja Piotra z 2026-10-04): leże w środku i trzy **Rings** wokół niego (roboczo do 15, 28 i 40 heksów od leża; do 2026-11-07 było 8, 14 i 20), każdy groźniejszy od poprzedniego. Pierścienie są umowne: mają nierówny kształt i bywają przesunięte względem leża. Oddzielają je pasy litej skały, przez które prowadzi tylko kilka **Thresholds** (§9). Leże łączy się z pierścieniem 1 kilkoma szerokimi wyjściami. Głębsze warstwy przychodzą z kolejnymi aktami (§4).

**Poziomy głębokości** (decyzja Piotra z 2026-12-22, wariant 1): podziemia mają siedem poziomów, od -1 do -7 (do 2026-12-22 wieczorem było pięć, do 2026-12-29 sześć). Każdy poziom to osobna, wygenerowana mapa, a hydra schodzi na nią w trakcie runu przez Passage w dół (np. The Hushed Stair, §9.4). Obecna mapa z leżem i sześcioma biomami to poziom -1.
- Leże zostaje na -1. **Zakon tylko na górze** (decyzja Piotra z 2026-12-30): w pełni jest tylko na powierzchni (0) i na -1 i -2. Głębiej są tylko jego zaginione patrole, oazy (małe schronienia zagubionych braci, np. obóz przy ostatniej lampie, kaplica w domu Hushed) i wydarzenia: głównie historie do odkrycia, a nie bitwy. Na -2 zostaje część jego grup z generatora (`depths.json` `orderEncounters`, roboczo 0,3); patrole na mapie, wyprawy i Alert działają jak dotąd. Zaginieni stoją w `depths.json` `sites` (`TODO(design)`).
- Każde pokolenie zaczyna od -1. Pamięć rodu (§12) odkrywa znane już przejścia w dół.
- Głębsze mapy mają tę samą skalę co -1 (§5.1, „Skala”). Jeśli to będzie problem z wydajnością, poziomy wczytują się osobno.
- Zejście nie jest dostępne od razu (§4). Zwykłą drogę na -2 otwiera przetrwany Great Burning; niższe poziomy otwierają klucze z questów na poziomie wyżej (decyzja Piotra z 2026-12-22). Szczegóły kluczy: `TODO(design)`.
- **Skrót dla bystrego gracza:** Cinder Scar. Hydra zwabia Cinderkin czymś gorącym, a rój przetapia skałę w dół, z pominięciem zwykłej drogi (decyzja Piotra z 2026-12-22). Ile poziomów da się tak przeskoczyć i co jest „gorące”: `TODO(design)`.
- **Powrót:** hydra może wracać na wyższy poziom tym samym przejściem, bo leże jest na -1 (decyzja Piotra z 2026-12-22).
- **Biomy poziomów** (decyzja Piotra z 2026-12-22): każdy głębszy poziom ma swój główny biom: -2 kopalnie kultystów, -3 popielne żyły, -4 kanały pieśni, -5 dzielnice The Hushed, -6 miasto The Hushed, -7 ule-katedry Cinderkin (układ siedmiu poziomów: decyzja Piotra z 2026-12-29; wcześniej sześć z 2026-12-22). Biomy zazębiają się między sąsiednimi poziomami: Fungal Deeps bywa na -1 i -2, Salt Mines także na -2, bo łączą się z kultystami. Dzięki temu mapy są ciekawsze. Biomy nadal muszą być duże i spójne, a nie porozrywane na drobne kawałki. Nazwy angielskie nowych biomów: `TODO(design)`.
- Treść poziomów:

| Poziom | Co gracz tu poznaje |
|---|---|
| -1 | wstęp do The Discordant |
| -2 | wątek The Discordant |
| -3 | wskazówki o The Hushed; pojedyncze Cinderkin i ich ślady bez kontaktu (tunele, zrzucony pancerz, jaja) |
| -4 | kanały pieśni: ogromne szyby, urwiska i fragmenty budowli Hushed na zboczach; widać, że ktoś to zbudował, ale miast jeszcze nie ma; z krawędzi widać w dole coś wielkiego, do czego nie ma jak zejść; pojedyncze Cinderkin, kontakt z nimi (eventy i dialogi) |
| -5 | dzielnice The Hushed: fragmenty miasta, budynki bliżej siebie, z daleka widać coś ogromnego |
| -6 | miasto The Hushed: cały poziom jest jednym zniszczonym miastem |
| -7 | ule-katedry Cinderkin, najbliżej jądra planety |

- **Zejście do miasta Hushed** (decyzja Piotra z 2026-12-29): Hushed odkrywa się stopniowo, a gracz ma czuć, że odkrywa ogromną cywilizację, jej budowle i kulturę. Popielne żyły (-3): pierwsze pojedyncze elementy, rury, tuby, fragmenty mechanizmów; można w nie klikać i każdy dokłada coś do lore. Kanały pieśni (-4): więcej takich rzeczy i pierwsze fragmenty budowli, zniszczone albo zasypane. Dzielnice (-5): fragmenty miasta, budynki bliżej siebie, coś wielkiego widać z oddali. Miasto (-6): cały poziom jest miastem, zniszczonym. Co z Hushed może leżeć na danym poziomie i jak gęsto, zapisuje `depths.json` (`scenery`). Jak powstaje mapa miasta (ręcznie ułożone plany w kilku wersjach czy generator): `TODO(design)`.
- **Nazwy zamiast numerów** (decyzja Piotra z 2026-12-29): poziomy będą jeszcze przebudowywane, więc teksty w grze nazywają poziom, nigdy nie podają jego numeru. Numery zostają tylko w tym dokumencie i w danych.
- **Fizyka pieśni** (decyzja Piotra z 2026-12-30): pieśń zostawia ślady, które widać. Zarodniki i popiół leżą w prążkach tam, gdzie powietrze stoi (jak proszek w rurze Kundta), popiół na cienkiej płycie skacze w figury (figury Chladniego), a woda w kałużach staje w sześciokątne komórki (fale Faradaya). Tam, gdzie fale pieśni się znoszą, jest cisza (§10.1): na -3 do -6 po 2–3 naturalne linie ciszy (*A Still Line*, roboczo 2), a na -5 i -6 po jednym pokoju bez echa (*A Room With No Echo*). Rzadko, w mieście (-6), stoi Plac Liczenia: spirala płyt od 41, lampy tylko na liczbach pierwszych i prosta linia 40 lamp przez cały plac; wzór liczy i rysuje gra, nie grafika. Jak rzadki jest plac: `TODO(design)`, roboczo co trzecie miasto. Wszystko, na czym to stoi, to prawdziwa fizyka i matematyka; fantazja zaczyna się dopiero tam, gdzie ktoś w świecie gry o tym wiedział.

- **Od jądra w górę** (decyzja Piotra z 2026-12-22): jądro planety (owinięte cielskiem Węża), miasta Cinderkin, miasta The Hushed, a wyżej wiedza o Hushed, pojedyncze robale i ślady po nich.
- **Miasta to odległy endgame** (decyzja Piotra z 2026-12-22): jak w Morrowindzie, potężna cywilizacja odkryta za szybko traci mistycyzm. Gracz ma się trochę namęczyć i powoli odkrywać lore, zanim dotrze do miast, a samo zwiedzanie ma być ekscytujące: urwiska, fragmenty budowli na zboczach.
- **Kanały pieśni:** pieśń musiała którędyś wychodzić na zewnątrz, więc podziemia przecinają kanały i puste przestrzenie. Na wyższych poziomach ich wyloty to kaniony, rozpadliny, urwiska i jaskinie, w większości tylko do oglądania. Uważny gracz skojarzy je dopiero na -4.
- **Rozpadliny na mapie** (decyzje Piotra z 2026-12-24): rozpadliny są na każdym poziomie, także małe na -1. Po rozpadlinie nie da się chodzić, ale widać przez nią na drugą stronę, a w dole świeci światło poziomu niżej. Stojąc na krawędzi rozpadliny, hydra widzi o 1 heks dalej. Talent do chodzenia po krawędziach (dawny Wall-Crawler) czeka, aż Piotr pogra z rozpadlinami.
- **Otwory po Cinderkin** (decyzja Piotra z 2026-12-24): na poziomach z Cinderkin robal czasem wynurza się ze skały w zasięgu wzroku hydry, przetapia ją i wraca. Zwykły Cinderkin jest mniejszy od hydry, więc jego otwór jest tylko dekoracją i nigdy nie daje przejścia. Przejście przez skałę daje wyłącznie rzadkie losowe zdarzenie: wynurza się wielki Cinderkin i przetapia tunel, którym hydra może przejść. Szanse i to, ile takich tuneli może być na poziomie: `TODO(design)`.
- **Zejście do miast Hushed, a później do uli Cinderkin, ma być dla gracza wydarzeniem.** Ogrom cywilizacji ma przytłaczać, a gracz i tak odkrywa tylko fragment: miasta Hushed są zniszczone, a ule za gorące i zbyt niebezpieczne, żeby je zwiedzać. Te wątki i lokacje będą mocno rozbudowane (`TODO(design)`).

- Szkice Piotra w stylu notatnika da Vinci (kultyści, maszyny dźwiękowo-parowe, kula świata z Wężem) to strony kodeksu i ekrany odkrycia, nie grafiki mapy. Kula świata jest umowna: głowy Węża nie widać, jego cielsko wypełnia dużą część planety. Maszyny dźwiękowe na szkicach są dziełem Hushed, nie kultystów. Znalezienie strzępu notatek jest nagrodą. Robal z lawą (render 3D) wymaga przerobienia na pixel art.

**Skala** (decyzja Piotra z 2026-11-07, etap „Wielki świat”): podziemia mają skalę średniej mapy Heroes, roboczo promień 40, czyli 4921 heksów i około 4 ekranów szerokości przy zwykłym zoomie. Eksploracja jest podstawą gry, więc mapa ma być na tyle duża, żeby odkrywanie biomu było wydarzeniem.

### 5.2 Tury i ruch
- Warstwa strategiczna jest turowa. Hydra to jeden żeton na mapie.
- Hydra ma punkty ruchu na turę (startowo 8, roboczo; od 2026-11-07, wcześniej 6, a do M2b 5). Koszt wejścia na heks zależy od terenu (roboczo: woda 1, błoto 1, korzenie 2, sól 3, lita skała nieprzechodnia).
- **Szybkie szlaki** (decyzja Piotra z 2026-11-07), jak drogi w Heroes: prądy we Flooded Caves niosą hydrę za darmo w stronę nurtu, a stare korytarze w Old Crypts i Salt Mines kosztują połowę. Szlaki dają mapie kształt: wiadomo, którędy opłaca się iść.
- **Mutacje ruchu** (decyzja Piotra z 2026-11-07), zawsze coś za coś: *Long-bodied* (+1 ruchu, ciało −30 HP), *Eel-Spined* (+2 ruchu w turze, która zaczyna się w wodzie; ciało −20 HP), *Root-Slither* (korzenie kosztują 1 zamiast 2; wzrok −1), *Salt-Crusted Belly* (sól kosztuje 1 zamiast 3; regeneracja −2), *Restless* (+2 ruchu; Alert +1 co turę). Liczby robocze, w danych. Od 2026-12-23 cztery pierwsze są formami w gałęzi Body drzewka The Flesh (§12.1); *Restless* zostaje mutacją dziką.
- Przycisk **End Turn** uruchamia turę świata: ruszają się ludzkie jednostki, Mist na powierzchni zanika, jaja się wykluwają, mogą pojawić się eventy. Sam upływ tur podnosi Alert minimalnie albo wcale (sekcja 8).
- Na powierzchni obowiązuje cykl dnia i nocy liczony w turach (roboczo 6 tur dnia, 4 tury nocy).

### 5.3 Widoczność (jak w Cywilizacji)
Każdy heks ma jeden z trzech stanów:
- **Unexplored:** czarny, nic nie wiadomo.
- **Remembered:** odkryty wcześniej, teraz poza zasięgiem wzroku. Widać przyciemniony teren i obiekty stałe. Ludzie są pokazani jako „ostatnio widziani": wyblakła ikona z informacją, ile tur temu.
- **Visible:** w zasięgu wzroku (startowo 5 heksów od hydry, roboczo; od 2026-11-07, wcześniej 3, a do M2b 2). Wszystko aktualne.

Zasięg wzroku zmieniają klasy głów, przypadłości, mutacje, kapliczki i noc. Broodlingi-zwiadowcy też odsłaniają mapę. Przesłuchany jeniec może odsłonić jej fragment.

### 5.4 Zawartość heksów
- **Encounter:** grupa ludzi, wejście oznacza bitwę.
- **Event:** scena z wyborami. Losowe miejsce wydarzenia pokazuje rodzaj tego, co tam czeka (ludzie, znalezisko, znak, dzika natura, coś starego, ciepło z głębi), a dokładne wydarzenie losuje się na miejscu (po uwadze Piotra z 2026-12-23, rodzaje robocze `TODO(design)`). Obrazek zawsze zgadza się z treścią (uwaga Piotra z 2026-12-29): miejsce danego rodzaju daje tylko wydarzenie tego rodzaju, a gdy takich już nie ma, małe powtarzalne wydarzenie swojego rodzaju (`whenEmpty`); rodzaj pokazuje się najwyżej tyle razy, ile ma wydarzeń. Miejsce z ciągiem dalszym nie znika (uwaga Piotra z 2026-12-30): gdy hydra odeszła, nic nie robiąc, albo jakiś wybór był zablokowany (głowa danej klasy, liczba głów `needsHeads`, koszt, stan), miejsce zostaje na mapie, świeci jako niedokończone i po powrocie proponuje to, czego wtedy nie dało się wziąć. Każde wydarzenie z takim wyborem ma wybór „odejdź na razie” (pilnuje tego test). Blokada w dalszej scenie działa tak samo: po powrocie otwiera się ta scena, bez ponownych nagród z wcześniejszych.
- **Shrine:** podziemna kapliczka z błogosławieństwem, zwykle z haczykiem.
- **Spell Cache:** zaklęcie, czyli umiejętność aktywna.
- **Resource:** złoża Muck, źródła Moisture. W ślepych zaułkach bywa podwójne złoże (**Rich Deposit**).
- **Remains:** zwłoki w ślepym zaułku, trochę łupu i jedno zdanie.
- **Curio** (prośba Piotra z 2026-12-23, wartości robocze `TODO(design)`): przedmiot z grafik biomu (hełm, urna, wózek, purchawka), z którym można coś zrobić. Wejście otwiera jego event (`curios.json`, `events.json`), raz; potem zostaje na mapie, przygaszony, ze znakiem pazurów. Landmarki i miejsca bez akcji dają event przy pierwszej wizycie (`visitEvent` w `world.json`). Wszystko, co coś daje, ma delikatną poświatę wokół konturu; zwykła sceneria jej nie ma.
- **Guarded Hoard:** zapas zasobów w ślepym zaułku, a przed nim spotkanie.
- **Location:** miejsce z własną zasadą: landmark, lokacja biomu albo rzadkie miejsce (§9).
- **Nest Site:** miejsce pod komnatę leża.
- **Passage:** przejście między warstwami.
- **Threshold:** przejście między pierścieniami (rodzaje w §9).
- **Lair:** leże.
- **Outpost:** umocniony punkt Zakonu.
- **Flame Shrine:** kapliczka Płomienia (tylko na powierzchni).
- **Hazard:** wypalona strefa, sól, pułapka.

### 5.5 Ludzie na mapie
Patrole i wyprawy poruszają się po heksach w turze świata. Do M4 schodzą do podziemi przez Passages i szyb Old Workings (decyzja Piotra z 2026-10-23). Gracz widzi je tylko w zasięgu wzroku. Patrol, który zobaczy hydrę, idzie za nią; gdy ludzie i hydra staną na jednym heksie, zaczyna się bitwa.

Po bitwie posłaniec biegnie do zamku, czyli do najbliższego Passage; jeśli dotrze, Alert skacze, więc warto go przechwycić. Złapanie posłańca nie wymaga bitwy: wystarczy wejść na jego heks, a hydra go zjada (decyzja Piotra z 2026-10-23).

Wyprawa, która dojdzie do leża, wywołuje bitwę obronną. Jeśli hydry nie ma w leżu, wyprawa zostaje w nim i co turę niszczy jedno jajo albo zabija jednego Broodlinga-obrońcę (obrońcy giną pierwsi), aż hydra wróci i stoczy z nią bitwę na arenie leża (decyzja Piotra z 2026-10-23).

### 5.6 Powierzchnia i Mist
Decyzja Piotra z 2026-12-29: na powierzchni hydra porusza się co do zasady we mgle. Czuje się w niej pewnie i jest niewidoczna, a walka z Zakonem to w dużej mierze mgła przeciw ogniowi. Bez mgły też może chodzić, ale wolniej i niebezpieczniej, więc gracz chce mgłę rozprzestrzeniać. Rozprzestrzenianie nie może być nudnym grindem. Mgła pochodzi głównie ze **źródeł mgły** (wariant A), do tego grzyby od dołu (motyw B) i pogoda, która mgłę przesuwa (motyw C).
- Bez mgły hydra chodzi wolniej i Zakon widzi ją z daleka. Robocze liczby Claude: krok poza mgłą kosztuje 2× ruchu, Zakon widzi ją z 3 heksów zamiast z 1 (`surface.json`, `TODO(design)`). Wcześniejsze wydychanie mgły heks po heksie za Moisture jest wyłączone w danych.
- Akcja **Exhale Mist** pokrywa mgłą heks hydry i sąsiednie i kosztuje Moisture. Nie wymaga żadnej głowy; Mist Breather poszerza chmurę.
- **Źródła mgły** (decyzja Piotra): miejsca na powierzchni, które hydra budzi. Przebudzone trzymają mgłę na stałe i rozlewają ją dalej. Zakon wysyła rycerzy z prymitywnymi wiatrakami i narzędziami (roboczo **Bellows Brothers**), którzy rozwiewają mgłę i osuszają źródła. Robocze szczegóły Claude: pięć rodzajów (oxbow pond, mill dam, old well, sunken meadow, woodland spring), 10 na mapę; budzi się je eventem z wyborem zależnym od głów (zawsze jest też wybór bez specjalnej głowy); stała mgła w promieniu 1, oddech w promieniu 2, który rośnie o 1 z każdym zmrokiem do 4 i nie wchodzi na wzgórza; Bellows Brothers ruszają 6 tur po przebudzeniu z najbliższego obozu albo zamku, idą wolno (2 punkty ruchu) i po drodze zdmuchują luźną mgłę; źródło daleko od obozów zdąży więc stać się bagnem bez walki, a bliskie trzeba obronić.
- **Bagno** (decyzja Piotra: długa wilgoć robi bagno, przez które hydra sama wychodzi na powierzchnię, bez Passage). Roboczo: źródło utrzymane 8 tur staje się bagnem, czyli przejściem w dół i w górę, którego nie da się osuszyć.
- **Grzyby od dołu** (decyzja Piotra: gdy trudno gdzieś dojść górą, można dostać się od dołu przez grzyby). Roboczo: na poziomie -1 hydra sadzi zarodniki (4 Moisture i reszta tury), po 6 turach (3 w Fungal Deeps) wyrasta **grzybowy komin**, przejście na powierzchnię z mgłą wokół wylotu. Nad nim musi być wolny teren. Naraz rosną najwyżej 2.
- **Pogoda** (decyzja Piotra: wiatr czasem przesuwa mgłę, mgła naturalnie płynie w niektórych miejscach; Claude polecił mechanikę zamiast eventu). Roboczo: o świcie losuje się wietrzny dzień (35%) i kierunek wiatru; w wietrzną turę luźna mgła przesuwa się o heks z wiatrem, a stała zostaje. Nocą mgła wstaje znad rzeki.
- Mist zanika co turę: szybciej w dzień, wolniej w nocy. Wiatr i kapłani z kadzielnicami rozwiewają ją szybciej.
- Jeśli pod hydrą nie ma mgły na koniec tury, hydra jest **Exposed**: traci HP co turę i ma kary w bitwie, dopóki nie wróci do mgły.
- Później (pomysł Piotra, poza tym etapem): napotkani kultyści mogą pomagać w rozprzestrzenianiu mgły. Dziś to przeczy §1 (kultyści są tylko w podziemiach), więc wymaga osobnej decyzji.
- **Najazdy na wsie** (decyzja Piotra z 2026-12-30, wariant 3): na powierzchni hydra może szaleć. Wejście na wieś, młyn albo wieżę strażniczą otwiera najazd: krótkie wydarzenie z kilkoma wyborami, zawsze z jednym bez specjalnej głowy. Przykłady robocze: *Trample it* (Bones i Muck, Alert w górę), *Drown it* (za Moisture: ruina zapada się w bagno i zostaje wokół niej trwała mgła), *[Screamer] Scare them off* (mało łupu i Alertu, ludzie uciekają z plotką). Zniszczona wieś zostaje na mapie jako ruina na stałe i z bliska opisuje się jako ruina. Po najeździe Zakon wysyła patrol z najbliższego obozu albo zamku na miejsce zdarzenia, ponad zwykły limit patroli (robocze, `deeds.json` `patrolAfter`, `TODO(design)`). Obozy Zakonu i zamek dalej są zamknięte. Jeńców na razie nie ma: hydra zjada, nie przesłuchuje.
- **Szał zagłusza pieśń** (ta sama decyzja): niszczenie na powierzchni obniża Fraying (§10.1). Po głębokiej wyprawie opłaca się więc wyjść na górę i się wyszaleć. Wsi jest skończenie wiele i nie odrastają, a każdy najazd podnosi Alert, więc to nie jest farma. Liczby robocze: `surface.json`, `events.json`, `TODO(design)`.
- **Najazd z akcją** (decyzja Piotra z 2026-12-30: „zrób A, B i C, nie zawsze muszą wystąpić wszystkie”). Najazd rozgrywa się na mapie na oczach gracza (ciosy, pył, ogień, uciekający ludzie, dźwięk). Do tego trzy rzeczy, które nie występują przy każdym najeździe:
  - *Uderzenia głowami*: niektóre najazdy mają kilka kroków. Wybierasz, od czego zaczynasz i czym kończysz (spichlerz, chlewy, kościół; konkretne głowy mają swoje ciosy), a łup, Alert i to, co zostaje, zależą od wyborów.
  - *Seria szału*: kolejny najazd w tej samej turze daje premię do łupu, mocniej ucisza pieśń i oddaje trochę ruchu. Ogień przechodzi wtedy na pola wokół ruiny. Zakon i tak wysyła patrol po każdym najeździe.
  - *Obrona wsi*: czasem wieś albo wieża ma straż, i najazd zaczyna się krótką bitwą. To wyjątek od zasady, żeby nie rozbudowywać bitew, na wyraźne życzenie Piotra.
  Który najazd ma kroki albo straż, losuje gra (wagi w `deeds.json`). Liczby i teksty robocze, `TODO(design)`.
- Powierzchnia ma ten sam rozmiar co podziemia, więc rośnie razem z nimi (decyzja Piotra z 2026-11-07): więcej wsi i obozów, a kapliczek Płomienia dalej 5.

### 5.7 Płomienie i zwycięstwo
- Na powierzchni płoną **Flame Shrines**, kapliczki podtrzymujące Wieczny Płomień w katedrze na zamku.
- Zgaszenie kapliczki: bitwa ze strażą, potem kapliczka gaśnie, Alert spada, a heks i jego okolica stają się terytorium hydry z trwałą mgłą (Mist tam nie zanika). Tak rośnie dominacja hydry nad powierzchnią.
- Zakon próbuje rozpalać kapliczki na nowo: oddziały Torchbearers idą po mapie do zgaszonych kapliczek. Można je przechwycić.
- Gdy zgaśnie dość kapliczek (roboczo: wszystkie), zamek staje się celem ostatecznego szturmu. Zgaszenie Wiecznego Płomienia to jedno z zakończeń gry: mgła kładzie się na całej krainie.

### 5.8 Technicznie
Współrzędne osiowe (axial q, r), heksy pointy-top, algorytmy według przewodnika Red Blob Games „Hexagonal Grids". Wszystkie operacje na heksach (sąsiedzi, dystans, zasięg, linia wzroku, zamiana piksel↔heks) w czystym TypeScripcie, pokryte testami.

### 5.9 Widok mapy
Decyzja Piotra z 2026-11-07:
- Zoom kółkiem myszy i dwoma palcami (od M7) oraz przełącznik **Blisko / Daleko**: przycisk na mapie i opcja w menu, zapamiętane w ustawieniach. Blisko (roboczo 2×): hydra duża, około 10 heksów w poprzek ekranu. Daleko (roboczo 0,6×): hydra mała, około 35 heksów w poprzek.
- Przy oddaleniu ikony miejsc i wrogów rosną względem terenu, jak w Heroes, żeby nie znikały.

## 6. Walka (warstwa taktyczna)

### 6.1 Zasady ogólne
- Bitwy są rzadsze niż w pierwszym planie, ale ważne. (Decyzja Piotra z 2026-10-04: fabularny roguelite.)
- Osobna scena: plansza z heksów widziana pod skosem (jak plansza w Into the Breach, tylko z heksów), generowana z szablonu zależnego od terenu heksu (zalana jaskinia, krypta, pole we mgle, dziedziniec kapliczki itd.). Postacie stoją na swoich polach i lekko się poruszają, także wtedy, gdy nic nie robią.
- Czas rzeczywisty z pauzą (jak w FTL). Bitwa zaczyna się w pauzie. Spacja to pauza: w pauzie wydajesz rozkazy, po wznowieniu wszystko się dzieje. Prędkości gry: 1× i 0,5×.
- Symulacja walki działa w stałym kroku (20 tików na sekundę), niezależnie od liczby klatek. Pauza to po prostu zatrzymanie tików.
- Ruch po heksach. Każdy człowiek zajmuje jeden heks i przechodzi z heksu na heks, a krok trwa określony czas. Zasięgi ataków i efektów liczone są w heksach. (Decyzja po playteście M1; wcześniej ruch był swobodny.)

### 6.2 Hydra w walce
- **Body:** duże, wolne, z własnym HP. Zajmuje 7 heksów (środek i sześć dookoła) i zaczyna bitwę na środku planszy, więc ludzie mogą je otoczyć, a głowy atakują we wszystkie strony. Śmierć Body to śmierć hydry i koniec pokolenia. Porusza się na rozkaz (prawy klik albo tapnięcie w wolne pole), krok po kroku i tylko wtedy, gdy pola, na które wchodzi, są wolne.
- **Heads:** każda głowa to jednostka z HP, klasą, poziomem, imieniem i przypadłością. Głowy nie zajmują heksów: wyrastają dookoła Body. Głowa atakuje tylko w zasięgu szyi od Body, liczonym w heksach; zasięg to jedna z rzeczy, które odróżniają klasy głów. Ma atak podstawowy i umiejętności z czasem odnowienia. Atak podstawowy działa sam, gdy wróg wejdzie w zasięg (wyjątek: Lick Tendera sam leczy też najbardziej ranną głowę, §6.9). Umiejętności używa tylko gracz, kliknięciem; głowa nigdy nie użyje ich sama.
- Szyje rysowane proceduralnie jako łańcuch segmentów od Body do pozycji głowy, więc głowa widocznie „sięga" do celu.
- Sterowanie: wybór głowy klawiszami 1–9 albo kliknięciem, umiejętności Q/W/E, kliknięcie celu. Rozkazy można kolejkować w pauzie. Kilka głów naraz: Ctrl albo Shift + kliknięcie w głowy lub ich karty, albo przycisk „All heads” (klawisz A); rozkaz dostają wtedy wszystkie zaznaczone. Od początku projektujemy tak, żeby dało się grać dotykiem: duży przycisk pauzy, tapnięcie wybiera, kolejne tapnięcie wskazuje cel.

### 6.3 Ścinanie, odrost, przypalanie (rdzeń gry)
- Głowa z 0 HP zostaje ścięta i zostaje po niej Stump.
- Po czasie odrostu (8 s, decyzja Piotra z 2026-10-23) z kikuta wyrastają **dwie Hatchling Heads**: poziom 1, losowa klasa z odblokowanej puli, losowa przypadłość, wygenerowane imię. Liczba głów nigdy nie przekracza 9.
- Człowiek z ogniem (Torchbearer, zaklęcia ognia) może **przypalić** kikut: stoi przy nim kilka sekund („kanałuje"). Przypalony kikut nie odrasta do końca bitwy i zostaje blizną, którą leczy odpoczynek w leżu albo kapliczka.
- Głowy zbierają doświadczenie między bitwami i na poziomach 3 i 5 wybierają specjalizację (jak w Tomb Guard). Stracić weterana boli, ale w zamian dostajesz dwie młode głowy. To jest główne napięcie gry.

### 6.4 Klasy głów
Komplet to 9 klas (decyzja Piotra z 2026-10-04). Głowy dzielą się na trzy grupy: jedne przygotowują cel (nakładają status), drugie go kończą, trzecie pilnują hydry. Przygotowują: Acid Spitter, Mist Breather, Screamer, Strangler i Lantern. Kończą: Biter i Glutton. Pilnuje hydry: Tender. The Spare robi, co chce. Dobra drużyna ma po trochu z każdej grupy, a pauza służy do składania ich w odpowiedniej kolejności. Umiejętności każdej klasy są w §6.9.

- **Biter:** walka wręcz, duże obrażenia. Odpowiedź na rycerzy (razem z kwasem) i Tithe Collectora. Charakter: dumny prostak, dla którego każdy problem to problem niedostatecznie pogryziony. *„I bit him. You're welcome."*
- **Acid Spitter:** atak z dystansu, obrażenia w czasie, zdziera pancerz. Odpowiedź na rycerzy i Brazier Bearera. Charakter: zadufany pedant, poprawia inne głowy i liczy, ile pancerza już zjadł. *„Corrosion is a process. You wouldn't understand."*
- **Mist Breather:** tworzy chmury mgły na arenie. Hydrę w chmurze trudniej trafić, ludzie w niej zwalniają, a ogień w chmurze słabnie. Odpowiedź na Torchbearera, Brazier Bearera i Crossbowmana. Charakter: senny poeta, mówi z przerwami i przysypia w środku zdania. *„Everything is... softer... in the mist."*
- **Screamer:** obszarowy strach i ogłuszenie, przerywa kanałowanie (w tym przypalanie). Odpowiedź na Torchbearera i Censer Priesta. Charakter: diwa, mówi wielkimi literami i obraża się, gdy krzyczy ktoś inny. *„I WAS NOT SHOUTING. THIS IS MY INSIDE VOICE."*
- **Glutton:** zjada powalonych ludzi, leczy Body, je też ogień. Odpowiedź na Brazier Bearera i Torchbearera. Charakter: smakosz, ocenia ludzi jak dania, a Zakon jak restaurację. *„Is he seasoned? He smells seasoned."*
- **The Spare:** bezużyteczna głowa. Nic nie robi, czasem robi coś absurdalnego. Jeśli dożyje, ma najlepsze specjalizacje w grze. Charakter: zagubiona i życzliwa, pewna, że pomaga. *„Hello. Am I a head? I think I'm a head."*
- **Strangler:** najdłuższa szyja w grze: chwyta, trzyma i przyciąga ludzi. Odpowiedź na Crossbowmana, Tithe Collectora, Censer Priesta i szarżę rycerza. Charakter: cichy, uprzejmy dusiciel, przeprasza, kiedy dusi. *„Shh. Just a little squeeze."*
- **Tender:** leczy głowy, przyspiesza odrost i broni kikutów przed przypaleniem. Odpowiedź na Torchbearera i Headhuntera. Charakter: troskliwa i bardzo upierdliwa niania, do wszystkich mówi „dear”, także do ludzi, których liże. *„Who did this to your neck? Sit still, Kevin."* (Kevin to inna głowa z tej samej bitwy.)
- **Lantern:** wabi ludzi fałszywym światłem. Odpowiedź na Torchbearera, Censer Priesta i Crossbowmana. Charakter: fałszywy kaznodzieja, mówi łagodnie i namaszczenie. *„Come closer, brother. The light forgives."* Zakon bierze każde światło za znak z niebios: *„A sign! Brother, a sign!"*

Pula głów (decyzja Piotra z 2026-10-23, M2a): na razie z odrostu losuje się każda z dziewięciu klas. Odblokowania klas (odblokowania konta, §12) dopniemy później; sposób odblokowania: `TODO(design)`.

### 6.5 Synergie i combosy
- Głowy działają najlepiej razem. Ataki mają **tagi** (bite, acid, mist, scream, devour, coil, lick, light), a trafienia nakładają na ludzi **statusy** (Corroded, Terrified, Soaked, Stunned, Seized, Entranced). Combo powstaje, gdy atak z odpowiednim tagiem trafi cel z odpowiednim statusem albo gdy dwie głowy trafią ten sam cel w krótkim oknie czasu (roboczo 1,5 s).
- **Seized:** człowiek owinięty szyją Stranglera nie chodzi, nie atakuje i nie kanałuje, a pozostałe głowy zadają mu o 25% więcej. Chwyt pęka, gdy Strangler oberwie (roboczo 8 obrażeń).
- **Entranced:** człowiek stoi i wpatruje się w światło Lanterna, nie atakuje i nie kanałuje. Każde obrażenie go budzi. Censer Priest zdejmuje go jak każdy status.
- Pauza jest do tego stworzona: zatrzymujesz walkę, ustawiasz kolejność ataków kilku głów, puszczasz i patrzysz, jak się składają. To główna umiejętność gracza, tak jak w Tomb Guard.
- Combo ma być widać i czuć: nazwa wyskakuje nad celem, krótkie spowolnienie, czasem komentarz głów (*„That was my idea." / „It was not."*).
- Combosy (siedem pierwszych i dwanaście dodanych 2026-10-04):

| Combo | Jak | Efekt |
|---|---|---|
| Corrode & Crush | Acid Spitter nakłada Corroded, potem Biter gryzie | duże obrażenia, pancerz celu pęka na stałe |
| Acid Fog | kwas wpluty w chmurę Mist | chmura przez kilka sekund zadaje ludziom obrażenia |
| Smother | chmura Mist na Torchbearerze | pochodnia gaśnie, przez kilka sekund nie przypali kikuta |
| Panic Feast | Glutton na celu z Terrified i niskim HP | zjada go od razu, bez powalania |
| Echo Scream | dwa Screamery krzyczą w odstępie do 1 s | podwójny zasięg ogłuszenia; głowy kłócą się, która była głośniej |
| Pincer | dwa Bitery gryzą ten sam cel z przeciwnych stron | cel się przewraca |
| Twin Bond | dwie głowy z tego samego kikuta atakują ten sam cel | premia do obrażeń; gdy jedna zginie, druga wpada losowo w szał albo w żałobę |
| Hold Still | Biter gryzie cel Seized | podwójne obrażenia, chwyt trwa 1 s dłużej |
| Room Service | Glutton na celu Seized z HP poniżej 50% | zjada go od razu |
| Wrung Out | Coil na celu Soaked | dodatkowe obrażenia, po puszczeniu Stunned 2 s |
| Voices in the Fog | krzyk w chmurę mgły | wszyscy w chmurze Terrified 3 s, rycerze Stunned 1 s |
| Brittle | Sonic Crack w cel Corroded | pancerz pęka na stałe i odpryski ranią ludzi obok |
| Pickled | Glutton zjada cel Corroded | podwójne leczenie Body |
| Slobber | Lick w cel Soaked | cel się poślizguje, Stunned 2 s |
| Rude Awakening | krzyk w cel Entranced | Stunned 3 s, działa też na rycerzy |
| Anointing | kwas w cel Entranced | Zakon bierze kwas za święty olej: trans trwa dalej, Corroded 2× dłużej |
| Marsh Light | Beacon w chmurze mgły | wabi o 2 heksy dalej, a Torchbearer, który wejdzie, gubi pochodnię |
| Sanctuary | Beacon przy ludziach Terrified | uciekają do światła i klękają (Entranced) |
| Triplet Bond | trzy głowy z jednego kikuta w ten sam cel | większa premia niż Twin Bond |

- Kto na czym robi combo:
  - Corroded (nakłada Acid Spitter): Biter robi Corrode & Crush, Screamer Brittle, Glutton Pickled.
  - Mgła i Soaked (Mist Breather): Acid Spitter robi Acid Fog, Screamer Voices in the Fog, Strangler Wrung Out, Tender Slobber, Lantern Marsh Light. Sama chmura na Torchbearerze to Smother.
  - Terrified (Screamer): Glutton robi Panic Feast, Lantern Sanctuary.
  - Seized (Strangler): Biter robi Hold Still, Glutton Room Service.
  - Entranced (Lantern): Screamer robi Rude Awakening, Acid Spitter Anointing.
  - Bez statusu: Pincer (dwa Bitery), Echo Scream (dwa Screamery), Twin Bond i Triplet Bond (głowy z jednego kikuta).
- Każda głowa ma co najmniej dwa combosy, a każdy status co najmniej dwóch odbiorców. Żadna głowa nie gra sama.
- Próbki komentarzy po combo:
  - Hold Still. STRANGLER: *„I've got him."* BITER: *„I know. I can see him."*
  - Pickled. GLUTTON: *„Marinated. Thank you."* ACID SPITTER: *„It's called corrosion."*
  - Anointing. TORCHBEARER, rozpuszczając się: *„Holy oil! I am anointed!"*
  - Triplet Bond, gdy jedna głowa zginie: *„That was your fault." / „It was nobody's fault." / „It was your fault."*
- The Spare w dowolnym combo dokłada losowy, absurdalny efekt.
- Specjalizacje, mutacje i zaklęcia mogą dodawać nowe combosy i wzmacniać istniejące.
- Zakon ma kontry: Censer Priest zdejmuje statusy, Brazier Bearer rozprasza mgłę, rycerze są odporni na strach, a Headhunter rozbija chwyt Stranglera i poluje na kruchą Tender.
- Combosy żyją w danych (JSON): warunki (status, tagi, okno czasu, klasy głów) i efekt. Nowy combo to nowy wpis, bez zmian w kodzie.
- Odkryte combosy trafiają do kodeksu, nieodkryte widać jako „???". To zachęca do eksperymentów w kolejnych runach.

### 6.6 Ludzie: Zakon Wiecznego Ognia
- **Man-at-Arms:** podstawowy zbrojny Zakonu.
- **Headhunter:** topór, premia do obrażeń przeciw głowom, poluje właśnie na nie.
- **Torchbearer:** brat świecki z pochodnią, przypala kikuty, cel priorytetowy. Przestrzega godzin zakonnych, więc czasem przerywa walkę, żeby odmówić modlitwę o pełnej godzinie.
- **Crossbowman:** atak z dystansu.
- **Censer Priest:** rozwiewa mgłę, zdejmuje statusy, wzmacnia sojuszników.
- **Brazier Bearer:** stawia kosze żarowe, które wysuszają arenę (na suchym Body zwalnia) i rozpraszają chmury mgły.
- **Tithe Collector:** jeśli ucieknie z areny, zabiera dziesięć procent twoich zasobów. Wystawia pokwitowanie.
- **Knight of the Eternal Flame:** pancerny, szarżuje, odporny na strach.
- **Bossowie:** Mistrzowie Zakonu, na końcu Wielki Mistrz strzegący Wiecznego Płomienia.

W M3 (decyzja Piotra z 2026-10-23) od progu Alertu 75 do Zakonu dołączają Crossbowman, Tithe Collector i Knight of the Eternal Flame. Censer Priest i Brazier Bearer przychodzą w M4, razem z mgłą na powierzchni.

### 6.7 Teren areny
Woda (Body szybsze, powolne leczenie), błoto, suchy grunt (Body wolniejsze), chmury Mist, kosze żarowe.

### 6.8 Koniec bitwy
- Wygrana: wszyscy ludzie martwi albo uciekli. Przegrana: śmierć Body.
- Odwrót: Body wychodzi krawędzią areny, ucieczka z karą.
- Po bitwie: doświadczenie, łupy, jeńcy. Jeńca można zjeść (Bones, leczenie) albo przesłuchać (dialog, informacja, odsłonięcie fragmentu mapy).
- Stan głów (ścięte, nowe, blizny, doświadczenie) przechodzi na mapę.

### 6.9 Umiejętności i drzewko talentów
- Każda głowa ma atak podstawowy, 3 umiejętności (skille) i umiejętność ostateczną (ult). Na bitwę wybiera się 2 z 3 skilli (klawisze Q i W). Ult (klawisz E) jest dostępny, jeśli hydra znajdzie odpowiednie zaklęcie albo kapliczkę. (Decyzja Piotra z 2026-10-04; wcześniej 2–4 umiejętności i 1–2 na bitwę.)
- Hydra ma dwa drzewka talentów, The Flesh i The Song (§12.1, decyzja Piotra z 2026-12-23). Rozwija się w nich całą hydrę: mutacje, ruch, regenerację, słuch. Ulepszanie skilli głów i specjalizacje jeszcze nie są zaprojektowane; mogą dojść później jako czwarta gałąź The Flesh, gdy zmieni się model bitwy.
- Liczby niżej są robocze i trafią do danych (`src/data/`), nie do kodu.

**Biter**
- Atak **Bite:** zasięg 2, wręcz.
- **Crunch:** jedno ugryzienie za 2,5× obrażeń.
- **Lockjaw:** wgryza się i trzyma cel w miejscu 3 s. Cel dalej walczy, ale nie chodzi i nie ucieknie (Tithe Collector).
- **Thrash:** szarpie celem i odrzuca go o 2 heksy. Jeśli cel wpadnie na innego człowieka, obaj są Stunned 1 s.
- Ult **Frenzy:** przez 6 s gryzie 3× szybciej, a każde zabójstwo leczy go o 10 HP.

**Acid Spitter**
- Atak **Spit:** zasięg 5, nakłada Corroded.
- **Acid Pool:** kałuża kwasu na heksie i sześciu sąsiednich na 6 s. Kto w niej stoi, jest Corroded.
- **Melt:** zdejmuje celowi cały pancerz na 8 s. Pochodnia celu gaśnie.
- **Spray:** wachlarz plwociny, Corroded na najwyżej 3 celach.
- Ult **Acid Rain:** przez 6 s kwas pada na całą arenę: wszyscy ludzie są Corroded, kosze żarowe gasną, a chmury mgły zamieniają się w Acid Fog.

**Mist Breather**
- Atak **Breath:** zasięg 3, zostawia chmurę mgły (promień 1, 6 s, ludzie w niej są Soaked).
- **Fog Bank:** duża chmura (promień 2) na 10 s. Kusznicy nie widzą przez nią celu.
- **Douse:** gasi kosz żarowy albo pochodnię, a heks pod nim na 10 s staje się wodą.
- **Drift:** przesuwa wszystkie swoje chmury o 2 heksy w wybraną stronę.
- Ult **Great Fog:** mgła na całej arenie przez 10 s.

**Screamer**
- Atak **Screech:** zasięg 3, Terrified 1,5 s, przerywa kanałowanie, w tym przypalanie.
- **Howl:** strach w promieniu 2 wokół celu, Terrified 3 s. Rycerze są odporni.
- **Sonic Crack:** fala w stożku, Stunned 2 s. Działa też na rycerzy.
- **Rally Cry:** pozostałe głowy atakują o 25% szybciej przez 5 s.
- Ult **Banshee Wail:** Terrified 4 s na całej arenie, rycerze Stunned 1 s, każde kanałowanie przerwane, kadzielnice Censer Priestów pękają.

**Glutton**
- Atak **Gnaw:** zasięg 2, wręcz. Powalonego człowieka zjada i leczy Body.
- **Gulp:** od razu zjada człowieka poniżej 30% HP (rycerza poniżej 15%).
- **Eat Fire:** zjada pochodnię albo kosz żarowy. Ogień gaśnie, a Glutton dostaje zgagi i traci trochę HP.
- **Regurgitate:** wypluwa zbroję zjedzonego człowieka: duże obrażenia i Stunned 2 s. Jeden ładunek z każdego posiłku.
- Ult **Bottomless:** przez 8 s sam zjada każdego człowieka w zasięgu, który ma poniżej 30% HP. Potem śpi 4 s.

**The Spare**
- Atak **Nibble:** zasięg 1. Zwykle nic nie robi, czasem daje losowy efekt (np. cel jest Stunned, bo się zdziwił).
- Cecha bierna **Bad Idea:** raz na bitwę, w losowym momencie i nigdy w pauzie, przejmuje sterowanie na 2 s i wydaje losowy rozkaz.
- **Copycat:** powtarza ostatni skill innej głowy z połową siły. Może przez to odpalić combo.
- **Be Adorable:** ludzie w promieniu 2 przestają walczyć na 2 s. Rycerze też, bo są dobrze wychowani.
- **Rummage:** wyciąga z bagna losową rzecz: garść ślimaków (leczy głowę), zgniłe jajo (chmura, Stunned), rybę (Glutton się cieszy) albo kamień (nic).
- Ult **Multiheadeverse:** losowo działa albo nie. Gdy działa, przy każdym człowieku na chwilę pojawia się półprzezroczysta głowa z innego wymiaru: duże obrażenia, a słabszych rozrywa. Gdy nie działa, głowy się pojawiają, rozglądają, przepraszają i znikają.
- Specjalizacje z poziomu 5, najlepsze w grze, powstaną razem z drzewkiem talentów.

**Strangler**
- Atak **Lash:** zasięg 4, najdłuższa szyja w grze.
- **Coil:** owija cel szyją, Seized 3 s.
- **Yank:** przyciąga cel o 3 heksy w stronę Body, np. kusznika z tylnej linii prosto pod zęby Bitera.
- **Toss:** rzuca trzymanym człowiekiem o 3 heksy. W innego człowieka: obaj są Stunned 2 s. W kosz żarowy: kosz się przewraca i gaśnie. Można też wrzucić go w chmurę mgły albo w kałużę kwasu.
- Ult **Great Squeeze:** chwyta naraz do 3 ludzi na 5 s, a ich pancerz pęka na stałe.

**Tender**
- Atak **Lick:** zasięg 2. Sama liże najbardziej ranną głowę i ją leczy (wyjątek od §6.2). Gdy nikt nie jest ranny albo gdy wskażesz człowieka, liże człowieka: prawie bez obrażeń, ale z tagiem lick.
- **Mend:** leczy głowę o 40% HP i zdejmuje z niej złe efekty.
- **Kiss It Better:** kikutu nie da się przypalić przez 6 s, a postęp przypalania wraca do zera.
- **Hurry Up:** wybrany kikut odrasta 2× szybciej.
- Ult **Triplets:** najbliższy odrost daje 3 głowy zamiast 2. Limit 9 głów zostaje.
- Słabość: mało HP, więc Headhunter jest dla niej groźny, a Torchbearer przypali kikut, jeśli spóźnisz się z Kiss It Better.

**Lantern**
- Atak **Flash:** zasięg 3, Entranced 1 s.
- **Beacon:** zapala światło na heksie na 6 s. Ludzie w promieniu 3 idą do niego i klękają (Entranced).
- **Miracle:** jeden człowiek Entranced na 5 s. Przerywa przypalanie i modlitwę.
- **Flare:** rozbłysk w promieniu 2, Entranced 2 s. Kusznicy przez 4 s pudłują co drugi strzał.
- Ult **Procession:** wszyscy ludzie poza rycerzami i bossami idą gęsiego i śpiewając na wskazany heks, np. do kałuży kwasu albo w chmurę mgły.

## 7. Leże i królestwo

- Leże to heks-baza. Tam hydra odpoczywa (leczenie, usuwanie blizn), znosi jaja, buduje komnaty i zarządza głowami (specjalizacje).
- Zasoby (trzy, to decyzja ostateczna): **Muck** (budowa), **Moisture** (paliwo mgły), **Bones** (jaja i wzrost, w tym formy drzewka The Flesh). Bones są z ludzi, ale od 2026-12-23 także ze szczątków na mapie, Cinderkin, zwierząt z eventów i ciekawostek, żeby drzewko nie pchało do walki (§12.1).
- Oprócz zasobów jest **Resonance**: pierścień postępu drzewka The Song (§12.1), jak doświadczenie. Nie jest czwartym zasobem: nie leży na górnym pasku, nie wydaje się go na mapie i nikt go nie zabiera (decyzja Piotra z 2026-12-23).
- **Jaja** kosztują Bones i Muck i czekają w leżu, aż hydra każe im się wykluć (decyzja Piotra z 2026-10-23). Wykluwanie trwa roboczo 3 tury, a młode to **Broodling**: obrońca w bitwie o leże albo zwiadowca na mapie (mały żeton, odsłania teren, może zginąć). Niewyklute jaja to kandydaci na następne pokolenie, więc każdy Broodling to jedna następczyni mniej.
- **Komnaty** buduje się na Nest Sites w sąsiedztwie leża, każda poszerza terytorium (jak granice w Cywilizacji): Brood Pool (więcej jaj), Mist Well (więcej Moisture), Bone Pit, Trophy Wall (morale), Shrine Grotto.
- Bitwa obronna toczy się na arenie leża, z Broodlingami i efektami komnat. Przegrana obrona oznacza, że Zakon niszczy jaja i komnaty, łącznie z możliwością zniszczenia wszystkich jaj. Komnaty nie wchodzą do M3 (decyzja Piotra z 2026-10-23), więc do tego czasu bitwa obronna toczy się bez ich efektów.

## 8. Alert (czujność Zakonu)

- Skala 0–100. Rośnie przede wszystkim od tego, co hydra robi: odkrywanie nowych heksów (bardzo mało), otwieranie kapliczek i Spell Caches, bitwy, posłańcy docierający do zamku, pokazywanie się na powierzchni. Sam upływ tur podnosi go minimalnie albo wcale.
- Podziemia mają być miejscem długich wypraw. **Cel balansu:** gracz odkrywa roboczo 40–80 heksów podziemi, zanim pierwsza wyprawa ruszy na leże. Presja ma być tłem, nie stoperem.
- Progi: częstsze patrole, potem wyprawy na leże, potem nowe typy wrogów, a przy 100 Great Burning, czyli boss aktu. Roboczo (decyzja Piotra z 2026-10-23): 25, 50, 75 i 100, zaznaczone na pasku Alertu.
- Sama bitwa podnosi Alert mniej niż do M3; więcej daje posłaniec, który z niej ucieknie i dotrze do Passage (roboczo +8) (decyzja Piotra z 2026-10-23).
- Spada po zgaszeniu kapliczki Płomienia, przechwyceniu posłańców i w niektórych eventach (heretycki mnich rozpowiada, że potwór z bagien to tylko przypowieść).
- Pasek Alertu jest zawsze widoczny.

## 9. Generator podziemi i zmienność runów

- Generator jest deterministyczny, działa z ziarna (seed). Wszystkie losowania w symulacji idą przez własny generator liczb losowych z ziarnem, nigdy przez `Math.random()`.
- Seed jest widoczny w menu pauzy, a parametr URL `?seed=` odtwarza run (do testów i do dzielenia się mapą ze znajomymi).
- Podziemia są duże (roboczo promień 40, czyli 4921 heksów w akcie 1, skala średniej mapy Heroes; do 2026-11-07 promień 20), bo eksploracja jest podstawą gry (§5.1).
- Biomy podziemi: Flooded Caves, Root Tangle, Old Crypts (ludzkie katakumby), Salt Mines (sucho i groźnie), Fungal Deeps.
- Powierzchnia ma osobny generator: zamek z katedrą Wiecznego Płomienia na wzgórzu po przeciwnej stronie, kapliczki Płomienia rozsiane po krainie, wsie, pola, las, rzeka, obozy Zakonu. Mgła startowo tylko przy wyjściach z Passages.

### 9.1 Kształt świata (od M2c)
Decyzja Piotra z 2026-10-04, szczegóły i schemat w dokumencie Claude „Hydra: generator świata (M2c)”. Generator działa jak w Terrarii: stały szkielet, a reszta losowana od nowa w każdym pokoleniu. Gracz uczy się reguł, nie mapy.
- **Kroki:** szkielet pierścieni, pasy skał, jaskinie, kręte korytarze, ślepe zaułki, biomy, progi, wyjątkowe miejsca, obiekty, dekoracje i podpowiedzi, walidator. Świat, który łamie regułę, losuje się od nowa z kolejnym ziarnem.
- **Pierścienie** (§5.1): granice falują o 2–3 heksy i bywają przesunięte względem leża, więc w jedną stronę do następnego pierścienia jest blisko, w inną daleko. Pierścień ma co najmniej 3 heksy szerokości.
- **Jaskinie i korytarze:** komory połączone krętymi korytarzami o szerokości 1–2 heksów, z kilkoma pętlami. Spotkanie w korytarzu na jeden heks to wąskie gardło.
- **Ślepe zaułki:** w każdym leży dokładnie jedna rzecz: Remains, Shrine, Rich Deposit, Guarded Hoard albo Draught Crack, później też Spell Cache (M2a) i Event (M5).

### 9.2 Biomy pierścieni
Udziały i wagi są robocze i żyją w danych.

| Pierścień | Biomy główne | Wtrącenia |
|---|---|---|
| 1 | Flooded Caves i Root Tangle, każdy 30–70% pierścienia | Old Crypts, Salt Mines |
| 2 | Old Crypts i Salt Mines, każdy 30–70% | Fungal Deeps, Flooded Caves, Root Tangle |
| 3 | Fungal Deeps | Old Crypts, Salt Mines, Flooded Caves, Root Tangle |

Wtrącenie to cała komora w obcym biomie, zawsze z jedną rzeczą z tego biomu. Ma zaskakiwać i zapowiadać, co czeka dalej.

**Biom jako kraina, jak w Terrarii** (decyzja Piotra z 2026-11-07, etap „Wielki świat”):
- **Duże, zwarte biomy:** pierścień ma 2–3 biomy po roboczo 300–800 heksów, czyli kilka ekranów każdy. Wtrącenia zostają jako zapowiedź.
- **Zapowiedź z daleka:** światło i kolor biomu prześwitują przez ciemność na jego granicy; landmarki widać przez skałę (poza niskimi, jak Sunken Oak: decyzja Piotra z 2026-12-23, `seenThroughRock` w world.json), echa słychać zza zakrętu (§9.4).
- **Moment odkrycia:** pierwszy krok w biom, którego ta hydra jeszcze nie widziała: duża nazwa biomu na ekranie, własny dźwięk tła biomu, krótka kwestia którejś głowy. Księga zapisuje, które pokolenie odkryło biom pierwsze.
- **Coś, czego nie ma gdzie indziej:** każdy biom ma własne znaleziska i jedną własną zasadę na mapie. Zasada działa tam, gdzie stoi hydra (bitwa: tam, gdzie się toczy), i gracz poznaje ją z karty nowej krainy. Liczby są robocze i żyją w danych.

**Zasady biomów** (decyzja Piotra z 2026-11-14, warianty A z dokumentu Claude „Hydra: Wielki świat, co sprawdzić”):

| Biom | Zasada na mapie |
|---|---|
| Flooded Caves | Prądy niosą hydrę za darmo w stronę nurtu (szybkie szlaki, §5.2). |
| Root Tangle | Korzenie kryją: na korzeniach patrol Zakonu zauważa hydrę dopiero z sąsiedniego heksa. Biom do skradania się. |
| Old Crypts | Krypty niosą dźwięk: echa słychać dwa razy dalej, ale każda bitwa tutaj podnosi Alert o 50% więcej. |
| Salt Mines | Sól odbija światło: wzrok +1, ale Zakon też widzi hydrę o heks dalej. |
| Fungal Deeps | Chmury zarodników dryfują co turę i zasłaniają widok. Pod chmurą Zakon widzi hydrę tylko z sąsiedniego heksa. |
- **Zajrzeć i uciec:** na dużej mapie hydra często widzi krawędź groźniejszego biomu, zanim jest na niego gotowa.

### 9.3 Thresholds
Na granicy pierścieni stoją 2–4 progi, co najmniej 1/5 obwodu od siebie. Zawsze jest wśród nich Draught Crack, więc żadna granica nie wymaga klucza.

| Threshold | Jak przejść | Od kiedy |
|---|---|---|
| Draught Crack | wygląda jak skała; przeciąg na sąsiednich heksach zdradza miejsce, a stanięcie obok odsłania szczelinę | M2c |
| Rubble Choke | kopanie przez 1–2 tury | M2c |
| Root Wall | [Biter] przegryza korzenie | M2c |
| Salt Plug | [Acid Spitter] rozpuszcza sól | M2c |
| Smouldering Seam | [Mist Breather] dusi żar mgłą | M2c |
| Sealed Door | krok mini questu | M5 |
| Cinder Bore | event przywołuje Cinderkin, które przetapiają skałę | M5 |

- Progi na klasy głów działają jak wybory w eventach wymagające klasy (§10). Z M2a dojdą progi dla nowych klas.
- Znalezisko z powierzchni albo przesłuchany jeniec może pokazać ukryty próg (M4).
- **Cinderkin** (decyzja Piotra z 2026-10-04): nie w pierścieniu 1. Pierwsze wyjście z pierścienia 1 gracz zawsze znajduje sam, potem Cinderkin mogą otworzyć jeden dodatkowy próg na run. Rój ciągnie do ciepła, więc event wymaga czegoś gorącego. Jest nieprzewidywalny: przetapia skałę w jednym z najcieńszych miejsc pasa w pobliżu, a tunel parzy przez kilka tur.

### 9.4 Miejsca, podpowiedzi i pamięć świata
- **Pula miejsc:** landmark widoczny z daleka (jeden na każdy biom główny, zawsze), lokacje biomu (1–2 na biom, losowane z jego puli) i rzadkie miejsca (0–2 na świat, każde z szansą roboczo 10–20%): **Cinder Scar** (stary tunel Cinderkin, darmowy dodatkowy próg), **The Lost Survey** (zwłoki mierników Zakonu i mapa, która pokazuje ukryty próg), **The Hushed Stair** (zamknięte schody w dół, zapowiedź głębszej warstwy).
- **Podpowiedzi:** przeciąg przy ukrytym progu i echa: na krawędzi znanej mapy jedno zdanie, które zdradza, co jest za zakrętem.
- **Świat pamięta ród (M6):** miejsca potrzebne do rozpoczętego mini questu pojawiają się na pewno, a miejsca, których ród jeszcze nie widział, mają większą szansę. Ten sam seed i ta sama wiedza rodu dają ten sam świat. Od 2026-12-30 pierwszą część pilnuje kod dla łańcuchów z §10.4: każda nowa mapa dostaje miejsce otwartego kroku na jego poziomie, a test sprawdza to na 1000 seedach.
- **Świat zmienia się w trakcie gry:** zawał odcina korytarz, woda podtapia przejście, Cinderkin wytapiają nowe. Przyjdzie z eventami (M5) i Zakonem (M3).

### 9.5 Rozmieszczenie obiektów
- leże w środku mapy,
- kapliczki nie bliżej niż N heksów od leża,
- co najmniej 2 Passages na powierzchnię: jeden w pierścieniu 1, drugi w pierścieniu 2 albo 3, więc powierzchnia bywa ryzykownym objazdem (M4),
- siła spotkań zależy od pierścienia, gęstość od biomu,
- Spell Caches preferują ślepe zaułki (nagroda za eksplorację).

### 9.6 Zmienność runów
- Warstwy zmienności: układ mapy, rozmieszczenie obiektów, pula eventów, przypadłości nowych głów, skład wypraw Zakonu oraz jeden losowy **modyfikator runu**:
  - Drought: mgła zanika szybciej.
  - Wet Year: więcej wody, więcej Moisture.
  - A Generous Bequest: Zakon dostał spadek. Więcej wrogów, lepsze łupy.
  - Plague of Frogs: do ustalenia, ma być dziwnie.
  - Feast of Saint Cinder: Zakon świętuje, Alert rośnie wolniej.
  - Mycelium Bloom: wtrącenia Fungal Deeps w każdym pierścieniu, także w pierwszym.
  - Old Workings: stary szyb Zakonu przecina pierścienie 2 i 3 prostym korytarzem. Darmowy próg, ale wzdłuż szybu więcej spotkań z Zakonem.
- **Modyfikatory to odblokowania konta** (decyzja Piotra z 2026-10-21, M6): każde pokolenie losuje jeden z modyfikatorów odblokowanych na koncie. Modyfikator odblokowuje proste wyzwanie z danych, np. dojdź do 3. pierścienia.
- **Zwykły rok** (decyzja Piotra z 2026-10-23): w losowaniu jest też rok bez modyfikatora, jako jedna z równych opcji (szansa w danych). Dzięki temu modyfikator zostaje wydarzeniem, a nie stałym stanem świata, nawet gdy odblokowany jest tylko jeden.
- Walidator: test generuje co najmniej 1000 seedów i sprawdza reguły z tej sekcji: każdy pierścień osiągalny od leża bez kluczy, liczby progów i obiektów, żaden ślepy zaułek nie jest pusty, szerokość pierścieni, częstość rzadkich miejsc, brak kolizji obiektów i ten sam świat z tego samego seeda.

## 10. Eventy

- Jak w Tomb Guard: tekst i wybory z ryzykiem i nagrodą. Niektóre wybory wymagają głowy danej klasy, niektóre kosztują zasoby, niektóre to hazard.
- Eventy żyją w danych (JSON): warunki (warstwa, biom, akt, zakres Alertu, obecne klasy głów), wybory, wyniki (zmiany zasobów, przypadłość, mutacja, nowa głowa, bitwa, dialog, odsłonięcie mapy, przedmiot).
- **Mini questy** (decyzja Piotra z 2026-10-04): krótkie łańcuchy eventów przypięte do miejsc i postaci. Kolejny krok odblokowuje flaga z poprzedniego, a postęp przechodzi na kolejne pokolenia. Jak działają: §10.4.
- **Zdarzenia świata** (decyzja Piotra z 2026-12-30): na początku nowej tury świat czasem sam coś robi wokół hydry, zależnie od poziomu i biomu, np. zawał tunelu, przybierająca woda, chmura zarodników, procesja kultystów, dzwony Zakonu, Cinderkin spod ziemi, mgła znad rzeki. Zdarzenie zmienia mapę albo hydrę, a nie jest samym tekstem. Nie dzieje się co turę i nie powtarza się z rzędu, a groźniejsze najpierw dają znak (turę wcześniej). Zasady świata obowiązują i tu: Zakon tylko na powierzchni i na -1/-2, na -1/-2 nic nie zdradza Hushed, w miejscu ciszy pieśń nic nie dodaje. Liczby i teksty w `src/data/worldEvents.json`, wartości robocze `TODO(design)`.
- Przykład tonu i struktury:

> *A novice of the Order of the Eternal Flame is inspecting your swamp for heresy. He has a checklist.*
> - **Eat him.** +Bones, Alert +5.
> - **[Screamer] Answer his questions.** He faints. Alert −5.
> - **Ask about indulgences.** −20 Muck. Gain *Indulgence*: once per run, an Expedition turns back while your case is under review.

### 10.1 Pieśń w głowach: szaleństwo

Decyzja Piotra z 2026-12-28 (wariant 1 z propozycji Claude o mechanikach bez walki). Cel: run ma stawkę i napięcie także wtedy, gdy walk jest mało (§16, tryby gry). Zagrożenie bierze się z lore, a głowy są drużyną także bez bitew (filar 1).

- **Jeden pasek dla całej hydry** (decyzja Piotra z 2026-12-28, po uwadze, że dziewięć liczników przytłoczy gracza): to **Fraying** z drzewka The Song (§12.1). Rośnie od wersów Dissonance, głosu Węża, grzybni, ruin Hushed i głębszych poziomów (im niżej, tym szybciej). Spada przy *Bliss*, w niektórych eventach, w leżu i w miejscach ciszy.
- **Skutki trafiają w głowy.** Gdy pasek przekroczy próg, pieśń siada na jednej głowie, tej, która ostatnio najwięcej słuchała. Głowa dostaje obsesję (np. ciągnie hydrę w stronę jakiegoś miejsca, czegoś się boi), widoczną jako mała ikonka na portrecie. Obsesja daje też nowe, szalone wybory w eventach.
- **Głowa nigdy nie przepada przez szaleństwo** i dalej otwiera eventy swojej klasy, więc żaden quest nie zamyka się przez obsesję (jak rasy załogi w FTL).
- Obsesję zdejmuje odpoczynek w leżu albo Old Mother Toad. Odpoczynek w leżu obniża też trochę pasek (decyzja Piotra z 2026-12-29).
- **Pełny pasek najpierw osłabia, a dopiero później zabija** (decyzja Piotra z 2026-12-29, jak stres w Darkest Dungeon; zastępuje śmierć od razu przy pełnym pasku). Pełny pasek daje stan *Lost in the Song* (osłabienie, np. mniej ruchu i wzroku). Jeśli pasek jest pełny przez kilka tur z rzędu, hydra odchodzi za pieśnią. Gdy pasek spadnie poniżej pełnego (leże, Bliss, eventy), stan znika, a licznik tur liczy się od nowa. W trybie z małą liczbą walk to jest główna śmierć (§16).
- **Miejsca ciszy** (decyzja Piotra z 2026-12-30): tam, gdzie fale pieśni się znoszą, jest cisza. Dopóki hydra w niej stoi, pieśń nie dokłada Fraying, a pasek spada: na naturalnej linii ciszy o 1 na turę przez najwyżej 3 tury, w pokoju bez echa Hushed o 2 na turę przez 2 tury, a pokój zdejmuje też najnowszą obsesję. Pierwszy krok kończy ciszę, a każde miejsce działa raz. Cena: w ciszy Wąż nie mówi, a medytacja nie daje Resonance. Cisza ratuje też hydrę *Lost in the Song*, bo pasek spada poniżej pełnego. Miejsca ciszy są dopiero od -3 w dół, bo wyżej pieśń prawie nie dokłada do paska, a leże jest blisko (gdzie stoją: §5.1).
- `TODO(design)`: progi, liczby, lista obsesji, ile obsesji naraz, osłabienie przy pełnym pasku i liczba tur do śmierci, ile zdejmuje odpoczynek, ile dają miejsca ciszy.

### 10.2 Relikty i proroctwo

Decyzja Piotra z 2026-12-28 (wariant 3 z tej samej propozycji). Cel: każdy run buduje inną hydrę i ma własny cel, jak w FTL i Hadesie.

- **Relikty:** eventy i ciekawostki dają relikty, które zmieniają zasady runu. Przykłady robocze: *Tuning Fork* (z urwiska widać poziom niżej), *Drowned Bell* (przy hazardzie widać szanse). Zestawy reliktów dają combo, tak jak głowy (§6.5). Relikty Hushed dopiero od poziomu -3, żeby nie zdradzić ich za wcześnie (§5.1); wyżej relikty kultystów, Zakonu i bagna.
- **Proroctwo:** na start każdego pokolenia Wąż daje jedno niejasne proroctwo, czyli cel runu, np. *"Drink where the salt weeps."* Spełnione daje rodowi mutację (§12).
- Relikty przepadają razem z hydrą, jak w FTL, ale kodeks pamięta każdy znaleziony (decyzja Piotra z 2026-12-28).
- Niespełnione proroctwo niczego nie odbiera, po prostu nie daje mutacji (decyzja Piotra z 2026-12-28).
- `TODO(design)`: ile reliktów hydra niesie naraz, lista reliktów i zestawów, jak gracz rozpoznaje miejsce z proroctwa.

### 10.3 Pamięć ras

Decyzja Piotra z 2026-12-30 (wariant 3 z propozycji „Hydra: niszczenie wiosek i pamięć ras”). Świat pamięta, jak hydra traktuje każdą rasę, bez nowego paska na ekranie.
- Gra po cichu liczy krzywdy i łaski wobec każdej rasy: ludzi z powierzchni (zniszczone wsie, zjedzeni), kultystów (zjedzeni albo oszczędzeni i wysłuchani), Hushed (rozbite maszyny i relikty albo wysłuchane) i Cinderkin (zabrane albo dane ciepło). Wybory w wydarzeniach mówią, co liczą.
- Po progach ustawiają się flagi, a flagi zmieniają świat: inne wydarzenia, kwestie głów i Old Mother Toad, reakcje frakcji. Przykłady robocze: po kilku ruinach wsie pustoszeją przed hydrą, a chłopi zostawiają ofiary na skraju mgły; zjadani kultyści sprawiają, że Ninefold zaczynają się jej bać, a One Coil rośnie w siłę; oszczędzani dają przyjaźń Ninefold.
- **Im niżej, tym spokojniej:** nic nie jest zakazane, tylko cena rośnie z głębokością. Na górze niszczenie kosztuje Alert i leczy pieśń. Niżej kosztuje to, co najcenniejsze w grze, czyli lore i przychylność frakcji.
- Część pamięci przechodzi na córki (flagi rodu, §12): Zakon i kultyści pamiętają matkę. Hydra dostaje w Księdze Rodów przydomek od tego, co robiła najczęściej.
- Głowy komentują jak chór: jedne chwalą każdą ruinę, inne mają do niej żal.
- Progi, flagi, przydomki i teksty: `src/data/deeds.json`, `TODO(design)`.

### 10.4 Łańcuchy questów: zleceniodawcy

Decyzja Piotra z 2026-12-30 (wariant 1 „Zleceniodawcy” z propozycji „Hydra: małe łańcuchy questów”, jak chatka wieszcza w Heroes 3: Horn of the Abyss). Łańcuchy, teksty i liczby to szkic Claude w `src/data/quests.json`, `TODO(design)`.
- Łańcuch zaczyna się i kończy u zleceniodawcy, który czeka na mapie: postaci (obóz Ninefold, poborca dziesięciny, zaginieni Zakonu, Old Mother Toad) albo rzeczy (lustro Hushed). Zleceniodawca prosi o coś, co jest gdzie indziej, często na innym poziomie albo na powierzchni. 3–4 kroki, często dwa zakończenia.
- **Dziennik „Unfinished Business”** (nazwa robocza): zakładka w kodeksie, jedna linijka pod proroctwem dla śledzonego łańcucha i klawisz J. Wpis: tytuł, zleceniodawca, co zrobione, czego brakuje i gdzie szukać (nazwa poziomu, biom).
- **Znaczniki:** znane miejsce kroku ma pieczęć na mapie i na minimapie. Nieznane ma tylko podpowiedź w dzienniku (*Somewhere in the Fungal Deeps*), żeby zostało odkrywanie.
- **Powroty:** krok, do którego się wraca, to widoczny, zablokowany wybór (brak rzeczy, za mało głów, koszt) i darmowe *Leave it for now.* Miejsce czeka na mapie.
- **Głowy:** najwyżej jeden krok łańcucha wymaga konkretnej klasy głowy i zawsze jest druga droga: koszt, ryzyko albo dłuższa trasa. Kroki z liczbą głów mają progi 5, 7 i 9.
- **Bez ślepych uliczek:** każdy wpis da się skończyć. Spóźnienie albo zjedzenie zleceniodawcy daje inne zakończenie i reakcję frakcji.
- **Ile naraz:** 2–3 łańcuchy na poziom, w jednym życiu zwykle 1–3 zaczęte.
- **Śmierć hydry:** zrobione kroki zostają. Rzeczy z questów stoją na półce Old Mother Toad, więc nic nie przepada i niczego nie trzeba nosić do leża. Miejsce otwartego kroku na pewno wraca na mapę córki, na tym samym poziomie, w innym miejscu (§9.4). Przepada tylko to, co żywe albo na czas; wtedy historia skręca. Zleceniodawcy pamiętają matkę.
- **Nowy ród (roboczo, pytanie w §16):** łańcuchy fabularne (The Silent Song, The Subterranean Survey, droga w dół z Brother Wax) zostają wiedzą świata, jak mówi §12. Nowe łańcuchy kolorytu trzymają postęp we flagach rodu, więc wracają w każdym nowym rodzie, a strony kodeksu z nich zostają na zawsze. Zakres to przełącznik w `src/data/flags.json`.
- **Na start** sześć łańcuchów kolorytu: The Ninth Neck (-1 i -2, Ninefold, powroty z 5, 7 i 9 głowami), The Swamp Tithe (-1 i powierzchnia, Brother Osgar, werdykt odwołania przychodzi nawet do córki), The Last Lamp (-3, zaginieni Zakonu, paliwo z innych poziomów), Letters from Below (-4, wieś na powierzchni i z powrotem), The Other Mirror (-5, lustra nasłuchowe Hushed) i Toad's Shelf (leże, krótkie prośby Old Mother Toad). The Silent Song, The Subterranean Survey i droga w dół mają wpisy w dzienniku bez zmian w tekstach.

## 11. Dialogi (w stylu Hadesa)

- Prezentacja: przyciemnione tło, duży portret (popiersie) po lewej albo prawej, plakietka z imieniem, tekst pojawiający się litera po literze, kliknięcie przewija dalej, czasem wybór.
- Kto mówi: głowy (ich kłótnie to główny silnik komedii), Old Mother Toad (strażniczka leża i mentorka, pamięta wszystkie pokolenia, pomaga tłumaczyć głos Węża), jeńcy, Mistrzowie Zakonu (wejścia bossów), przodkowie przy zmianie pokolenia i Wielki Wąż, który mówi do głów przez sen (sekcja 1, „Świat").
- Wyzwalacze: po bitwie (reakcja na to, co się stało: ścięcie, odrost, przypalenie), nowy biom, pierwszy wróg danego typu, zgaszona kapliczka, zmiana pokolenia, boss. Głos Węża przychodzi w podróży, w walce i w czasie odpoczynku.
- **Głos Węża w walce** (decyzja Piotra z 2026-10-21): krótka kwestia bez pauzy, bitwa toczy się dalej. Pełny dialog z głosem Węża tylko na mapie (w podróży i przy odpoczynku).
- **Old Mother Toad** (decyzja Piotra z 2026-10-21): mówi, gdy hydra odpoczywa w leżu.
- **Zmiana pokolenia** (decyzja Piotra z 2026-10-21, M6): Old Mother Toad przyjmuje dziedziczkę, czasem przodkini mówi przez sen (bez portretu, jak Wąż), a głowy komentują spadek. Epitafium w Księdze Rodów zależy od tego, kto zabił hydrę.
- Kluczowa zasada z Hadesa: kwestie mają warunki i priorytety, a flagi pilnują, żeby się nie powtarzały. Gracz ma czuć, że gra zauważyła, co zrobił.
- Wszystkie kwestie w danych (JSON), nie w kodzie.

## 12. Pokolenia i dziedzictwo

- Po śmierci hydry: ekran pokolenia, wybór jednego z ocalałych jaj. Nowe pokolenie zaczyna od aktu 1 na nowej mapie.
- **Do M3, czyli bez jaj** (decyzja Piotra z 2026-10-21): po śmierci zawsze wykluwa się jedna dziedziczka, więc ród nie może wymrzeć. Nowy ród gracz zaczyna z własnej woli (New Lineage na ekranie tytułowym). Ekran pokolenia pokazuje wpis do Księgi Rodów z epitafium, mutacje, które przechodzą, i imię dziedziczki. Mapa każdego pokolenia ma seed wyliczony z seeda rodu i numeru pokolenia, więc cały ród da się odtworzyć.
- **Imiona** (decyzja Piotra z 2026-10-21): losowe z listy w danych, z numerem, gdy imię się w rodzie powtarza (Morwenna II). Ród nosi imię swojej pierwszej hydry.
- Postęp w życiu hydry przechodzi na potomków na dwa sposoby:
  - **Mutations:** dziedziczne cechy. Hydra zdobywa je w trakcie życia (kapliczki, zjedzeni bossowie, zgaszone płomienie, dziwne eventy), a jaja dziedziczą część z nich. Każde jajo pokazuje, które mutacje niesie, np. *Thick-necked* (+20% HP głów), *Fireproof Scales* (przypalanie trwa dłużej), *Paranoid* (+1 zasięg wzroku, −1 głowa na start). Mutacje mogą mieć minusy.
    - **Ile przechodzi** (decyzja Piotra z 2026-10-21): losowa połowa mutacji matki, zaokrąglona w górę. Od M3 każde jajo niesie inną połowę, więc wybór jaja jest wyborem mutacji.
    - **Skąd w M6** (decyzja Piotra z 2026-10-21): z kilku eventów i z rzadkiej kapliczki Węża, która zamiast błogosławieństwa na to życie daje znamię na cały ród. Bossowie (M3) i płomienie (M4) dojdą później. W M6 tylko mutacje działające na mapie i w statystykach hydry; te, które działają w bitwie (np. *Fireproof Scales*), po M2a.
  - **Lineage Grimoire:** zaklęcia znalezione w trakcie życia można w leżu wpisać do księgi rodu. Potomek zaczyna z wybranymi zaklęciami z księgi. Liczba miejsc w księdze rośnie powoli.
- **Mutacje a drzewko The Flesh** (decyzja Piotra z 2026-12-23): formy drzewka są mutacjami. Kapliczka albo event, które dają mutację z drzewka, dają ją za darmo, bez kolejności pięter. Mutacje spoza drzewka (np. *Paranoid*, *Hoarder's Gut*, *Echo-eared*, *Restless* i te z bossów) to mutacje dzikie: nie da się ich kupić. Dziedziczy się je tak samo, losowa połowa.
- **Hidden Egg, czyli zapis rodu:** gdy rodowi dobrze się wiedzie, gracz może w leżu poprosić Old Mother Toad, żeby ukryła jedno jajo w sekretnym miejscu. Jajo zapamiętuje dziedzictwo rodu z tej chwili (mutacje i księgę zaklęć). Naraz może istnieć tylko jedno ukryte jajo i nie da się go podmienić na nowsze, więc moment ukrycia to prawdziwa decyzja. Po wykorzystaniu można ukryć następne.
- **Wymarcie rodu:** gdy hydra umiera, a nie ma żadnego jaja (bo nie zdążyła ich znieść albo wyprawa zniszczyła wszystkie), gracz dostaje wybór:
  - **End the Lineage:** ród się kończy i trafia do Księgi Rodów. Nowy ród zaczyna bez mutacji i zaklęć, odblokowania konta zostają.
  - **Miraculous Intervention:** dostępna tylko, gdy istnieje ukryte jajo. Old Mother Toad wyciąga je z kryjówki i ród trwa dalej z dziedzictwem zapisanym w jaju. Wszystko, co ród zdobył po ukryciu jaja, przepada.
- Dwie warstwy postępu: **dziedzictwo rodu** (mutacje, księga zaklęć; przepada, gdy ród wymrze) i **odblokowania konta** (na stałe: nowe klasy głów, eventy, kapliczki, modyfikatory, zdobywane przez wyzwania jak w Tomb Guard).
- **Wiedza o świecie** (odkryte tajemnice, postęp mini questów) przechodzi na kolejne pokolenia (decyzja Piotra z 2026-10-04) i zostaje także po końcu rodu, jak odblokowania konta, bo Old Mother Toad pamięta wszystkie pokolenia. Mutacje przepadają z rodem. (Decyzja Piotra z 2026-10-21.)
- **Flagi** (decyzja Piotra z 2026-10-21): flagi wiedzy (spotkany Wąż, tajemnice, postęp mini questów) zostają, flagi życia znikają ze śmiercią hydry. Lista flag z opisem i zasięgiem jest w danych. Kwestie jednorazowe padają raz na ród, nie raz na życie.
- **Księga Rodów:** kronika pokoleń z epitafiami, np. *„Morwenna II. Slain by a tithe collector. He gave her a receipt."* Osobny ekran z ekranu tytułowego: wszystkie hydry rodu i wcześniejsze rody.
- **Księga Miejsc** (decyzja Piotra z 2026-12-28, warianty A i C): każde ilustrowane wydarzenie zaczyna się od obrazu na cały ekran z żywym światłem (drgające światło, pył, żar), dopiero potem pojawia się strona wydarzenia. Każdy zobaczony obraz trafia do Księgi Miejsc (osobny ekran obok Księgi Rodów), a strony kodeksu w stylu da Vinci gracz znajduje przez wydarzenia. Księga należy do konta i zostaje przez wszystkie rody, jak wiedza o świecie. Które wydarzenie daje którą stronę kodeksu, tytuły i podpisy to szkic: `TODO(design)` w `src/data/eventScenes.json`.

### 12.1 Drzewka talentów: The Flesh i The Song

Decyzja Piotra z 2026-12-23 (propozycja Claude „Hydra: dwa drzewka talentów”, wszystkie cztery polecane odpowiedzi). Gracz rozwija oba drzewka naraz. Nazwy, liczby i opisy form i wersów są robocze, w danych (`src/data/talents.json`).

**The Flesh** (ciało, w duchu ewolucji Zergów ze StarCrafta 2):
- Trzy gałęzie: **Body** (ruch i teren), **Hide** (przetrwanie), **Maw** (głowy i jedzenie), każda po trzy piętra. Na każdym piętrze są dwie formy: wybierasz jedną, a druga zamyka się na całe życie. Wykluczanie to sedno drzewka.
- Formy kupuje się od dołu gałęzi, piętro po piętrze, za Bones (roboczo 8, 16, 28). Hydra ewoluuje tylko w leżu: płaci i spędza turę w kokonie.
- Formy są mutacjami (§12): córka dziedziczy losową połowę form matki; odziedziczone formy są gotowe od startu, a ich siostrzane formy zamknięte. Każda forma ma haczyk.

**The Song** (pieśń Węża, medytacja):
- Spirala, bo pieśń ma kształt zwiniętej spirali (§1). Trzy nici: **Stillness** (medytacja i odpoczynek), **Hearing** (słuch, odkrywanie, lore), **Voice** (wpływ na innych), każda po cztery wersy na czterech pierścieniach.
- Waluta to **Resonance** (§7): przybywa z medytacji (więcej w miejscu rezonansu: krąg grzybów, ruina Hushed, kanał pieśni) i z odkryć. Wersy kosztują roboczo 3, 5, 8 i 12.
- Pierścienie to głębokość: wers z pierścienia N można poznać dopiero po medytacji w miejscu rezonansu na poziomie −N albo niżej. Najgłębsze wersy są na −4 (Song Channels), gdzie pieśń jest najgłośniej.
- Każdy wers daje też kawałek lore (kwestię Węża albo stronę kodeksu), więc drzewko nagradza eksplorację.
- **Dissonance:** trzy wersy poza spiralą, z grzybni. Są mocne, ale każdy daje 1 **Fraying** (szaleństwo, §1: inne częstotliwości niosą obłęd). Fraying to jeden pasek szaleństwa całej hydry (§10.1): spada przy *Bliss* i w niektórych eventach i nie przechodzi na córkę.

**Co zostaje po śmierci:**
- The Flesh: córka dostaje losową połowę form matki. Reszta form przepada, Bones też.
- The Song: wersy zostają w rodzie w całości (Old Mother Toad nuci je jajom). Resonance i Fraying zerują się z każdą hydrą.
- Koniec rodu: formy i wersy przepadają. Lore z wersów zostaje na zawsze w kodeksie, jak cała wiedza o świecie.

## 13. Styl wizualny

- Pixel art w HD, jak w Songs of Conquest: gra rysuje obraz w rozdzielczości ekranu, a pixel art jest w nim ostrą teksturą. Piksele grafik zostają kwadratowe przy każdym zoomie, a światło, cienie, ciemność i tekst są w pełnej rozdzielczości. Grafiki mają dwa razy więcej pikseli niż przy dawnych 640×360 (np. dekoracja mapy 28×32 px zamiast 14×16), więc zostaje w nich więcej szczegółów z obrazków Piotra. Malowane portrety w dialogach są w pełnej rozdzielczości (niżej). (Decyzja Piotra z 2026-10-05; wcześniej wewnętrzna rozdzielczość 640×360, skalowanie całkowite, bez wygładzania.)
- Wzór stylu: okładka gry (key art od Piotra) i Hades. Hydra jest mroczna i groźna, bardziej wężowa niż smocza. Humor jest w kwestiach, nie w wyglądzie. Body zostanie przerobione w tym stylu. (Decyzja Piotra z 2026-10-04.)
- Paleta z key artu. Podziemia są zimne: głęboki turkus, bagienna zieleń, czerń, chorobliwie żółtozielona bioluminescencja. Hydra jest jak na okładce i portretach głów: łuski ze starego, oliwkowego brązu w czarnej siatce, kremowe płyty brzucha, ciemny mech, bursztynowe oczy; na zimnej planszy odcina się ciepłem, a od Zakonu tym, że jest ciemna i przygaszona. (Decyzja Piotra z 2026-10-04; wcześniej hydra była zimna jak podziemia.) Zakon i powierzchnia są ciepli: złoto, pomarańcz, czerwone chorągwie, ogień. Mist to granica między tymi światami: blada, zielonkawoszara, półprzezroczysta. Konflikt gry jest dosłownie widoczny: ciepłe światło płomieni przeciw zimnej mgle.
- Kolory grafik zostają takie, jak je narysował GPT: import nie sprowadza ich do stałej palety. Spójność trzymają stały blok stylu w promptach i wzory z gry. Paleta z samej okładki (ciepły zachód słońca) zabierała podziemiom turkus i fiolet, a rycerzom czerwone płaszcze; pełniejsza zostawiała mapę prawie bez zmian, ale zdejmowała z głów kolory klas. Do palety wracamy, gdy będą narysowane wszystkie głowy i Zakon. (Decyzja Piotra z 2026-10-06.)
- Hydra: sprite Body, proceduralne szyje i własny sprite głowy dla każdej klasy (głowa i osobno żuchwa, profil, pysk w prawo). Animacje są w kodzie, więc nowa klasa to dalej tylko nowy obrazek, bez nowej animacji. Głów nie barwimy, poza mignięciem przy trafieniu. (Decyzja Piotra z 2026-10-04; wcześniej jedna szara głowa barwiona kolorem klasy.)
- Każda klasa głowy ma jedną cechę sylwetki, żeby rozpoznać ją po samym kształcie, i jeden kolor, który trafia na karty, ramki i akcenty na obrazkach:

| Głowa | Cecha sylwetki | Kolor klasy |
|---|---|---|
| Biter | najmasywniejsza czaszka, blizny, bełt w łuku brwiowym | #5f9a4a |
| Acid Spitter | kaptur kobry, świecące gruczoły kwasu | #b7d13a |
| Mist Breather | pierzaste skrzela zamiast kolców, mgła z pyska | #8fb3a8 |
| Screamer | kościane piszczałki zamiast grzebienia, rozwarte szczęki | #e3d6b4 |
| Glutton | rozdęte gardło z połkniętym rycerzem | #b5614a |
| The Spare | mała i krzywa, jedno oko ślepe | #d28fa4 |
| Strangler | najdłuższa i najniższa, fioletowe pręgi | #7d68b0 |
| Tender | szeroka głowa ropuchy, świecący śluz | #3fb8a6 |
| Lantern | wędka ze świecącą bańką | #8cc8f0 |

- Bitwa widziana pod skosem: plansza z heksów jak gruba płyta, postacie stojące. Warstwa eksploracji docelowo w stylu Songs of Conquest.
- Mapa w stylu Songs of Conquest (decyzja Piotra z 2026-10-05, etap „Wygląd mapy”, §15): ziemia jest jedną powierzchnią bez widocznej siatki i szwów między heksami, z nieregularnymi granicami terenów i spokojnymi teksturami, na których odcinają się rzeczy. Rzeczy mają cień pod sobą. Zasięg ruchu to jedna linia wokół obszaru i ścieżka do wskazanego heksa, a nie obwódka na każdym heksie. Podziemia są ciemne, a światło dają hydra, świecące grzyby i miejsca. Brzeg poznanej mapy łagodnie ginie w ciemności.
- **Mapa bliżej Songs of Conquest** (decyzja Piotra z 2026-11-07, etap „Wielki świat”): najwięcej dają gęstość i wysokość, nie lepsze pojedyncze obrazki. Teren ma wysokość (tarasy, zapadliska, ściany, rampy). Rośliny i przedmioty stoją ławicami, w gęstych skupiskach, z losową skalą i odbiciem, a hydra chowa się za nimi. Podłoże ma plamy (mech, kałuże, sól) i miękkie przejścia między biomami. Miejsca i landmarki zajmują 2–4 heksy. Wszystko lekko żyje (migotanie wody, zarodniki, krople, świetliki, kołysanie trzcin i korzeni), animowane w kodzie z pojedynczych obrazków. Każdy biom ma własne światło otoczenia, kolor i mgiełkę głębi. Nowe grafiki najpierw na próbę dla Flooded Caves, pozostałe biomy po akceptacji Piotra.
- Portrety w dialogach (głowy, Old Mother Toad, jeńcy, Mistrzowie Zakonu, przodkowie): malowane, w stylu okładki i Hadesa (mocne kontury, płaskie plamy koloru, ostre światło), wycięte z tła i pokazywane w pełnej rozdzielczości ekranu nad grą pixelową. Portret głowy jest też wzorem, z którego powstaje pixelowa głowa do bitwy. (Decyzje Piotra z 2026-10-04; wcześniej portrety miały być pixelowymi popiersiami.)
- The Hushed widać tylko na niewyraźnych grafikach, jak ryciny ze starych ksiąg: nie do końca wiadomo, czy to humanoidy, czy bliżej im do węży. (Decyzja Piotra z 2026-10-04.)
- Napisy w kroju „Księga”, jak ze starej drukowanej księgi: tytuły, nazwy i okrzyki w bitwie krojem IM Fell English SC, dłuższe teksty (opisy miejsc, błogosławieństwa, Game Over) krojem Alegreya, reszta interfejsu (paski, karty głów, przyciski, komunikaty) krojem Alegreya Sans. Kroje są na licencji OFL; to wyjątek od zasady darmowych paczek CC0 (niżej). (Decyzja Piotra z 2026-10-06, etap „Wygląd mapy”; wcześniej czcionki systemowe przeglądarki.)
- Grafika na start: zastępcza (generowana w kodzie) i darmowe paczki CC0; czcionki mogą być na licencji OFL. Docelowe sprite'y i portrety robi Piotr w GPT, dlatego wymiary i kadrowanie każdej grafiki muszą być spisane w `docs/ASSETS.md`.

## 14. Humor: zasady pisania

- Świat jest ponury i poważny. Zakon jest śmiertelnie poważny w sprawach absurdalnych: śluby, relikwie z certyfikatami autentyczności, grafiki dyżurów przy płomieniu, odpusty, godziny zakonne, przepisy przeciwpożarowe zakonu czczącego ogień.
- Głowy hydry to komiczny chór: kłócą się, mają ambicje, mylą się.
- Deadpan i krótko. Bez współczesnych memów i internetowego slangu. Łamanie czwartej ściany rzadko i celowo.
- Główna frakcja ludzi: **Order of the Eternal Flame**. Rycerze, bracia świeccy z pochodniami, kapłani z kadzielnicami, poborcy dziesięciny. Motto: *„The Flame never sleeps."*
- Druga, mała frakcja: **The Discordant**, kultyści Węża (sekcja 1, „Świat"). Obłąkani, miejscami jak kultyści Cthulhu.
- Próbki tonu:
  - Boss: *„Grand Master Ignatius Vell. By the Eternal Flame, this swamp is hereby declared kindling."*
  - Kapliczka Płomienia: *„The Flame never sleeps. Brother Aldric, its keeper, very much does."*
  - Po odroście: *NEW HEAD: „Where are we?" / OTHER NEW HEAD: „Who are you?" / GERALD: „Ask Kevin. Oh. Right."*
  - Podziemna kapliczka: *„A shrine to a frog god nobody remembers. The offering bowl holds one coin and a note: 'IOU one sacrifice. — Management.'"*
  - Old Mother Toad: *„I have buried eleven of you. You are not my favourite."*

## 15. Kamienie milowe

Zasada: po każdym etapie gra jest wdrożona i grywalna pod linkiem, a Claude Code zatrzymuje się na playtest.

**Kolejność od 2026-10-04** (decyzja Piotra po zmianie kierunku na fabularny roguelite, sekcja 1): M2c, M5, M6, M2a, M3, M4, M7. Etapy zachowują swoje nazwy, więc numery nie oznaczają już kolejności. 2026-10-05 Piotr wstawił po M2c etap „Wygląd mapy”. 2026-11-07, po M7, Piotr wstawił etap „Wielki świat”; bitwy czekają, świat i poruszanie się po nim są ważniejsze.

**M0: fundament.** Projekt (Vite + TypeScript + Phaser 4), testy, skrypt do zrzutów ekranu, repo na GitHubie, automatyczne wdrożenie na GitHub Pages. Ekran startowy dostępny pod linkiem.

**M1: pierwszy grywalny kawałek, czyli cała pętla w najcieńszej wersji.**
1. Mała mapa podziemi (heksy, promień ok. 8–10) z ziarna, prosty teren (woda, błoto, skała), trzy stany widoczności, żeton hydry, punkty ruchu, End Turn, licznik tur i Alert (na razie rośnie od odkrywania i bitew).
2. Kilka heksów spotkań, wejście na taki heks uruchamia bitwę. Jeden typ znajdźki (Muck).
3. Bitwa: Body i 3 głowy (Biter, Acid Spitter, Mist Breather) przeciw zbrojnym, Headhunterom i Torchbearerom. Pauza i rozkazy, ścinanie, odrost, przypalanie, wygrana i przegrana, powrót na mapę ze zmienionym składem głów. System statusów i trzy pierwsze combosy: Corrode & Crush, Acid Fog, Smother.
4. Minimalny interfejs: lista głów z HP, pasek Alertu, przycisk pauzy.

Gotowe, gdy: da się rozegrać kilka bitw pod linkiem, testy przechodzą, a zrzuty mapy i bitwy leżą w `docs/screens/`.

**M1b: bitwa na heksach (po playteście M1).** Plansza z heksów widziana pod skosem, Body na 7 heksach na środku, ludzie chodzą z heksu na heks i otaczają hydrę, bitwa zaczyna się w pauzie. Zasady z M1 (ścinanie, odrost, przypalanie, statusy, combosy) bez zmian.

**M2** (po playteście M1b podzielony na części; najpierw M2b):

- **M2b: podziemia na serio.** Pełny generator z biomami i walidatorem, duża mapa w stylu Songs of Conquest, leże, kapliczki, Spell Caches, zasoby.
- **M2c: mapa do odkrywania.** Przebudowa mapy z M2b pod eksplorację (decyzja Piotra z 2026-10-04, dokumenty Claude „Hydra: eksploracja, biomy i świat” i „Hydra: generator świata (M2c)”). Zakres: pierścienie z pasami skał (§5.1, §9), kręte korytarze i ślepe zaułki z zawartością, biomy pierścieni z wtrąceniami, Thresholds (Draught Crack, Rubble Choke i progi na trzy klasy głów, które są już w grze), Remains, Rich Deposit, Guarded Hoard, landmarki, lokacje z nagrodami, które już działają, i rzadkie miejsca, przeciągi i echa, ruch 6 i wzrok 3, ok. 20 spotkań, modyfikatory Wet Year, Mycelium Bloom i Old Workings w generatorze (na razie włączane parametrem URL), walidator na 1000 seedach, grafika zastępcza i prompty do GPT. Sealed Door i Cinder Bore przyjdą z M5, znaleziska z powierzchni z M4, pamięć rodu z M6.
- **M2a: głowy.** Pozostałe klasy głów i ich combosy, kodeks combosów, doświadczenie i specjalizacje, umiejętności i drzewko talentów (6.9).

**Wygląd mapy (HD).** Gra w rozdzielczości ekranu z pixel artem w podwójnej gęstości i mapa w stylu Songs of Conquest (oba punkty w §13). Najpierw mapa pod osobnym linkiem (`?hd=1`) do porównania z obecną, potem bitwa i interfejs; na koniec HD zostaje jedynym trybem. Grafiki Piotra wchodzą w podwójnej gęstości z tych samych plików w `art/raw/`. (Decyzja Piotra z 2026-10-05.)

**M3: Zakon kontratakuje.** Alert z progami, patrole i posłańcy na mapie, wyprawy, obrona leża, jaja i Broodlingi, Great Burning jako boss aktu. Plan zatwierdzony przez Piotra 2026-10-23 (dokument Claude „Hydra M3: Zakon kontratakuje”). Do tego: wybór jaja po śmierci, Hidden Egg i wymarcie rodu (§12), nowi wrogowie od progu 75 (§6.6), akt 2 w lekkiej wersji (§4) oraz doświadczenie i poziomy głów, pozostałe z M2a. Bez komnat leża, Lineage Grimoire, głębszej warstwy podziemi, Censer Priesta i Brazier Bearera.

**M4: powierzchnia.** Passages, Mist, dzień i noc, kapliczki Płomienia (gaszenie, trwała mgła, ponowne rozpalanie przez Zakon), stan Exposed. Plan i pytania A–F: dokument Claude „Hydra M4: powierzchnia” (2026-10-24). Piotr napisał „Kontynuuj co możesz samemu, później odpowiem na pytania”, więc etap jest zbudowany na odpowiedziach polecanych przez Claude, z liczbami w `src/data/surface.json` (`TODO(design)`); decyzje trafią tu po odpowiedziach Piotra (§16).

**M5: eventy, mini questy i dialogi.** Wszystkie trzy systemy (dialogi z malowanymi portretami i głosem Węża) i pierwsza porcja treści.

**M6: pokolenia.** Ekran pokolenia, mutacje, księga zaklęć rodu, ukryte jajo i wybór przy wymarciu rodu, odblokowania, Księga Rodów, zapis gry. Wiedza o świecie przechodzi na kolejne pokolenia. Ponieważ M6 idzie przed M3, zaczyna w prostej wersji (plan zatwierdzony przez Piotra 2026-10-21, dokument Claude „Hydra M6: pokolenia”): bez jaj, ukrytego jaja i wyboru przy wymarciu rodu (przyjdą z M3), bez księgi zaklęć (z M2a albo po nim, gdy będą zaklęcia) i bez mutacji działających w bitwie (po M2a). Gra zapisuje się sama w przeglądarce na początku każdej tury i po bitwie; bitwa przerwana zamknięciem karty zaczyna się od nowa.

**M7 i dalej: finał i szlif.** Szturm na zamek i zwycięstwo, dźwięk, podmiana grafiki, balans, pełne sterowanie dotykowe. Plan i pytania A–E: dokument Claude „Hydra M7: szturm na zamek i finał” (2026-11-01). Piotr napisał „Kontynuuj co możesz samemu”, więc szturm, zwycięstwo, dźwięk, menu w grze i dotyk są zbudowane na odpowiedziach polecanych przez Claude, z liczbami w `src/data/castle.json` i `src/data/sounds.json` (`TODO(design)`); decyzje trafią tu po odpowiedziach Piotra (§16). Podmiana grafiki i balans czekają na obrazki i playtest, pozostałe zakończenia na decyzję (§16).

**Wielki świat** (decyzja Piotra z 2026-11-07, dokument Claude „Hydra: większy świat i eksploracja”; zgoda na wszystkie polecane odpowiedzi). Podziemia i powierzchnia o promieniu 40 (§5.1, §5.6, §9), duże biomy z momentem odkrycia (§9.2), wzrok 5 i ruch 8, szybkie szlaki i mutacje ruchu (§5.2, §5.3), widok Blisko / Daleko (§5.9), mapa bliżej Songs of Conquest (§13). Grafiki: najpierw próba Flooded Caves, pozostałe biomy po akceptacji. Pytania o bitwy z M3, M4 i M7 (§16) czekają; gra działa na polecanych odpowiedziach.

**Głębiny** (decyzja Piotra z 2026-12-22). Poziomy -1 do -6 (od 2026-12-29 -7) jako osobne mapy (§5.1, §4), wątek The Discordant, ślady The Hushed, Cinderkin, zaginione miasta. Przed budową plan i OK Piotra. Zanim się zacznie: praca GPT Astra nad grafiką (gałąź `astra-v2`, w tym szersze bagno wokół leża) wchodzi do podglądu v2, a potem do gry.

## 16. Otwarte pytania (decyduje Piotr, nie zgadywać)

- **Tryby gry (pomysł Piotra z 2026-12-22, na później):** 2 lub 3 tryby albo poziomy trudności, np. historia (mało walki) i tryb agresywny (walka, combosy głów). Nie ustalono, ile ich będzie ani czy to tryby, czy poziomy trudności. Na razie nic nie budujemy. Stawkę w trybie z małą liczbą walk dają szaleństwo głów oraz relikty i proroctwo (§10.1, §10.2, decyzja Piotra z 2026-12-28). Hydrę zabija tam pełny pasek Fraying zamiast bitew (decyzja Piotra z 2026-12-28): najpierw osłabia, a zabija dopiero po kilku turach (2026-12-29).
- **Poziomy głębokości (§5.1):** klucze z questów, które otwierają -3 do -7; ile poziomów przeskakuje Cinder Scar; ilu zaginionych Zakonu i jakich na każdym poziomie (decyzja z 2026-12-30: pełny Zakon tylko na 0, -1 i -2).

- Ile kapliczek Płomienia trzeba zgasić, żeby zamek stał się celem (roboczo: wszystkie).
- **Odrost (pomysł Piotra po playteście M1b):** nowe głowy są mniejsze i na początku zadają połowę obrażeń, żeby odrost nie dawał od razu siły. Głowy potem rosną, i dlatego z czasem hydra jest mocna. Do ustalenia: od czego rosną (doświadczenie z walk, błogosławieństwa, czas). Decyzja Piotra z 2026-10-23: jeszcze nie wprowadzamy; najpierw gra z pełnym składem klas.
- **Zakończenia:** które i jak się do nich dochodzi? Propozycja Claude: obudzić Węża (z Wakers), nastroić pieśń na nowo i zająć miejsce Hushed, pójść za grzybnią poza świat Węża, zgasić Wieczny Płomień.
- **Odblokowania klas głów:** na razie w puli są wszystkie dziewięć (§6.4, decyzja z 2026-10-23). Które klasy zamknąć za odblokowaniami konta (§12) i jak je zdobywać? Propozycja Claude: sześć pierwszych od startu, a Strangler, Tender i Lantern do odblokowania.
- **M4, pytania A–F** (dokument „Hydra M4: powierzchnia”; gra działa na wariancie 1, do zmiany w danych):
  - A i B rozstrzygnięte 2026-12-29 inaczej: ruch poza mgłą jest wolniejszy, źródła mgły, bagno, grzybowe kominy i wiatr (§5.6).
  - C. 5 kapliczek; zgaszenie daje Alert −10, trwałą mgłę w promieniu 2 i mutację z pierwszego płomienia, z kolejnych szansę 1 na 4; zamek zamknięty do M7 (wariant 2: 3 kapliczki, mutacja z każdej).
  - D. Zakon w podziemiach dalej przy Passages i szybie, jak w M3 (wariant 2: schodzi z powierzchni Passage'em).
  - E. Censer Priest i Brazier Bearer na powierzchni od początku, w podziemiach od progu Alertu 75 (wariant 2: tylko na powierzchni).
  - F rozstrzygnięte 2026-12-30: najazdy na wsie, młyny i wieże są (§5.6), jeńców na razie nie ma, a skutki zapamiętuje pamięć ras (§10.3).
- **M7, pytania A–E** (dokument „Hydra M7: szturm na zamek i finał”; gra działa na wariancie 1, do zmiany w danych):
  - A. Brama zamku otwiera się, gdy wszystkie 5 kapliczek Płomienia jest zgaszonych naraz, i zostaje otwarta, nawet gdy Zakon którąś zapali (wariant 2: 3 z 5; wariant 3: zamyka się znowu przy ponownym zapaleniu).
  - B. Szturm to trzy bitwy po kolei (The Gate, The Cloister, The Cathedral); rany i ścięte głowy przechodzą dalej, między bitwami Press on albo Fall back, zdobyta część zostaje zdobyta (wariant 2: jedna duża bitwa).
  - C. W katedrze Wieczny Płomień na planszy: póki płonie, Grand Master Ignatius Vell się leczy i nie spada poniżej 1 HP; gaszą go chmury Mist i umiejętności gaszące kosze żarowe (wariant 2: zwykły boss). Zmiana przy budowie: zamiast zwykłych ataków głów Płomień dusi tułów położony obok niego (i parzy się przy tym), bo tak gracz ma prosty ruch, który działa przy każdym składzie głów.
  - D. Po zwycięstwie dialog, ekran „The Mist Settles”, ród kończy się w Księdze Rodów jako zwycięski, flaga świata zostaje (wariant 2: ród gra dalej w trudniejszym świecie z Płomieniem rozpalonym od nowa).
  - E. Dźwięk generowany w kodzie (efekty i ciche tło każdego miejsca), każdy pod kluczem, który plik może podmienić, bez muzyki (wariant 2: także prosta muzyka z kodu; wariant 3: cisza do czasu plików od Piotra).
- **Łańcuchy kolorytu w nowym rodzie (§10.4, 2026-12-30):** roboczo wracają w każdym nowym rodzie (flagi rodu), a strony kodeksu z nich zostają. §12 mówi jednak, że postęp każdego mini questu jest wiedzą świata i zostaje po końcu rodu. Co zostaje?
- **Nagroda The Ninth Neck za siedem głów (§10.4):** roboczo mutacja *Thick-necked*. Nowa głowa z obrzędu Ninefold byłaby zmianą balansu, bo dziś głowy rosną tylko z kikutów i talentów.
- **Świat dnia:** jeden seed dziennie, ten sam dla wszystkich graczy, jak w Spelunky. Czy go chcemy i kiedy? Propozycja Claude: później, np. po M5, bo łatwo go dodać.
