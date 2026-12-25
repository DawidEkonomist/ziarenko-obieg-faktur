# -*- coding: utf-8 -*-
"""60 zmyslonych faktur PDF dla fikcyjnej sieci piekarni Ziarenko: 45 dobrych i 15 do zatrzymania.
Stale ziarno: kazde uruchomienie daje te same faktury. NIP-y zaczynaja sie od 000 (taki urzad nie istnieje), konta od samych zer banku."""
import csv
import datetime as dt
import random
import sys
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import pymupdf

KAT = Path(__file__).resolve().parents[1]
DOSTAWCY = [  # nazwa, rodzaj, termin, stawka VAT, wzor numeru, uklad
    ("Młyn Zbożowy Dolina (fikc.)", "Surowce", 21, 5, "MZD/12/2026/{:03d}", "A"),
    ("Mleczarnia Pogórze (fikc.)", "Surowce", 14, 5, "{:04d}/MP/26", "B"),
    ("Hurtownia Bakalii Sezam (fikc.)", "Surowce", 30, 8, "FS-2026-12-{:03d}", "A"),
    ("Energia Małopolska (fikc.)", "Energia", 14, 23, "EM/{:05d}/2026", "B"),
    ("Kamienice Krakowskie (fikc.)", "Czynsz", 10, 23, "KK {:02d}/12/2026", "A"),
    ("Pakowanie Plus (fikc.)", "Opakowania i inne", 30, 23, "PP/2026/{:04d}", "B"),
]
OBCY = ("Usługi Biurowe Kwant (fikc.)", "Inne", 7, 23, "UBK/{:03d}/2026", "A")


def nip(n):
    """Poprawny rachunkowo NIP z przedrostkiem 000."""
    while True:
        c = f"000{n:06d}"
        k = sum(int(a) * b for a, b in zip(c, (6, 5, 7, 2, 3, 4, 5, 6, 7))) % 11
        if k < 10:
            return c + str(k)
        n += 1


def konto(n):
    b = "00000000" + f"{n:016d}"
    return f"{98 - int(b + '252100') % 97:02d}" + b


NIP = {d[0]: nip(120000 + i * 7919) for i, d in enumerate(DOSTAWCY + [OBCY])}
KONTO = {d[0]: konto(4100000 + i * 991) for i, d in enumerate(DOSTAWCY + [OBCY])}


def kwota(d):
    s = f"{d:,.2f}".replace(",", " ").replace(".", ",")
    return s + " zł"


def pdf(f, plik):
    spacje = lambda k: k[:2] + " " + " ".join(k[2 + i:6 + i] for i in range(0, 24, 4))
    n = f["nip"]
    if f["uklad"] == "A":
        t = f"""<h1>FAKTURA VAT</h1><p>Numer faktury: {f['numer']}</p><p>Data wystawienia: {f['data']}</p><p>Termin płatności: {f['termin']}</p>
        <h3>Sprzedawca</h3><p>{f['dostawca']}</p><p>NIP: {n}</p><h3>Nabywca</h3><p>Ziarenko Piekarnie (fikc.)</p><p>NIP nabywcy: {nip(999000)}</p>
        <p>Za co: {f['rodzaj']}, stawka {f['stawka']}%</p><p>Netto: {kwota(f['netto'])}</p><p>VAT: {kwota(f['vat'])}</p><p><b>Brutto: {kwota(f['brutto'])}</b></p><p>Konto: {spacje(f['konto'])}</p>"""
    else:
        d = lambda x: x.strftime("%d.%m.%Y")
        t = f"""<h2>{f['dostawca']}</h2><p>NIP {n[:3]}-{n[3:6]}-{n[6:8]}-{n[8:]}</p><h1>Faktura nr {f['numer']}</h1><p>Wystawiono {d(f['data'])}, płatne do {d(f['termin'])}</p>
        <p>Nabywca: Ziarenko Piekarnie (fikc.), NIP nabywcy {nip(999000)}</p><p>{f['rodzaj']} (VAT {f['stawka']}%)</p>
        <p>Wartość netto {kwota(f['netto'])}</p><p>Kwota VAT {kwota(f['vat'])}</p><h3>Do zapłaty {kwota(f['brutto'])}</h3><p>Nr rachunku {spacje(f['konto'])}</p>"""
    t += "<p style='color:#888;font-size:9px'>Dokument zmyślony, przygotowany do projektu szkoleniowego. Nie jest fakturą.</p>"
    doc = pymupdf.open()
    s = doc.new_page(width=595, height=842)
    s.insert_htmlbox(pymupdf.Rect(60, 60, 535, 780), t, css="body{font-family:sans-serif;font-size:12px}h1{font-size:20px}")
    if f["blad"] == "nieczytelna":        # skan: sam obraz, bez tekstu
        px = s.get_pixmap(dpi=90)
        doc = pymupdf.open()
        s = doc.new_page(width=595, height=842)
        s.insert_image(s.rect, pixmap=px)
    doc.set_metadata({})
    doc.save(plik, garbage=4, deflate=True, no_new_id=True)


