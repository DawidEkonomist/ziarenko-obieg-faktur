// Ksiega Ziarenka: maly program ksiegowy BEZ API. Celowo da sie go obslugiwac tylko oknem, jak wiele starych programow w firmach.
using System; using System.Drawing; using System.Globalization; using System.IO; using System.Linq; using System.Text; using System.Windows.Forms;
class Ksiega : Form {
  readonly string plik; readonly TextBox[] pola; readonly Label status; readonly DataGridView lista; readonly Button zapisz;
  static readonly string[] N = { "NumerFaktury", "NIP", "Dostawca", "DataWystawienia", "TerminPlatnosci", "Netto", "VAT", "Brutto" };
  static readonly string[] E = { "Numer faktury", "NIP", "Dostawca", "Data wystawienia", "Termin płatności", "Netto", "VAT", "Brutto" };
  Ksiega(string p) {
    plik = p; Text = "Księga Ziarenka"; Name = "KsiegaZiarenka"; ClientSize = new Size(860, 560); StartPosition = FormStartPosition.CenterScreen; Font = new Font("Segoe UI", 10); MinimumSize = new Size(700, 500);
    pola = new TextBox[N.Length];
    for (int i = 0; i < N.Length; i++) {
      Controls.Add(new Label { Text = E[i], Location = new Point(20, 24 + i * 32), Size = new Size(140, 24) });
      pola[i] = new TextBox { Name = N[i], AccessibleName = E[i], Location = new Point(165, 20 + i * 32), Size = new Size(320, 26), TabIndex = i }; Controls.Add(pola[i]);
    }
    zapisz = new Button { Name = "Zapisz", Text = "Zapisz fakturę", Location = new Point(520, 20), Size = new Size(150, 38), TabIndex = 8 }; zapisz.Click += (s, e) => Zapisz(); Controls.Add(zapisz);
    var czysc = new Button { Name = "Wyczysc", Text = "Wyczyść pola", Location = new Point(520, 66), Size = new Size(150, 32), TabIndex = 9 }; czysc.Click += (s, e) => { foreach (var t in pola) t.Clear(); status.Text = "Gotowe do wpisania"; pola[0].Focus(); }; Controls.Add(czysc);
    status = new Label { Name = "Status", Text = "Gotowe do wpisania", Location = new Point(20, 284), Size = new Size(820, 26), Font = new Font("Segoe UI", 10, FontStyle.Bold) }; Controls.Add(status);
    lista = new DataGridView { Name = "Wpisy", Location = new Point(20, 316), Size = new Size(820, 226), Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right, ReadOnly = true, AllowUserToAddRows = false, RowHeadersVisible = false, AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill, TabIndex = 10 };
    lista.Columns.Add("Wpis", "Nr wpisu"); foreach (var x in E) lista.Columns.Add(x, x); Controls.Add(lista);
    if (!File.Exists(plik)) { Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(plik))); File.WriteAllText(plik, "wpis;" + string.Join(";", N) + "\r\n", new UTF8Encoding(true)); }
    foreach (var l in File.ReadAllLines(plik).Skip(1)) if (l != "") lista.Rows.Add(l.Split(';'));
  }
  void Zle(string t) { status.ForeColor = Color.Firebrick; status.Text = "Odrzucono: " + t; }
  static bool Kwota(string t, out decimal d) { return decimal.TryParse(t.Replace(" ", "").Replace(".", ","), NumberStyles.Number, new CultureInfo("pl-PL"), out d); }
  void Zapisz() {
    var w = pola.Select(p => p.Text.Trim()).ToArray(); decimal n, v, b; DateTime d;
    for (int i = 0; i < w.Length; i++) if (w[i] == "" || w[i].IndexOfAny(new[] { ';', '\r', '\n' }) >= 0) { Zle("popraw pole " + E[i]); return; }
    if (!DateTime.TryParseExact(w[3], "yyyy-MM-dd", null, 0, out d) || !DateTime.TryParseExact(w[4], "yyyy-MM-dd", null, 0, out d)) { Zle("data ma mieć postać RRRR-MM-DD"); return; }
    if (!Kwota(w[5], out n) || !Kwota(w[6], out v) || !Kwota(w[7], out b)) { Zle("kwota nie jest liczbą"); return; }
    if (n + v != b) { Zle("netto i VAT nie dają brutto"); return; }
    foreach (DataGridViewRow r in lista.Rows) if ((string)r.Cells[1].Value == w[0] && (string)r.Cells[2].Value == w[1]) { Zle("faktura już jest jako " + r.Cells[0].Value); return; }
    string nr = "KZ/2026/" + (lista.Rows.Count + 1).ToString("0000"); var wiersz = new[] { nr }.Concat(w).ToArray();
    try { File.AppendAllText(plik, string.Join(";", wiersz) + "\r\n", new UTF8Encoding(false)); } catch (IOException) { Zle("plik księgi jest zajęty, spróbuj ponownie"); return; }
    lista.Rows.Insert(0, wiersz); foreach (var t in pola) t.Clear(); status.ForeColor = Color.DarkGreen; status.Text = "Zapisano: " + nr; pola[0].Focus();
  }
  [STAThread] static void Main(string[] a) { Application.EnableVisualStyles(); Application.Run(new Ksiega(a.Length > 0 ? a[0] : Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "dane", "ksiega.csv"))); }
}
