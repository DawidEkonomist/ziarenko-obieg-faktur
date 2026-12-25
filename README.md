# Ziarenko: obieg faktur (n8n + Power Automate Desktop)

> **Projekt portfolio (CV).** Firma, dostawcy i faktury są zmyślone. Zbudowany z pomocą Claude Code i Perplexity.

![Robot wpisuje fakturę do Księgi](obrazy/robot.gif)

Film (50 s, z podkładem): [obrazy/ziarenko.mp4](obrazy/ziarenko.mp4)

Faktura w PDF wpada przez formularz. n8n czyta ją i sprawdza, dobrą przekazuje robotowi, a wątpliwą człowiekowi. Robot wpisuje dobrą fakturę do programu księgowego, który nie ma API.

```
formularz -> n8n: czyta PDF, 7 kontroli -> dobra    -> plik -> robot -> Księga -> wynik -> rejestr
                                        -> wątpliwa -> człowiek: zatwierdź albo odrzuć
```

## Narzędzia
| Narzędzie | Do czego |
|---|---|
| n8n | 6 przepływów: formularz, odczyt PDF, decyzje, rejestr, obsługa awarii |
| Power Automate Desktop | robot, który obsługuje okno programu księgowego |
| JavaScript (Node.js) | 7 kontroli, budowa przepływów, testy |
| Python (PyMuPDF) | 60 faktur PDF i klucz odpowiedzi |
| C# (WinForms) | program księgowy bez API, na którym pracuje robot |
| Claude Code | wspólna budowa kodu, testy, szukanie błędów |
| Perplexity | przegląd ogłoszeń o pracę i porównanie projektu z wymaganiami |
| HTML, CSS, FFmpeg | film |

![Przepływ w n8n](obrazy/n8n.png)

## Co sprawdza n8n
Czytelność pliku, cyfrę kontrolną NIP, czy dostawca jest znany, netto + VAT = brutto, zmianę numeru konta, duplikat, kwotę od 20 000 zł.

## Zmierzone (25.12.2026, próba na 60 fakturach)
| Co | Wynik |
|---|---|
| Decyzje zgodne ze spisanymi wcześniej odpowiedziami | 60 z 60 |
| Dobre / zatrzymane | 45 / 15 |
| Przyjęcie i sprawdzenie wszystkich | 16–30 s |
| Faktury przekazane robotowi | 48: 45 dobrych i 3 zatwierdzone (w próbie za człowieka decydował skrypt według ustalonych zasad) |
| Wpisane przez robota i zgodne z kluczem w każdym polu | 48 z 48, bez podwójnych wpisów |
| Czas robota na jedną fakturę | mediana 6,7 s (od 6,4 do 11,2 s) |
| Wszystkie 60 faktur od wysłania do końca | 7,6 min |
| Zatrzymane na dobre | 5 odrzuconych, 7 do ręcznego wpisania |
| Dwie takie same faktury wysłane naraz | jedna przeszła, druga zatrzymana |
| Zniknął folder dla robota | awaria widoczna, sprawa wróciła sama po 66 s |
| Restart n8n w trakcie decyzji | decyzje przetrwały |

Faktury i odpowiedzi do nich przygotował ten sam generator, więc 60 z 60 mówi, że kontrole działają zgodnie z założeniami. Nie mówi, jak projekt poradzi sobie z dowolną fakturą z rynku: czyta dwa układy PDF.

Pierwsza próba robota na 60 fakturach została przerwana, bo wyszły dwa błędy. Co to było i jak zostały naprawione: `Dziennik błędów.md`. Wyniki w tabeli są z próby po poprawkach. Powtórka od zera dała to samo: 48 z 48 zgodnych, mediana 7,5 s, całość 8,7 min.

## A co z KSeF?
KSeF jest w Polsce wprowadzany od 1 lutego 2026, od tego dnia także dla odbierających faktury. Tam faktura to dane, a nie PDF. Ten projekt nie łączy się z KSeF. W takiej wersji pobranie z KSeF zastąpiłoby krok „czytaj PDF”, a kontrole, decyzja człowieka i robot zostałyby bez zmian. Terminy: [ksef.podatki.gov.pl](https://ksef.podatki.gov.pl/etapy-wdrozenia-ksef/).

**Jeszcze niegotowe:** pomiar, ile te same faktury zajmują człowiekowi. Dopóki go nie ma, projekt nie podaje oszczędności czasu.

## Uruchomienie
Program Księga zbuduj z kodu: `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /target:winexe /out:ksiega\KsiegaZiarenka.exe ksiega\KsiegaZiarenka.cs`

Robota wklej według `power-automate/Przepis na robota.md`. Pliki `n8n/do-importu` mają ścieżkę `C:/Ziarenko`, zmień ją na swoją albo uruchom `n8n/ustaw.mjs`.

`Uruchom Ziarenko.cmd` (Windows, Node.js, n8n 2.50.20 w folderze z `N8N_KAT`). Rejestr: http://localhost:5680/webhook/ziarenko-rejestr

## Pliki
- `n8n/przeplywy.mjs`: 6 przepływów, `n8n/do-importu`: te same jako JSON
- `n8n/kontrola.js`: odczyt i 7 kontroli
- `ksiega/`: program księgowy bez API (C#, WinForms)
- `power-automate/`: przepis i pełny zapis robota (`robot.txt`, 100 akcji)
- `generator/faktury.py`: 60 faktur i klucz odpowiedzi
- `testy/`: `kontrola.test.cjs`, `przebieg.mjs`, `awarie.mjs` (dwa ostatnie tylko na próbnym n8n), `glowna-proba.mjs` (z prawdziwym robotem), `od-nowa.mjs` (kopia danych i czysty start)
