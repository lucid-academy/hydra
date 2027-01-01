# Animacje

The Count (Scenes 10) uses the 10 fps event detail pass over ten 336×112 panoramas. Coordinates in `eventScenes.json` refer to the top left of each 672×224 file. Light catches the chalk, the two inlaid teeth and the water. Dust rises through the vane slot. The Counting Square uses the existing spiral animation and the measured bounds of the bare paving. The map light over the felt door is in `mapEffects.json`.

The intact Singing Furnace and Wind Harp Gate (Scenes 8) use the map's 10 fps detail pass. The 64×56 sprites stand at bottom centre and can mirror with the street. The hot grate pulses and a shimmer rises above the longest tube. Two highlights catch the moving strings. Their anchors are in `mapEffects.json`. Ruins have no heat or moving highlights.

Zasada (CLAUDE.md): wszystko, co się da, animujemy w kodzie z pojedynczych obrazków. Klatki rysujemy tylko tam, gdzie kod nie wystarczy, głównie dla ludzi Zakonu (chód, atak, śmierć), prawdopodobnie w PixelLab.

Jak czytać tabele:

- **Jak:** `kod` to ruch, obrót, skala, mignięcie albo przezroczystość liczone w grze z jednego obrazka; `klatki` to kolejne rysunki w jednym pliku.
- **Klatki, rozmiar, fps:** tylko dla animacji z klatek. Rozmiar to jedna klatka w pikselach gry.
- **Zaczepienie:** punkt obrazka, który stoi w miejscu postaci (ten sam we wszystkich klatkach).
- **Kierunki:** wszyscy patrzą w prawo, gra odbija ich w lewo. Inne kierunki tylko wtedy, gdy postanowimy inaczej.
- **Stan:** `jest` (działa w grze), `z grafiką` (zrobimy, gdy przyjdzie docelowy obrazek, żeby nie robić tego dwa razy), `do zrobienia` (obrazek już jest, animacja w kolejnym kroku), `później` (z etapem, który tego potrzebuje).

Klatki jednej animacji: osobne pliki `art/raw/<klucz>_frame1.png`, `_frame2.png`... albo kilka figur obok siebie na jednym obrazku. Skrypt `npm run art` przycina wszystkie klatki jednym wspólnym prostokątem, żeby postać nie skakała, i składa je w jeden pasek.

## Ruiny Hushed

| Obrazy | Rodzaj | Klatki | Rozmiar | FPS | Zaczepienie | Kierunek |
|---|---|---|---|---|---|---|
| `map_clump_songChannels_buriedHouse`, `pipeRun`, `fallenDome` | kod, odbłyski na brązie | 1 | 64×56 | 10 | krawędzie kopuł i wylot rury | w miejscu |
| `map_clump_hushedRuins_buriedStreet`, `brokenTower`, `meltedCorner` | kod, poświata i odbłyski | 1 | 64×56 | 10 | przewód, pęknięty pierścień i zastygłe szkło | w miejscu |

Współrzędne w `src/data/mapEffects.json` odnoszą się do plików 256×224 px.

## Sceny wydarzeń

Położenia efektów w `src/data/eventScenes.json` są podane w pikselach gotowego pliku 672×224. Współrzędne liczymy od lewego górnego rogu.

W efekcie `motes` parametr `rise` określa drogę drobin w górę (wartość ujemna oznacza opadanie), a `drift` w prawo (ujemny w lewo). Opcjonalny `jump` podaje wysokość wspólnego podskoku pyłu na kamieniu. Pył wraca na półkę, po czym czeka na kolejny impuls. Wszystkie trzy odległości podajemy w pikselach pliku.

