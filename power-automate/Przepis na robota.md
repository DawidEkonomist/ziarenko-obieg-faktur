# Robot w Power Automate Desktop

Stan 25.12.2026: zbudowany i uruchomiony. Przepływ nazywa się `Ziarenko - wpisz faktury` i ma 100 akcji. Pełny zapis kroków: `robot.txt`.

Robot robi to, co księgowa: bierze fakturę z folderu, wpisuje ją w okno Księgi, sprawdza odpowiedź programu i odkłada plik.

## Jak uruchomić
1. Uruchom `Uruchom Ziarenko.cmd`.
2. W Power Automate otwórz przepływ `Ziarenko - wpisz faktury` i kliknij „Uruchom”.
3. Robot sam nie kończy: co 5 sekund zagląda do folderu. Zatrzymujesz go przyciskiem „Zatrzymaj”.

Robot wpisuje w tle, więc możesz pisać w innym oknie. Nie zmieniaj tylko nic w samej Księdze.

## Co robi po kolei
| Krok | Co się dzieje |
|---|---|
| 1 | Pobiera pliki z `wymiana\do wpisania`, od najstarszego |
| 2 | Uruchamia Księgę, jeśli jest zamknięta |
| 3 | Czyści pola i czyta fakturę z pliku |
| 4 | Wypełnia 8 pól, czyta je z powrotem i porównuje z fakturą. Zgodne: klika „Zapisz fakturę” |
| 5 | Czyta napis pod polami, najwyżej 10 prób co pół sekundy |
| 6 | „Zapisano: …” oznacza `wpisana`; robot zapamiętuje numer wpisu |
| 7 | „faktura już jest jako …” też oznacza `wpisana`, z numerem z Księgi |
| 8 | Potknięcie robota: jeszcze jedna próba od początku. Odmowa Księgi albo druga porażka: `błąd wpisu`, opis i zrzut okna w `blad` |
| 9 | Zapisuje odpowiedź dla n8n w `wyniki` |
| 10 | Przenosi plik do `wpisane` albo `blad` |

## Dlaczego tak
- Krok 7: gdy robot padnie zaraz po zapisie, plik zostanie w folderze. Przy następnej próbie Księga powie, że faktura już jest. Dzięki temu nie ma podwójnych wpisów.
- Krok 9 jest przed 10: najpierw odpowiedź dla n8n, potem porządki. Odwrotnie dałoby się zgubić wynik.
- Zrzut obejmuje tylko okno na wierzchu, nie cały ekran.
- Pola są rozpoznawane po stałej nazwie w programie, nie po miejscu na ekranie. Okno można przesunąć.
- Folder zamiast połączenia przez chmurę: uruchamianie robota z chmury wymaga płatnego planu.

## Próby awarii (25.12.2026, na osobnych danych)
| Próba | Wynik |
|---|---|
| Nazwa ze znakami `Żółć & {test} 100% + ^~(ą)` | wpisana bez zmian |
| Netto i VAT nie dają brutto | `błąd wpisu` z powodem i zrzutem |
| Faktura już jest w Księdze | brak drugiego wpisu, oddany numer pierwszego |
| Uszkodzony plik | `błąd wpisu`, robot pracuje dalej |
| Księga zamknięta w połowie wpisywania | robot ją otwiera i wpisuje fakturę za drugim razem |
| Ktoś zmienił NIP w oknie przed zapisem | robot nie zapisuje, wpisuje od nowa |
| Pisanie w innym programie przez całą próbę | żadna litera nie trafiła do Księgi |

Skąd się wzięły te zabezpieczenia: `Dziennik błędów.md`.

## Jak odtworzyć robota od zera
1. Nowy przepływ, Power Fx wyłączony.
2. W „Elementy interfejsu użytkownika” wskaż z Ctrl 8 pól, dwa przyciski i napis stanu.
3. W `robot.txt` podmień `{FOLDER}`, `{PROGRAM}` i `{ARGUMENT}` (ukośniki podwójnie, argument może być pusty), skopiuj całość i wklej w pusty przepływ.