def zbuduj():
    r = random.Random(20261225)
    licz = {}

    def nowa(d, blad="", duza=False):
        nr = licz[d[0]] = licz.get(d[0], r.randint(3, 40)) + 1
        netto = Decimal(r.randint(2_200_000, 4_800_000) if duza else r.randint(18_000, 1_550_000)) / 100
        vat = (netto * d[3] / 100).quantize(Decimal("0.01"), ROUND_HALF_UP)
        data = dt.date(2026, 12, 1) + dt.timedelta(days=r.randint(0, 22))
        return {"numer": d[4].format(nr), "dostawca": d[0], "nip": NIP[d[0]], "konto": KONTO[d[0]], "rodzaj": d[1], "stawka": d[3], "uklad": d[5],
                "data": data, "termin": data + dt.timedelta(days=d[2]), "netto": netto, "vat": vat, "brutto": netto + vat, "blad": blad}

    dobre = [nowa(DOSTAWCY[i % 6]) for i in range(45)]
    zle = []
    for i in range(3):
        f = nowa(DOSTAWCY[i], "nip")
        f["nip"] = f["nip"][:-1] + str((int(f["nip"][-1]) + 3) % 10)
        zle.append(f)
    for i in range(3):
        f = nowa(DOSTAWCY[i + 3], "suma")
        f["brutto"] += Decimal(("0.10", "100.00", "-9.00")[i])
        zle.append(f)
    zle += [nowa(OBCY, "dostawca") for _ in range(2)]
    for i in range(2):
        f = nowa(DOSTAWCY[i * 3], "konto")
        f["konto"] = konto(77700000 + i)
        zle.append(f)
    zle += [nowa(DOSTAWCY[1], "nieczytelna"), nowa(DOSTAWCY[0], "kwota", duza=True)]
    wszystkie = dobre + zle
    r.shuffle(wszystkie)
    for f in r.sample(dobre[:30], 3):    # duplikat zawsze po oryginale
        wszystkie.insert(r.randint(wszystkie.index(f) + 1, len(wszystkie)), {**f, "blad": "duplikat"})
    return wszystkie


def main(cel=KAT / "faktury"):
    cel = Path(cel)
    cel.mkdir(parents=True, exist_ok=True)
    with open(cel / "oczekiwane.csv", "w", encoding="utf-8", newline="") as o:
        w = csv.writer(o, delimiter=";")
        w.writerow(["plik", "numer", "dostawca", "nip", "data", "termin", "netto", "vat", "brutto", "powod_zatrzymania"])
        for i, f in enumerate(zbuduj(), 1):
            n = f"faktura-{i:02d}.pdf"
            pdf(f, cel / n)
            w.writerow([n, f["numer"], f["dostawca"], f["nip"], f["data"], f["termin"], f["netto"], f["vat"], f["brutto"], f["blad"]])
    with open(cel / "dostawcy.json", "w", encoding="utf-8") as o:
        import json
        json.dump([{"nazwa": d[0], "nip": NIP[d[0]], "konto": KONTO[d[0]], "rodzaj": d[1]} for d in DOSTAWCY], o, ensure_ascii=False, indent=1)
    print("faktury:", len(list(cel.glob("*.pdf"))))


if __name__ == "__main__":
    main(*sys.argv[1:])