| Obraz | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| `event_streetOfInstruments` | kod, światło i kurz w warsztacie Hushed | 1 | 336×112 | 10 | otwór nad imadłem | światło w dół w prawo, kurz opada | jest |
| `map_quest_precentor`, `map_quest_hild`, `map_quest_ledgeBrother`, `map_quest_surveyors` | kod, płomyki i poświata | 1 | 26×30 | 10 | knot świecy, lampki lub latarni | migotanie na mapie wokół knota | jest |
| `event_raid*` (8 scen) | kod, odblaski, iskry, rozbryzgi | 1 | 336×112 | 10 | szczelina w okiennicy, pochodnia, rzeka | iskry w górę, woda spod koła z nurtem w lewo | jest |
| Strach na wróble, studnia, pielgrzymi i pole | kod, poświata i odbicia | 1 | 336×112 | 10 | zachodzące słońce, płomień w kapliczce, latarnie | światła odbijają się na mokrej drodze | jest |
| `event_surveyStake`, `event_surveyors`, `event_surveyOffice` | kod, snop światła, pył i płomienie | 1 | 336×112 | 10 | palik, latarnia i świeca | pył opada, odblaski biegną wzdłuż łańcucha | jest |
| `event_oasisLastLamp`, `event_lostPatrolQuarters` | kod, lampa przy misce i świeca przy raportach | 1 | 336×112 | 10 | knoty | światło rozchodzi się po kamieniu, odbicie drży w wodzie | jest |
| `event_lastKnight` | kod, lawa i drżenie gorącego powietrza | 1 | 336×112 | 10 | szczelina za rycerzem | lawa płynie w lewo, powietrze unosi się nad nią | jest |
| `event_visitDrownedChapel`, `event_visitSunkenOak` | kod, snop światła, odbicia w wodzie, pył | 1 | 336×112 | 10 | strop, tafla przy wieży, korzenie | promień z góry, odblaski na boki | jest |
| `event_visitOssuaryCathedral`, `event_visitSaltSaint`, `event_threeNotes` | kod, migotanie świecy i odbita poświata | 1 | 336×112 | 10 | knot | płomień w górę | jest |
| `event_visitMotherCap` | kod, światło pod kapeluszem i zarodniki | 1 | 336×112 | 10 | blaszki po obu stronach trzonu | w dół | jest |
| `event_visitSilentBell`, `event_visitHushedStair` | kod, drobiny pyłu i światło | 1 | 336×112 | 10 | posadzka pod dzwonem, krawędzie stopni | nad podłogą, w głąb schodów | jest |
| `event_coldMachine`, `event_hushedCarving` | kod, kropla wody, kręgi i światło | 1 | 336×112 | 10 | wylot zaworu lub struga na ścianie | w dół, potem na boki | jest |
| `event_lastNote` | kod, pył i refleks na masce | 1 | 336×112 | 10 | snop światła, czoło maski | w dół | jest |
| `event_shedCarapace` | kod, żar i drżenie rozgrzanego powietrza | 1 | 336×112 | 10 | rozcięta krawędź pancerza | w górę | jest |
| `event_risingDraught` | kod, pył niesiony przez ciąg powietrza | 1 | 336×112 | 10 | krawędź szybu | w górę wzdłuż wstążki | jest |
| Zdarzenia na poziomie −1 (paczka 13, 20 obrazów) | kod, kurz, cienie, odbicia i żar | 1 | 336×112 | 10 | szczeliny, lampy, powierzchnia wody | gruz opada, ciepło się unosi, refleksy zmieniają jasność | jest |
| `event_world_*` (30 zdarzeń) | kod, światło, odbicia, pył i żar | 1 | 336×112 | 10 | źródła światła, półki, szczeliny, tafla wody | popiół opada, zarodniki ulatują, pył podskakuje od dźwięku lub płynie z przeciągiem | jest |

## Tułów hydry: battle_body

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Przesuwanie po planszy | kod: ślizg z heksu na heks | – | 144×110 | – | środek podstawy (72, 70) | brak (bez przodu i tyłu) | jest |
| Mignięcie przy trafieniu | kod: 70 ms na biało | – | | | | | jest |
| Oddech | kod: lekkie spłaszczanie i rozciąganie w pionie, ok. 3 s na cykl | – | | | | | do zrobienia |
| Drgnięcie przy mocnym ciosie | kod: odrzut o 1–2 px od ciosu i powrót | – | | | | | do zrobienia |

## Głowy: battle_head i battle_head_jaw, głowy klas

