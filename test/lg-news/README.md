# LG-NEWS

[Otwórz w przeglądarce](https://mariuszmjm.github.io/M3U8-TV-KAMERA-POLSKA/test/lg-news/)

Statyczna aplikacja po polsku do wyświetlania wiadomości i słuchania radia w przeglądarce, w tym na telewizorach LG. Do uruchomienia lokalnego wystarczy serwer HTTP w tym katalogu, np. `python3 -m http.server 3000`. Strona korzysta z JavaScriptu i dostępu do internetu. Nie wymaga instalacji aplikacji webOS.

## Obsługa

- Strzałki góra i dół wybierają pasek, lewo i prawo zmieniają zestaw. OK otwiera wiadomość, Wstecz lub Esc zamyka okno.
- Czerwony lub R otwiera Radio Finder, zielony lub P włącza lub zatrzymuje radio. Żółty lub spacja zatrzymuje zmianę wiadomości. Niebieski lub U otwiera ustawienia. F przełącza pełny ekran. Dostępność kolorowych przycisków i pełnego ekranu zależy od przeglądarki.
- Domyślnie widać siedem pasków. Można wybrać od czterech do ośmiu oraz interwał od 10 do 60 sekund. Wagi kategorii wynoszą 0, 1, 2 i 4. Algorytm uwzględnia dostępność wiadomości i unika identycznych tytułów w jednym zestawie. Gdy wiadomości jest mniej niż pasków, ekran wypełniają dostępne pozycje.
- W ustawieniach reklamy wybierz numer paska i własny tekst, grafikę HTTPS lub plik PNG, JPG albo WebP do 1 MB. Domyślna grafika „orbita” to fikcyjny przykład. Ustawienia, logo i stacje pozostają w pamięci lokalnej danej przeglądarki. Aplikacja nie wysyła ich do repozytorium.

## Dane

Wiadomości pochodzą z RSS wydawców wymienionych w pliku `news.js`. Część kanałów jest dostępna przez usługę rss2json. Aplikacja sprawdza aktualizacje co 10 minut przy otwartej stronie. Usługi zewnętrzne mogą wprowadzać opóźnienia. Zapisane artykuły są pomijane po siedmiu dniach od daty publikacji. Grafiki kategorii są ilustracjami wygenerowanymi na potrzeby aplikacji. Nagłówki i opisy pochodzą od wskazanych wydawców.

Wyszukiwarka korzysta z wbudowanej listy, katalogu LG-INFO i bazy [Radio Browser](https://www.radio-browser.info/). Można dodać adres HTTPS ze strumieniem MP3 lub zaimportować listę JSON z [Radio Finder](../radio-finder/). Odtwarzanie rozpoczyna się po wybraniu stacji lub naciśnięciu przycisku odtwarzania. Dostępność strumieni zależy od nadawców oraz możliwości przeglądarki.

Krój Inter jest dołączony na licencji [SIL Open Font License 1.1](ofl.txt).
