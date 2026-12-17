# LG-NEWS

[Otwórz w przeglądarce](https://mariuszmjm.github.io/M3U8-TV-KAMERA-POLSKA/test/lg-news/)

Statyczna aplikacja po polsku do wyświetlania wiadomości i słuchania radia w przeglądarce, w tym na telewizorach LG. Do uruchomienia lokalnego wystarczy serwer HTTP w tym katalogu, np. `python3 -m http.server 3000`. Strona korzysta z JavaScriptu i dostępu do internetu. Nie wymaga instalacji aplikacji webOS.

## Obsługa

- Strzałki góra i dół wybierają pasek, lewo i prawo zmieniają zestaw. OK otwiera wiadomość, Wstecz lub Esc zamyka okno.
- Czerwony lub R otwiera Radio Finder, zielony lub P włącza lub zatrzymuje radio. Żółty lub spacja zatrzymuje zmianę wiadomości. Niebieski lub U otwiera ustawienia. F przełącza pełny ekran. Dostępność kolorowych przycisków i pełnego ekranu zależy od przeglądarki.
- Domyślnie widać siedem pasków. Można wybrać od czterech do ośmiu oraz interwał od 10 do 60 sekund. Wagi kategorii wynoszą 0, 1, 2 i 4. Algorytm uwzględnia dostępność wiadomości i unika identycznych tytułów w jednym zestawie. Gdy wiadomości jest mniej niż pasków, ekran wypełniają dostępne pozycje.
- W ustawieniach reklamy wybierz numer paska i własny tekst, grafikę HTTPS lub plik PNG, JPG albo WebP do 1 MB. Domyślna grafika „orbita” to fikcyjny przykład. Ustawienia, logo i stacje pozostają w pamięci lokalnej danej przeglądarki. Aplikacja nie wysyła ich do repozytorium.

## Kategorie i wybór województw

W **Ustawieniach → Kategorie** możesz zmieniać częstotliwość dla 11 grup tematycznych. Nowe kategorie Podatki, Ciekawostki i Regionalne domyślnie mają częstotliwość „Normalnie”. Aktualizacja zachowuje wcześniejszy wybór dla pozostałych ośmiu grup.

W **Ustawieniach → Regiony** domyślnie zaznaczone są wszystkie województwa. Aby wybrać kilka, użyj „Odznacz wszystkie”, zaznacz województwa przyciskiem OK i wybierz „Zapisz ustawienia”. Aby wyłączyć wiadomości lokalne, w zakładce Kategorie wybierz „Wył.” przy Regionalnych.

Na paskach pojawiają się kolejno wiadomości z wybranych województw, o ile są dostępne. Wydanie lokalne określa województwo, a filtr pomija nagłówki wyraźnie wskazujące na inny region. Część artykułów może dotyczyć kilku miejsc. Źródła regionalne obejmują serwisy samorządowe i urzędowe w bazie tłumaczeń oraz dotychczasowe regionalne kanały uzupełniające. Wyłączono sieć Liczy się/Liczą się. Przy dużej liczbie wybranych województw aplikacja zmienia pobierane wydania przy kolejnych odświeżeniach. Przy problemach z połączeniem korzysta z pamięci ostatnich odczytów, uwzględniając bieżący wybór województw.

## Dane

Wiadomości pochodzą z kanałów RSS i publicznych interfejsów WordPress wydawców wymienionych w plikach `news.js` i `regions.js`. Część kanałów jest dostępna przez usługę rss2json. Aplikacja sprawdza aktualizacje co 10 minut przy otwartej stronie. Usługi zewnętrzne mogą wprowadzać opóźnienia. Zapisane artykuły są pomijane po siedmiu dniach od daty publikacji. Grafiki kategorii są ilustracjami wygenerowanymi na potrzeby aplikacji. Nagłówki i opisy pochodzą od wskazanych wydawców.

## Radio Finder

**Katalog LG** zawiera stacje startowe, katalog LG-INFO i zapisane stacje. Przycisk **Kraj** otwiera listę Radio Browser z polskimi nazwami. Wpisz nazwę lub kod kraju albo wybierz go strzałkami. **Cały świat** usuwa ograniczenie do jednego kraju. Zakładka **Online** i przycisk **Szukaj w Radio Browser** uruchamiają wyszukiwanie. Na małym ekranie użyj **Kraj i filtry**.

Możesz wpisać nazwę, gatunek i język (np. „jazz” i „english”), wybrać kodek, ustawić sortowanie i liczbę wyników na stronie. Strzałki obok numeru strony pobierają kolejne wyniki. Domyślne filtry pokazują stacje HTTPS bez HLS, oznaczone przez katalog jako sprawne. **Wyczyść** wyłącza filtry. Przy stacjach HTTP można sprawdzić szczegóły i skopiować adres. Odtwarzanie wymaga bezpiecznego strumienia i kodeka obsługiwanego przez przeglądarkę.

- **3** otwiera Radio Finder. **OK** na stacji włącza radio. Ponowne OK na grającej stacji lub Wstecz zamyka panel.
- **←** z nazwy stacji przenosi do wyboru kraju. **→** i **OK** zapisują gwiazdkę. Przy co najmniej dwóch ulubionych **6** i **7** zmieniają stację wśród ulubionych. Gwiazdki każdej aplikacji są zapisywane lokalnie i widoczne też w katalogu drugiej aplikacji w tej samej przeglądarce.
- Kwadraty przy nazwach pozwalają zbudować listę **Wybrane** z różnych wyszukiwań. **Test i eksport** sprawdza do 100 stacji jednocześnie w partiach po trzy. Test czyta do 16 KiB strumienia i sprawdza dostęp CORS oraz trzy kolejne ramki MP3.
- Można skopiować adresy lub pobrać M3U, CSV i JSON dla LG. Eksport obejmuje bezpośrednie adresy HTTPS bez HLS. Domyślnie uwzględnia tylko potwierdzone próbki. Przycisk **…** otwiera adres i test pojedynczej stacji.

Przycisk **Dodaj / importuj** przyjmuje adres HTTPS lub plik JSON i pozwala zapisać stacje w ulubionych LG-NEWS. Zakładka **Moje stacje** pokazuje listę zapisaną w LG-INFO. Obie aplikacje korzystają ze wspólnych plików `radio-finder.js`, `radio-catalog.js` i `radio-finder.css` z katalogu `../lg-info/`.

Krój Inter jest dołączony na licencji [SIL Open Font License 1.1](ofl.txt).

## Aktualizacja katalogu źródeł

Priorytetem są oficjalne portale gmin, powiatów, miast i regionów, z weryfikacją prawa do ponownego użycia i tłumaczenia. Kandydaci bez ustalonych warunków nie są aktywowani. Kontrola techniczna krajowych kanałów RSS działa codziennie; proces międzynarodowy weryfikuje źródła i odświeża bazę co sześć godzin. Przegląd nowych źródeł jest zaplanowany co dwa dni. Usunięto 48 adresów Liczy się/Liczą się oraz wyczyszczono logicznie ich lokalną pamięć podręczną.