Jeden szary obrazek dla klas bez własnej głowy, gra barwi go kolorem klasy. Klasa z własną głową (od 2026-10-06 Biter: `battle_head_biter` 40×24, żuchwa 40×12, zachodzi na głowę o 11 px) ma te same animacje, bez barwienia. Żuchwa to osobny obrazek, żeby dało się otwierać pysk.

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Kołysanie w spoczynku | kod: wolne falowanie (ok. 2 px) | – | głowa 36×18, żuchwa 36×9 | – | środek głowy; żuchwa wisi pod nią, zachodzi na głowę o 3 px | w prawo, odbicie w lewo | jest |
| Wypad przy ataku | kod: skok o 6 px w stronę celu na 120 ms | – | | | | | jest |
| Mignięcie przy trafieniu | kod: 70 ms na biało | – | | | | | jest |
| Wyrastanie z kikuta | kod: nowa głowa startuje z kikuta i płynie na miejsce | – | | | | | jest |
| Kłapanie przy ataku | kod: w czasie wypadu żuchwa obraca się o 25° wokół tylnego końca i wraca (120 ms); przy każdym ataku, też przy pluciu i zionięciu | – | | | zawias na lewym końcu żuchwy (gra sama go znajduje) | | jest |
| Odrzut przy trafieniu | kod: głowa odskakuje o 3 px od ciosu i wraca (120 ms) | – | | | | | jest |
| Ścięcie | kod: głowa spada i znika, krótkie mignięcie kikuta | – | | | | | do zrobienia |

## Szyje

Rysowane w całości w kodzie: łańcuch nakładających się krążków po łuku od korony tułowia do głowy, cieńszy przy głowie. Ruszają się razem z głową. Kolory wzięte z tułowia (od 2026-10-06 brąz): ciemny obrys, brązowe łuski, jasny pasek z lewej góry i kremowy pas brzucha po stronie, w którą patrzy głowa (`NECK_LAYERS`, `NECK_RADIUS` w `src/scenes/BattleScene.ts`; skąd wychodzą: `NECK_RING` w `src/assets/battleArt.ts`). Stan: `jest`.

## Ludzie Zakonu: battle_enemy_manAtArms, battle_enemy_headhunter, battle_enemy_torchbearer

Teraz: jeden obrazek na typ, ruch w kodzie. Docelowo: klatki z PixelLab dla chodu, ataku i śmierci. Rozmiar klatki jak obrazka: 26×38, stopy w (13, 37), twarzą w prawo.

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Przestępowanie w miejscu | kod: co chwilę 1 px w górę | – | 26×38 | – | stopy (13, 37) | w prawo, odbicie w lewo | jest |
| Chód z heksu na heks | kod: podskok o 3 px w trakcie kroku | – | | | | | jest |
| Wypad przy ataku | kod: 3 px w stronę celu na 120 ms | – | | | | | jest |
| Mignięcie przy trafieniu | kod: 70 ms na biało | – | | | | | jest |
| Śmierć | kod: zanika i opada o 4 px przez 0,5 s | – | | | | | jest |
| Chód | klatki | 4 | 26×38 | 8 | stopy (13, 37) | w prawo | później (PixelLab) |
| Atak (miecz, topór, pochodnia) | klatki | 3–4 | 26×38 | 10 | stopy (13, 37) | w prawo | później (PixelLab) |
| Śmierć | klatki | 4 | 26×38 | 8 | stopy (13, 37) | w prawo | później (PixelLab) |
| Płomień pochodni (Torchbearer) | kod: mignięcie i światło, albo 2–3 klatki samego płomienia | 2–3 | do ustalenia | 8 | | | później |

Torchbearer przy przypalaniu kikuta: na razie zwykły atak. Osobna animacja, jeśli przyjdzie z PixelLab.

## Nowi ludzie Zakonu (M3): battle_enemy_crossbowman, battle_enemy_titheCollector, battle_enemy_knight, battle_enemy_masterOfTheOrder

