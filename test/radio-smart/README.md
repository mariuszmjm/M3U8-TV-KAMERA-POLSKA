# Radio Finder – wersja testowa 1.0 (20.12.2026)

Zmiany na osobnej gałęzi **radio-smart-tests**. Wersja produkcyjna main i harmonogram LIBRA NEWS pozostają bez zmian. Nie przestawiaj GitHub Pages na tę gałąź bez decyzji o publikacji.

## Uruchomienie

1. Pobierz ZIP gałęzi radio-smart-tests i rozpakuj cały katalog repozytorium (nie sam podfolder).
2. Na Windowsie, jeśli Python jest zainstalowany, uruchom z podfolderu `test/radio-smart` plik `START-TEST-PC.cmd`. Otworzy się laboratorium pod adresem http://127.0.0.1:8766/test/radio-smart/test.html.
3. Laboratorium sprawdza mechanizm bez żadnej transmisji audio. Wybierz tryb inteligentny, uruchom test, zasymuluj dwa świeże sygnały, sprawdź różne tryby, nieaktualne sygnały i wyczerpanie rezerwy.
4. W laboratorium są odnośniki do istniejących aplikacji z parametrem `?radioTest=1`. Zwykłe uruchomienie bez parametru nie pokazuje przycisku TEST.
5. Na rzeczywistym TV/test na wspólnej sieci lokalnej (tylko z zaufanego LAN): z katalogu głównego repozytorium uruchom `py -3 -m http.server 8766 --bind 0.0.0.0`, odczytaj prywatny IPv4 komputera (`ipconfig`), otwórz na TV `http://ADRES-IP:8766/test/radio-smart/test.html`. Pozwól zaporze tylko na sieć prywatną. Przerwij serwer Ctrl+C po teście. To lokalny HTTP; transmisje radiowe pozostają HTTPS. API/odtwarzanie zależą od CORS, TLS i polityk webOS. Nie udostępniaj portu w Internecie.

## Tryby użytkownika

- Normalny (domyślny) – zwykłe odtwarzanie.
- Inteligentny – wybiera do 5 stacji, z preferencją zgodnego gatunku, innych znanych właścicieli i deklaracji bez reklam. W panelu LG można jawnie wskazać pulę, zaznaczając co najmniej dwie stacje i uruchamiając jedną z nich. Poprzednią stację pomija 5 minut. Gdy nie ma rezerwy, pozostawia bieżącą transmisję. Nie ma losowego przełączania na podstawie upływu czasu.
- Bez reklam – tylko istniejące oficjalne bezpośrednie URL, których nadawca deklaruje brak reklam komercyjnych; reklamy pośredników, dżingle i zmiany w przyszłości pozostają możliwe.

W trybie inteligentnym inna stacja zaczyna grać dopiero po zatrzymaniu poprzedniej przez istniejący odtwarzacz. Osobne audio nie jest pobierane z rezerwowych stacji, nie ma retransmisji, zapisywania nagrań ani wycinania reklam. Przejście nie jest jeszcze gwarantowanym płynnym crossfade'em. Blokada autoplay, nieobsługiwany kodek, awaria sieci lub CORS mogą wymagać ponownego naciśnięcia Play.

## Rzeczywiste wykrywanie reklam: status i kontrakt danych

Silnik obsługuje jawne metadane, sprawdza świeżość i wymaga dwóch odrębnych, kolejnych pozytywnych obserwacji. Nie interpretuje mowy, ciszy, tytułu utworu ani ogólnego tagu jako dowodu reklamy. Odczyt metadanych dotyczy tylko aktualnie grającej stacji, co najmniej co 15 s.

**Na razie nie ma aktywnego adaptera dla prawdziwych stacji**. Nie znaleziono zatwierdzonego publicznego źródła, które jednocześnie wskazuje blok reklamowy, podaje aktualny czas, zezwala na automatyczny odczyt i działa z CORS. Bez takiego adaptera radio gra normalnie; na ekranie jest status o braku metadanych. TEST symuluje zdarzenie po ręcznym naciśnięciu, laboratorium sprawdza również automatykę dwóch sygnałów. Nie oznacza to, że rozpoznawanie reklam w eterze zostało już zweryfikowane.

Administrator może później dodać do tablicy `metadata` adapter dla udokumentowanego i zaakceptowanego endpointu HTTPS. Format jest następujący:

```json
{
  "rule": {"kind":"url", "value":"https://radio-example.net/stream"},
  "endpoint": "https://radio-example.net/metadata",
  "evidence": "https://radio-example.net/terms",
  "enabled": false,
  "intervalMs": 15000
}
```

