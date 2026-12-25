# Dziennik błędów robota

Prawdziwe potknięcia z budowy, 25.12.2026. Każde: co się stało, dlaczego, co zmieniłem, jak sprawdziłem.

## 1. W Księdze pojawił się numer „pKK 31/12/2026race”
- **Skutek:** robot zgłosił „wpisana”, choć numer faktury był zły.
- **Przyczyna:** robot wpisywał klawiaturą w okno na wierzchu. Ktoś w tym czasie pisał i jego litery trafiły do pola.
- **Zmiana:** wpisywanie w trybie „symuluj akcję”, który nie używa klawiatury. Przed zapisem robot czyta 8 pól i porównuje je z fakturą.
- **Sprawdzenie:** pisanie w Notatniku przez całą próbę, zero obcych liter w Księdze. Celowo podmieniony NIP: robot nie zapisał, wyczyścił pola i wpisał poprawnie za drugim razem.

## 2. Faktura zapisana, a robot zgłosił błąd
- **Skutek:** wpis był w Księdze, a rejestr pokazywał „błąd wpisu”. Człowiek mógłby wpisać fakturę drugi raz.
- **Przyczyna:** po kliknięciu „Zapisz” robot na chwilę nie znalazł okna i nie odczytał odpowiedzi.
- **Zmiana:** drugie podejście po potknięciu. Jeśli wpis już jest, Księga podaje jego numer i robot go oddaje.
- **Sprawdzenie:** Księga zamknięta w połowie wpisywania. Robot ją otworzył i wpisał fakturę za drugim razem, bez podwójnego wpisu.

## 3. Zrzut przy uszkodzonym pliku pokazywał poprzednią fakturę
- **Skutek:** mylący dowód przy szukaniu przyczyny.
- **Przyczyna:** robot najpierw czytał plik, a dopiero potem czyścił pola.
- **Zmiana:** najpierw czyszczenie, potem czytanie pliku.

## Czego robot nadal nie umie
- Nie pracuje bez zalogowanego użytkownika. Praca bez nadzoru wymaga płatnego planu.
- Gdy w Księdze zmieni się wewnętrzna nazwa pola, robot zgłosi błąd i trzeba wskazać pole od nowa.