Te same animacje w kodzie co u ludzi wyżej (przestępowanie, podskok w kroku, wypad, mignięcie, śmierć). Rozmiary w `docs/ASSETS.md`. Do tego:

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Strzał z kuszy (Crossbowman) | kod: wypad jak przy ciosie, choć cel stoi kilka heksów dalej; bez lecącego bełtu | – | 28×38 | – | stopy (dół środka) | w prawo, odbicie w lewo | jest |
| Lecący bełt | kod: kreska przelatująca od kuszy do celu | – | | | | | później |
| Liczenie (Tithe Collector) | kod: złoty pasek postępu pod stopami, gdy stoi przy tułowiu | – | | | | | jest |
| Ucieczka z dziesięciną (Tithe Collector) | kod: odchodzi 20 px w bok od tułowia i znika w 0,7 s | – | | | | | jest |
| Szarża (Knight) | kod: szybsze kroki, aż dojdzie do celu | – | 28×40 | – | stopy (dół środka) | | jest |
| Szarża z pochyleniem (Knight) | kod: przechył do przodu w czasie szarży | – | | | | | później |
| Atak (kusza, księga, miecz, pochodnia Mistrza) | klatki | 3–4 | jak obrazek | 10 | stopy (dół środka) | w prawo | później (PixelLab) |
| Płomień pochodni Mistrza | kod: światło i blask jak u Torchbearera, w tym samym miejscu (`TORCH_FLAME`); po imporcie grafiki przesunę je na jego płomień | – | | | | | jest |

## Broodling w bitwie: battle_broodling

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Przestępowanie, podskok w kroku, wypad przy ugryzieniu, mignięcie przy trafieniu | kod: jak u ludzi Zakonu | – | 16×14 | – | stopy (8, 13) | w prawo, odbicie w lewo | jest |
| Śmierć | kod: zanika i opada | – | | | | | jest |
| Wicie się w spoczynku | kod: lekkie kołysanie na boki | – | | | | | później |

## Okładka

Ręcznie narysowane maski wydzielają z ilustracji Piotra wszystkie osiem głów wraz z szyjami. Każda głowa i jej szyja tworzą jedną siatkę. Przy tułowiu łuski pozostają na miejscu, wyżej szyja stopniowo się wygina, a szczęki zachowują kształt. Podstawiona warstwa nieba wypełnia przerwy między szyjami. Po wyjściu z menu animacja się zatrzymuje. Przy włączonym w systemie ograniczeniu ruchu gra pokazuje ten sam układ w pozycji spoczynkowej i pomija ruchome detale podziemi.

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Głowy i szyje hydry | kod, każda szyja kołysze się u nasady, a głowa obraca się wraz z górną częścią szyi | – | 1672×941 px źródła | gry | dwa połączone punkty obrotu na każdą głowę | na boki, w górę i w dół | jest |
| Mgła | kod, sześć smug wędruje z różną prędkością i zanika | – | zmienny | gry | dolina, brzeg i tafla wody | w prawo | jest |
| Oddech hydry | kod, cztery głowy wydychają na przemian smugi pary, które rozszerzają się i unoszą | – | zmienny | gry | krawędzie poruszających się pysków | w prawo i ku górze | jest |
| Liście | kod, podmuchy niosą liście spod drzewa, w locie widać na przemian ich ciemną i jasną stronę | – | zmienny | gry | drzewo nad zamkiem | w lewo i w dół | jest |
| Oczy i krople | kod, bursztynowy blask podąża za oczami, nici śliny poruszają się razem ze szczękami, a krople po oderwaniu przyspieszają | – | 1672×941 px źródła | gry | oczy i pyski ośmiu głów | w dół | jest |
| Refleksy i ptaki | kod, krótkie odblaski oraz lot z przerwami na szybowanie | – | 1672×941 px źródła | gry | woda między konarami i niebo pod tytułem | w prawo | jest |

## Odkrycie biomu

Pierwsze wejście rodu do nowego biomu otwiera panoramę. Opis zostaje na ekranie do końca animacji lub do kliknięcia. Spacja, Enter i Escape też zamykają panoramę. Przyciski mapy i minimapa znikają na czas panoramy i rozmowy. Kolejne pokolenia widzą na mapie krótszy podpis.

W `src/scenes/landMotion.ts` i `src/scenes/depthVista.ts` efekty są rysowane 16 razy na sekundę we współrzędnych ilustracji 1280×720. Obraz i efekty przybliżają się razem. Przy zmianie ilustracji sprawdź pozycje kropli, świec i odbić. Ustawienie ograniczenia ruchu wyłącza efekty panoramy, rozsuwanie liter i falę światła na mapie.