Przykład jest fikcyjny, nie aktywować. Odpowiedź endpointu musi mieć postać `{"advertisement":true,"observedAt":"2026-12-20T12:00:00Z"}`, z aktualizowanym czasem źródłowym. Nie używamy losowych API ani obejścia CORS. Przed aktywacją zweryfikuj uprawnienie, warunki pobierania, semantykę pola, świeżość, CORS oraz testy na docelowym urządzeniu. Jeżeli nadawca używa innego formatu, trzeba dodać udokumentowany adapter, nie zakładać zgodności.

## Administrator

Otwórz `admin.html`. Możesz ustawiać reguły dowolnej grupy, dodać pojedynczą stację poprzez dokładny URL, nazwę, domenę lub UUID, ustalić datę wygaśnięcia i przywrócić regułę, sprawdzić dopasowanie bez wysyłania danych poza przeglądarkę.

Edytor jest wyłącznie **roboczy** i można go otworzyć lokalnie; nie jest uwierzytelnionym panelem Cloudflare. Nie ma w kodzie hasła ani klucza GitHub. Autoryzowany zapis wymaga zalogowania do GitHuba i edycji `test/radio-smart/policy.js` na testowej gałęzi. Wyłącznie użytkownik z prawem zapisu może zmieniać politykę centralną. Publiczny kod oraz konfiguracja nie są tajne, mimo braku przycisku wykluczania w publicznym interfejsie. Wersje stron pobierają aktualną konfigurację po odświeżeniu (cache przeglądarki/CDN może opóźniać zmianę). Docelowy panel online można dodatkowo chronić Cloudflare Access i autoryzować zapis po stronie serwera, wymaga to osobnej konfiguracji konta i bezpiecznego backendu.

Stan początkowy: odwracalne wykluczenie znanych, zidentyfikowanych wpisów Grupy Eurozet do ręcznego przywrócenia. Obejmuje charakterystyczne polskie nazwy, oficjalne domeny i znane adresy strumieni. Reguła nie jest uniwersalną bazą własności wszystkich aliasów, UUID i CDN. Nie blokuj całych współdzielonych domen CDN. Radio Plus jest siecią współpracujących nadawców z koncesjami lokalnych podmiotów kościelnych – pozostawiono ją jako odrębną, aktywną grupę do decyzji administratora. Nie blokujemy stacji tylko na podstawie sprzedaży reklam przez Eurozet.

Źródła właścicielskie:
- https://www.eurozet.pl/O-nas/Grupa-kapitalowa
- https://www.eurozet.pl/O-nas/Nasze-marki
- https://www.eurozet.pl/Nasze-marki/Stacje-radiowe/Radio-Plus
- https://newsroom.eurozet.pl/476821-radio-plus-rozdaje-unikatowe-kasety-magnetofonowe

Radio Swiss Jazz, Classic i Pop: deklaracje oraz bezpośrednie strumienie w `policy.js`. Swiss Pop zmienia operatora 5.01.2027, więc zweryfikuj ponownie deklarację. Linki dostępu dla odbiorników nie są automatycznie zgodą na każdą publiczną formę integracji; przed szerszą dystrybucją sprawdzić warunki nadawców.

## Próby

`node test/radio-smart/test-smart.js` – testy jednostkowe bez sieci. Testy integracyjne w prawdziwej przeglądarce i docelowym webOS są oddzielnym etapem. Nie wprowadzano zmian w pozostałych funkcjach aplikacji poza filtrami/radiem. WERSJA TESTOWA: brak gwarancji wykrywania reklam realnych oraz kompatybilności z autoodtwarzaniem na starszych TV.

Lista do odhaczenia:
- [ ] Normalne odtwarzanie, zmiana ręczna, pilot.
- [ ] Szukaj „Radio ZET”, „Antyradio”, „TOK FM” (wyniki rozpoznane przez reguły nie powinny się pojawić).
- [ ] Zapisana stacja wykluczona nie powinna ruszyć; przywrócenie centralne po odświeżeniu.
- [ ] Tryb bez reklam pokazuje wyłącznie zatwierdzone adresy.
- [ ] Tryb inteligentny, co najmniej dwie sprawne stacje tego samego gatunku, TEST i kontrola jednej aktywnej transmisji.
- [ ] Brak rezerwy – brak zapętlenia.
- [ ] Dźwięk kamer, zmiana kamer, prezentacja WESOŁKA i wiadomości bez regresji.