| Podgląd bez zapisu | Ruch |
|---|---|
| `?scene=map&vista=rootTangle` | Żywica kapie z trzech korzeni. |
| `?scene=map&vista=floodedCaves` | Ze stalaktytów spadają krople. Po wodzie rozchodzą się kręgi, faluje odbicie dzwonnicy. |
| `?scene=map&vista=oldCrypts` | Płomienie świec i ich blask zmieniają się w różnym rytmie. |
| `?scene=map&vista=saltMines` | Krótkie błyski na krawędziach kryształów. |
| `?scene=map&vista=fungalDeeps` | Zarodniki opadają spod kapeluszy i dryfują w powietrzu. |
| `?scene=map&depth=2&vista=cultMines` | Migotanie latarni w szybie i pył w ich świetle. |
| `?scene=map&depth=3&vista=ashVeins` | Lawa płynie szczelinami, unoszą się iskry. |
| `?scene=map&depth=4&vista=songChannels` | Światło biegnie w górę kanałów, rozjaśniając znaki na skale. |
| `?scene=map&depth=5&vista=hushedRuins` | Para wydobywa się z rur, pulsuje światło maszyn. |
| `?scene=map&depth=6&vista=hiveCathedrals` | Lawa spływa po ścianach, drżą odbicia żaru. |

Na mapie `depthMotion.ts` rysuje efekty względem widocznych obiektów. Gdzie który efekt siedzi (piksele w pliku PNG, osobno dla każdej klatki paska), zapisane jest w `src/data/mapEffects.json`: po przerysowaniu grafiki poprawia się liczby tam, bez zmian w kodzie. Potem trzeba sprawdzić, czy para, światło i żar trafiają we właściwe miejsca, także na odbitych obiektach i przy większym zoomie.

W Ash Veins trzy siarkowe otwory wokół żarzącego się krateru wypuszczają parę na zmianę. Z drugiej dekoracji w pasku `map_props_ashVeins` unosi się jedna smuga. Kod działa w tempie 10 klatek na sekundę i używa współrzędnych otworów na grafice. Z budynku `map_landmark_hushedRuins` rozchodzą się turkusowe kręgi dźwięku. Ani budynek, ani jego trąby nie dymią.

## Mapa

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Hydra idzie po mapie (`map_hydra_walk`) | Klatki nóg i tułowia, po 4 na heks (500 ms w pełnym tempie). Po dwóch heksach obie pary łap po przekątnej wykonały krok. Kod dodaje przechył, przysiad przy lądowaniu, ruch szyi i głów oraz barwę ciała. Bez paska `mapHydra.ts` porusza łapami wyciętymi z `map_hydra`. Rytm wyznaczają `hydraGait.ts` i `hydraWalk.json`. | 8 | 32×32 | 8, głowy 20 | stopy (dół środka) | w prawo, bez odbicia | jest |
| Ślady hydry (map_track_print, map_track_ripple) | wyłączone od 2026-12-23 (maxMarks 0 w hydraWalk.json). Kod: gdzie para stóp stanie, zostają odciski łap (błoto, pole), bledsze odciski (sól, wzgórze) albo kręgi na wodzie; rodzaj według terenu w `hydraWalk.json` → `tracks`. Odciski trzymają się 20 s i bledną przez 10 s, kręgi rozchodzą się przez 1,6 s. Poza zasięgiem wzroku znikają | – | 7×6, 16×8 | – | środek odcisku | pazury od widza albo do widza | jest |
| Światła (leże, kapliczki, źródła, grzyby, pochodnie) | kod: map_glow barwione i dodawane do obrazu | – | 64×64 | – | środek | – | jest |
| Hydra podczas postoju | Trzy szyje zginają się niezależnie, a boczne głowy wysuwają języki. Gra składa bieżącą klatkę z jednego obrazka 384×384 px. Cykl trwa 8 sekund. | 160 | 32×32, z zapasem na ruch głów 40×40 | 20 | nieruchome łapy i tułów | w obie strony | jest |
| Trzciny | kod, grupy łodyg uginają się kolejno pod wpływem podmuchu. Korzenie i lilie pozostają w miejscu | 32 | 64×56 | 10 | podstawa kępy | jak kępa | jest |
| Świetliki przy leżu | kod, cztery świetliki krążą nad brzegiem i przygasają w różnym rytmie | – | jak w ASSETS | 10 | skraj wody | w obie strony | jest |
| Oczka wody i fale | kod, kręgi rozchodzą się między kamieniami w płytkiej wodzie, przy leżu i zalanej kaplicy | – | jak w ASSETS | 10 | powierzchnia wody | na boki | jest |
| Złoża błota | kod, bąbel na mokrej glinie pęka, na bogatym złożu bąble pojawiają się na przemian | – | jak w ASSETS | 10 | powierzchnia złoża | w górę | jest |
| Ogień i runa | kod, płomień z iskrami nad pochodnią dużego oddziału i ogniskiem Ninefold Camp, błysk na spirali zdarzenia | – | jak w ASSETS | 10 | palenisko lub spirala | w górę lub po łuku | jest |
| Migotanie świateł | kod: lekkie, wolne pulsowanie jasności | – | | | | | później |
| Zmarszczki na wodzie | kod: przesuwanie kilku jaśniejszych pikseli po heksach wody | – | | | | | później |
| Mgła wokół nieznanego (map_fog_edge) | kod: statyczna | – | 30×28 | – | | | jest |
| Hydra niesiona prądem (Undertow) | kod: przesuw o heks co 80 ms, szybciej niż chód | – | 32×32 | – | stopy (dół środka) | – | jest |
| Przeciąg przy ukrytym progu (map_draught) | kod: smugi dryfują 4 px w bok i pulsują (przezroczystość 0,45–1, 1,4 s w każdą stronę) | – | 24×16 | – | środek, 4 px nad środkiem heksa | – | jest |
| Echo miejsca (map_echo) | kod: unosi się o 3 px i pulsuje (0,35–1, 0,9 s), znika, gdy hydra zobaczy źródło | – | 16×16 | – | środek, 16 px nad środkiem heksa | – | jest |
| Wysoki punkt orientacyjny prześwituje | kod: przezroczystość 0,55, gdy zasłania hydrę, zamknięty próg, spotkanie albo kapliczkę | – | | – | | – | jest |
| Prąd Undertow narysowany na wodzie | kod: smugi płynące wzdłuż drogi prądu | – | | | | | później |
| Patrol, posłaniec, wyprawa, Great Burning idą po mapie (map_patrol, map_messenger, map_expedition, map_great_burning) | kod: przesuw z heksu na heks w turze świata; widać je tylko na heksach w zasięgu wzroku | – | jak w ASSETS | – | stopy (dół środka) | bez odbicia | jest |
| Ślad „ostatnio widziani” | kod: przygaszony znak tam, gdzie hydra ostatnio widziała jednostkę Zakonu | – | | – | | – | jest |
| Broodling zwiadowca idzie po mapie (map_broodling) | kod: jak jednostki Zakonu | – | 14×14 | – | stopy (dół środka) | odbity, gdy pilnuje leża | jest |
| Jajo się wykluwa (map_egg) | kod: kiwa się ±8° (260 ms w każdą stronę) | – | 6×8 | – | dół środka | – | jest |

## Powierzchnia (M4)

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Machanie kadzielnicą (Censer Priest) | kod: kołysanie ±12° na stopach, póki trwa machanie (pasek postępu pod stopami) | – | 30×40 | – | stopy (dół środka) | w prawo, odbicie w lewo | jest |
| Kółko dymu po machnięciu | kod: dziesięć kłębów rozchodzi się z kapłana na promień rozwiewania i znika w 0,9 s | – | | | | | jest |
| Stawianie kosza (Brazier Bearer) | kod: przysiad o 2 px, póki stawia kosz (pasek postępu pod stopami) | – | 28×38 | – | stopy (dół środka) | w prawo, odbicie w lewo | jest |
| Migotanie kosza żarowego (battle_brazier) | kod: blask i światło pulsują nierówno (±12%) | – | 16×22 | – | stopy (dół środka) | – | jest |
| Kosz gaśnie | kod: przewraca się o 70° i znika w 0,5 s, z kłębem dymu | – | | | | | jest |
| Machanie i stawianie z klatek | klatki | 3–4 | jak obrazek | 8 | stopy (dół środka) | w prawo | później (PixelLab) |
| Płomień kosza z klatek | klatki: 2–3 klatki samych płomieni | 2–3 | 16×22 | 8 | stopy (dół środka) | – | później |
| Mgła na powierzchni: ławice (`src/scenes/mapMist.ts`) | kod: miękka ławica przy ziemi na każdym heksie z mgłą, gęstsza, im dłużej jeszcze potrwa; nowa mgła wpływa z sąsiedniego heksa (ok. 1,1 s), znikająca blednie (0,7 s) | – | ok. 2 heksy | – | środek heksa | – | jest |
| Mgła na powierzchni: smugi | kod: 3 smugi na heks; bez wiatru kołyszą się (5–9 s) i oddychają przezroczystością, przy wietrze płyną z wiatrem i wracają (4–6 s); przednia smuga stoi przed hydrą; gdy hydra stoi w mgle, 3 smugi na wysokości jej tułowia idą za nią i ją przysłaniają (głowy zostają widoczne) | – | 64×26 | gry | środek | z wiatrem | jest |
| Grunt bagnisty pod trwałą mgłą | kod: kałuże i turzyca (68×40, w połowie skali), pojawia się w 1,6 s; tylko wygląd, teren w grze się nie zmienia | – | 68×40 | – | środek heksa | – | jest |
| Dzień i noc na mapie | kod: w nocy cały obraz ciemnieje i sinieje (`SURFACE_AMBIENT` w `src/scenes/mapLight.ts`), więc ognie i światło wokół hydry widać wyraźniej | – | | – | | – | jest |
| Torchbearerzy idą rozpalić kapliczkę (map_relight) | kod: jak patrole, z heksu na heks w turze świata | – | 26×30 | – | stopy (dół środka) | bez odbicia | jest |
| Płomień kapliczki i zamku | kod: światło stoi w miejscu | – | | | | | później (migotanie) |

## Zamek (M7)

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Wieczny Płomień (battle_eternal_flame) | kod: płomień się kołysze (skala w pionie), blask i światło migoczą nierówno; im bardziej zduszony, tym mniejszy blask i słabsze światło | – | 40×56 | – | stopy (dół środka) | – | jest |
| Pasek siły Płomienia | kod: pasek nad płomieniem i napis „Eternal Flame N%” obok | – | | | | | jest |
| Płomień gaśnie | kod: znika blask, kamień ciemnieje (tint), unosi się smuga dymu, kółko dymu i napis | – | | | | | jest |
| Płomień z klatek | klatki: 3–4 klatki samego ognia nad misą | 3–4 | do ustalenia | 8 | dół ognia | – | później |
| Grand Master Vell | kod: jak ludzie Zakonu (przestępowanie, krok, wypad, mignięcie, śmierć); światło pastorału jak pochodnia | – | 30×44 | – | stopy (dół środka) | w prawo, odbicie w lewo | jest |
| Brama zamku się otwiera (map_castle_open) | kod: podmiana obrazka na mapie, gdy brama się otwiera | – | 56×52 | – | stopy (dół środka) | – | jest |
| Ekran końcowy „The Mist Settles” | kod: linijki pojawiają się po kolei, ławice mgły powoli płyną przez ekran | – | | | | | jest |

## Głębiny: Cinderkin na mapie i rozpadliny (2026-12-24)

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| Cinderkin pełznie (`map_cinderkin_walk`) | Klatki nóg, jedna fala kroków na heks (420 ms). Na postoju wraca `map_cinderkin_wanderer`. Jeśli brakuje paska, `mapWorms.ts` porusza tym obrazkiem w rytm kroków. | 6 | 28×20 | ok. 14,3 | stopy (dół środka) | w prawo, odbicie w lewo | jest |
| Cinderkin odpoczywa | kod: powolny oddech (skala w pionie) i własne pomarańczowe światło | – | 28×20 | – | stopy | – | jest |
| Ciepły ślad za Cinderkin | kod: miękki pomarańczowy blask na kilku ostatnich heksach, słabnie z wiekiem | – | | | | | jest |
| Cinderkin zapada się / wychodzi z ziemi | kod: zjazd w dół z zanikaniem i błysk ciepła (odwrotnie przy wyjściu) | – | | | | | jest |
| Światło z rozpadliny | kod: malowana w podłożu przepaść (tylna ściana, ciemność, kolor poziomu niżej, drobne światełka) plus wolno oddychający blask nad każdym znanym heksem rozpadliny (`CHASM` w `src/assets/groundPainter.ts`, `CHASM_GLOW` w `src/scenes/MapScene.ts`) | – | | | | | jest |

## Ruch na mapie – przebicia i obozy

| Animacja | Jak | Klatki | Rozmiar | fps | Zaczepienie | Kierunki | Stan |
|---|---|---|---|---|---|---|---|
| `map_cinderkin_surface`, `map_cinderkin_melt`, `map_cinderkin_dive` | Trzy paski po kolei. Owad wychodzi ze skały, wytapia otwór i znika. | 3 × 6 | 36×36 | 8 | dół środka u podstawy ściany | bez odbicia | jest |
| `map_cinderkin_great_surface`, `map_cinderkin_great_melt`, `map_cinderkin_great_dive` | Te same trzy fazy wielkiego owada. Przy wyjściu kamera krótko drży. | 3 × 6 | 64×56 | 6 | dół środka u podstawy ściany | bez odbicia | jest |
| `map_cinder_hole_small`, `map_cinder_hole_large` | Dwa stany otworu. Rozżarzona krawędź stygnie po 1,3 s. | po 2 | 20×18, 36×32 | zmiana raz | dół środka u podstawy ściany | bez odbicia | jest |
| `map_cultists_wakers_idle` | Pętla ruchu kilofa, liny i latarni | 4 | 24×32 | 4 | stopy (dół środka) | w miejscu | jest |
| `map_cultists_ninefold_idle` | Pielgrzymi kłaniają się i prostują | 4 | 24×32 | 4 | stopy (dół środka) | w miejscu | jest |
| `map_cultists_oneCoil_idle` | Strażnicy poruszają liną i hakiem | 4 | 24×32 | 4 | stopy (dół środka) | w miejscu | jest |
| `map_cultists_idle` | Płomień drga, płaszcz górnika się porusza | 4 | 26×24 | 4 | dół środka obozu | w miejscu | jest |

`wallSequence.ts` i `wallMotion.ts` wybierają widoczną ścianę na poziomach od −3 do −6. Szansa wynosi 8% na turę, w odległości co najmniej 4 heksów od hydry (`depths.json`). Osobny generator liczb losowych zostawia losowania świata bez zmian. Kod dodaje pomarańczowe światło i kieruje głowy hydry ku owadowi. Bez kompletu pasków dla danego rozmiaru gra pomija animację.

Mały otwór jest dekoracją. W grze `breakthroughs.ts` zapisuje otwory na poziomie i otwiera drogę po przejściu wielkiego owada. Wielki owad towarzyszy też zdarzeniu `tunnelBored`. Do podglądu wystarczy zakończyć turę przy `?scene=map&depth=4&near=cinderBreakthrough&zoom=1.5` lub `?scene=map&depth=4&near=greatCinderkin&zoom=1.3`. Oba podglądy pozostawiają nieprzechodni ślad.

`campMotion.ts` dobiera pierwszą klatkę według heksu. Przy braku paska lub ograniczeniu ruchu (`prefers-reduced-motion`) obóz zachowuje obraz statyczny. Ograniczenie ruchu pomija też animacje chodu i przebicia.
## Surface raids (Scenes 9)

The map uses the original settlement's bottom centre throughout the raid. The first hit reveals the damaged painting. The last impact cross-fades to the collapsed building. A drowning changes the anchor to the waterline in `raidShow.json`. A frightened village stays whole and its windows go dark. All changes are visual.

| Key | Frames | Layout per frame | Timing | Anchor | Direction |
|---|---|---|---|---|---|
| `map_raid_dust` | 6 | 32×24 | 70 ms per frame, once per impact | bottom centre | expanding |
| `map_raid_debris` | 6 pieces | 8×8 | one piece per arc, 450–700 ms | centre | thrown by code |
| `map_villager_flee` | 4 | 8×12 | 90 ms per frame | feet | right, mirrored to run left |
