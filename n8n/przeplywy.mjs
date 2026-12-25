// Opis wszystkich przeplywow n8n w jednym miejscu. Uruchomienie zapisuje je jako pliki .json do importu: node n8n/przeplywy.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const TU = path.dirname(fileURLToPath(import.meta.url)), KAT = path.dirname(TU);
export const WYMIANA = (process.env.ZIARENKO_WYMIANA || path.join(KAT, 'wymiana')).replace(/\\/g, '/');
const KONTROLA = fs.readFileSync(path.join(TU, 'kontrola.js'), 'utf8').split("if (typeof module")[0];
export const ID = { przyjecie: 'ziarenkoPrzyjeci', decyzja: 'ziarenkoDecyzja1', przekaz: 'ziarenkoPrzekaz1', odbior: 'ziarenkoOdbior11', rejestr: 'ziarenkoRejestr1', awaria: 'ziarenkoAwaria11' };
export const TABELE = {
  ziarenko_dostawcy: { nazwa: 'string', nip: 'string', konto: 'string', rodzaj: 'string' },
  ziarenko_rejestr: { sprawa: 'string', plik: 'string', numer: 'string', nip: 'string', dostawca: 'string', data: 'string', termin: 'string', netto: 'number', vat: 'number', brutto: 'number', konto: 'string',
    status: 'string', powody: 'string', opis: 'string', link: 'string', decyzja: 'string', uzasadnienie: 'string', nr_wpisu: 'string', sekundy: 'number', przyjeto: 'string', zakonczono: 'string' },
  ziarenko_awarie: { kiedy: 'string', przeplyw: 'string', wezel: 'string', blad: 'string', wykonanie: 'string' },
};
const tab = (n) => ({ __rl: true, mode: 'name', value: n });
const kolumny = (v) => ({ mappingMode: 'defineBelow', value: v, matchingColumns: [], schema: Object.keys(v).map((id) => ({ id, displayName: id, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true })), attemptToConvertTypes: false, convertFieldsToString: false });
const DT = 'n8n-nodes-base.dataTable';
const gdzie = (k, v) => ({ matchType: 'allConditions', filters: { conditions: [{ keyName: k, condition: 'eq', keyValue: v }] } });
const zmien = (k, v, pola) => ({ resource: 'row', operation: 'update', dataTableId: tab('ziarenko_rejestr'), ...gdzie(k, v), columns: kolumny(pola), options: {} });
const PONOW = { retryOnFail: true, maxTries: 3, waitBetweenTries: 1000 };
let nr = 0;
function przeplyw(id, name, wezly, polaczenia, opis) {
  const nodes = wezly.map(([n, type, typeVersion, parameters, extra = {}], i) => ({ id: `${id}-${i + 1}`, name: n, type, typeVersion, position: [240 * i, extra.y || 0], parameters, ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'y')) }));
  nodes.push({ id: `${id}-opis`, name: 'Opis', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [0, -260], parameters: { content: opis, width: 620, height: 200 } });
  const connections = {};
  for (const [z, dokad, wyj = 0] of polaczenia) { const m = ((connections[z] ??= { main: [] }).main); while (m.length <= wyj) m.push([]); m[wyj].push({ node: dokad, type: 'main', index: 0 }); }
  const settings = { executionOrder: 'v1', timezone: 'Europe/Warsaw', callerPolicy: 'workflowsFromSameOwner', ...(id === ID.awaria ? {} : { errorWorkflow: ID.awaria }) };
  return { id, name, nodes, connections, settings, active: false };
}
const podprzeplyw = (id, pola) => ({ source: 'database', workflowId: { __rl: true, mode: 'id', value: id }, workflowInputs: { mappingMode: 'defineBelow', value: pola, matchingColumns: [], schema: Object.keys(pola).map((k) => ({ id: k, displayName: k, required: false, defaultMatch: false, display: true, canBeUsedToMatch: true, type: 'string' })), attemptToConvertTypes: false, convertFieldsToString: false }, mode: 'each' });
const warunek = (lewa, prawa) => ({ conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and', conditions: [{ id: 'w' + ++nr, leftValue: lewa, rightValue: prawa, operator: { type: 'string', operation: 'equals' } }] }, options: {} });
const POLA = ['sprawa', 'plik', 'numer', 'nip', 'dostawca', 'data', 'termin', 'netto', 'vat', 'brutto', 'konto', 'status', 'powody', 'opis'];
const TERAZ = '={{ $now.toFormat("yyyy-MM-dd HH:mm:ss") }}';

export const PRZEPLYWY = [
  przeplyw(ID.awaria, 'Ziarenko 6 - Awaria', [
    ['Coś się zepsuło', 'n8n-nodes-base.errorTrigger', 1, {}],
    ['Zapisz awarię', DT, 1.1, { resource: 'row', operation: 'insert', dataTableId: tab('ziarenko_awarie'), columns: kolumny({ kiedy: TERAZ, przeplyw: '={{ $json.workflow.name }}', wezel: '={{ $json.execution?.lastNodeExecuted ?? "start" }}', blad: '={{ ($json.execution?.error?.message ?? $json.trigger?.error?.message ?? "nieznany błąd").slice(0, 500) }}', wykonanie: '={{ $json.execution?.id ?? "" }}' }), options: {} }],
  ], [['Coś się zepsuło', 'Zapisz awarię']], '## Awaria\nKażdy inny przepływ zgłasza tu błąd. Wpis widać na stronie rejestru, więc nic nie psuje się po cichu.'),

  przeplyw(ID.przekaz, 'Ziarenko 3 - Przekaż do wpisania', [
    ['Dobra faktura', 'n8n-nodes-base.executeWorkflowTrigger', 1.1, { inputSource: 'workflowInputs', workflowInputs: { values: [{ name: 'sprawa' }] } }],
    ['Weź z rejestru', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_rejestr'), ...gdzie('sprawa', '={{ $json.sprawa }}'), returnAll: false, limit: 1 }, PONOW],
    ['Pola dla robota', 'n8n-nodes-base.set', 3.4, { mode: 'raw', jsonOutput: '={{ JSON.stringify({ sprawa: $json.sprawa, numer: $json.numer, nip: $json.nip, dostawca: $json.dostawca || "Dostawca spoza listy", data: $json.data, termin: $json.termin, netto: $json.netto.toFixed(2).replace(".", ","), vat: $json.vat.toFixed(2).replace(".", ","), brutto: $json.brutto.toFixed(2).replace(".", ",") }) }}', options: {} }],
    ['Zamień na plik', 'n8n-nodes-base.convertToFile', 1.1, { operation: 'toJson', mode: 'each', options: { fileName: '={{ $json.sprawa }}.json' } }],
    ['Połóż w „do wpisania”', 'n8n-nodes-base.readWriteFile', 1, { operation: 'write', fileName: `=${WYMIANA}/do wpisania/{{ $("Pola dla robota").item.json.sprawa }}.json`, dataPropertyName: 'data', options: {} }, PONOW],
    ['Status: do wpisania', DT, 1.1, zmien('sprawa', '={{ $("Pola dla robota").item.json.sprawa }}', { status: 'do wpisania' }), PONOW],
  ], [['Dobra faktura', 'Weź z rejestru'], ['Weź z rejestru', 'Pola dla robota'], ['Pola dla robota', 'Zamień na plik'], ['Zamień na plik', 'Połóż w „do wpisania”'], ['Połóż w „do wpisania”', 'Status: do wpisania']],
  '## Przekaż do wpisania\nRobi plik dla Power Automate. Nazwa pliku to numer sprawy, więc ponowienie nadpisze ten sam plik zamiast zrobić drugi.'),

  przeplyw(ID.decyzja, 'Ziarenko 2 - Decyzja człowieka', [
    ['Faktura do decyzji', 'n8n-nodes-base.executeWorkflowTrigger', 1.1, { inputSource: 'workflowInputs', workflowInputs: { values: [{ name: 'sprawa' }, { name: 'numer' }, { name: 'dostawca' }, { name: 'brutto' }, { name: 'opis' }, { name: 'powody' }] } }],
    ['Zapisz link do decyzji', DT, 1.1, zmien('sprawa', '={{ $json.sprawa }}', { link: '={{ $execution.resumeFormUrl }}' }), PONOW],
    ['Czekaj na człowieka', 'n8n-nodes-base.wait', 1.1, { resume: 'form', formTitle: '=Faktura {{ $("Faktura do decyzji").first().json.numer || "nieczytelna" }}', formDescription: '={{ $("Faktura do decyzji").first().json.dostawca || "Dostawca nieznany" }}, brutto {{ $("Faktura do decyzji").first().json.brutto || "?" }} zł. Powód zatrzymania: {{ $("Faktura do decyzji").first().json.opis }}.',
      formFields: { values: [{ fieldLabel: 'Decyzja', fieldType: 'dropdown', fieldOptions: { values: [{ option: 'Zatwierdź' }, { option: 'Odrzuć' }] }, requiredField: true }, { fieldLabel: 'Uzasadnienie', fieldType: 'textarea', requiredField: true }] }, options: { buttonLabel: 'Zapisz decyzję', appendAttribution: false } }, { webhookId: 'ziarenko-decyzja' }],
    ['Co dalej', 'n8n-nodes-base.set', 3.4, { mode: 'raw', jsonOutput: '={{ JSON.stringify({ sprawa: $("Faktura do decyzji").first().json.sprawa, decyzja: $json.Decyzja, uzasadnienie: $json.Uzasadnienie, wynik: $json["Decyzja"] !== "Zatwierdź" ? "odrzucona" : (["nieczytelna","suma","nip","duplikat"].some((p) => $("Faktura do decyzji").first().json.powody.split(",").includes(p)) ? "do ręcznego wpisania" : "zatwierdzona") }) }}', options: {} }],
    ['Zapisz decyzję', DT, 1.1, zmien('sprawa', '={{ $json.sprawa }}', { status: '={{ $json.wynik }}', decyzja: '={{ $json.decyzja }}', uzasadnienie: '={{ $json.uzasadnienie }}', link: '' }), PONOW],
    ['Zatwierdzona?', 'n8n-nodes-base.if', 2.2, warunek('={{ $("Co dalej").first().json.wynik }}', 'zatwierdzona')],
    ['Przekaż do wpisania', 'n8n-nodes-base.executeWorkflow', 1.2, { ...podprzeplyw(ID.przekaz, { sprawa: '={{ $("Co dalej").first().json.sprawa }}' }), options: { waitForSubWorkflow: true } }],
  ], [['Faktura do decyzji', 'Zapisz link do decyzji'], ['Zapisz link do decyzji', 'Czekaj na człowieka'], ['Czekaj na człowieka', 'Co dalej'], ['Co dalej', 'Zapisz decyzję'], ['Zapisz decyzję', 'Zatwierdzona?'], ['Zatwierdzona?', 'Przekaż do wpisania']],
  '## Decyzja człowieka\nZatwierdzić do automatu można tylko dużą kwotę, nowego dostawcę i zmienione konto. Złej sumy, złego NIP-u, duplikatu i nieczytelnego pliku robot nie wpisze nigdy.'),

  przeplyw(ID.przyjecie, 'Ziarenko 1 - Przyjęcie faktury', [
    ['Formularz dostawcy', 'n8n-nodes-base.formTrigger', 2.3, { formTitle: 'Ziarenko: wyślij fakturę', formDescription: 'Dodaj fakturę w PDF. To firma zmyślona, projekt szkoleniowy.', formFields: { values: [{ fieldLabel: 'Faktura', fieldType: 'file', multipleFiles: false, acceptFileTypes: '.pdf', requiredField: true }] }, responseMode: 'onReceived', options: { path: 'ziarenko-faktura', buttonLabel: 'Wyślij', appendAttribution: false, respondWithOptions: { values: { respondWith: 'text', formSubmittedText: 'Dziękujemy, faktura dotarła.' } } } }, { webhookId: 'ziarenko-faktura' }],
    ['Czytaj PDF', 'n8n-nodes-base.extractFromFile', 1.1, { operation: 'pdf', binaryPropertyName: 'Faktura', options: {} }, { onError: 'continueRegularOutput' }],
    ['Dostawcy', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_dostawcy'), returnAll: true }, { executeOnce: true, alwaysOutputData: true, ...PONOW }],
    ['Rejestr do porównania', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_rejestr'), returnAll: true }, { executeOnce: true, alwaysOutputData: true, ...PONOW }],
    ['Sprawdź 7 rzeczy', 'n8n-nodes-base.code', 2, { mode: 'runOnceForAllItems', jsCode: `// Why Code: czytanie pól z tekstu i suma kontrolna NIP to kilkanaście węzłów naraz; ten kod ma osobne testy (testy/kontrola.test.cjs).\n${KONTROLA}
const dostawcy = $('Dostawcy').all().map((i) => i.json).filter((d) => d.nip);
const znane = $('Rejestr do porównania').all().map((i) => i.json).filter((r) => r.numer && r.status !== 'odrzucona').map((r) => r.nip + '|' + r.numer);
const w = sprawdz(odczytaj($('Czytaj PDF').first().json.text), dostawcy, znane);
const plik = $('Formularz dostawcy').first().binary?.Faktura?.fileName ?? $('Formularz dostawcy').first().json.Faktura?.filename ?? '';
return [{ json: { ...w, powody: w.powody.join(','), sprawa: 'S' + String($execution.id).padStart(6, '0'), plik } }];` }],
    ['Zapisz w rejestrze', DT, 1.1, { resource: 'row', operation: 'insert', dataTableId: tab('ziarenko_rejestr'), columns: kolumny({ ...Object.fromEntries(POLA.map((p) => [p, `={{ $json.${p} }}`])), przyjeto: TERAZ }), options: {} }],
    ['Dobra?', 'n8n-nodes-base.if', 2.2, warunek('={{ $("Sprawdź 7 rzeczy").first().json.status }}', 'dobra')],
    ['Do robota', 'n8n-nodes-base.executeWorkflow', 1.2, { ...podprzeplyw(ID.przekaz, { sprawa: '={{ $("Sprawdź 7 rzeczy").first().json.sprawa }}' }), options: { waitForSubWorkflow: true } }, { y: -100 }],
    ['Do człowieka', 'n8n-nodes-base.executeWorkflow', 1.2, { ...podprzeplyw(ID.decyzja, Object.fromEntries(['sprawa', 'numer', 'dostawca', 'brutto', 'opis', 'powody'].map((p) => [p, `={{ String($("Sprawdź 7 rzeczy").first().json.${p} ?? "") }}`]))), options: { waitForSubWorkflow: false } }, { y: 120 }],
  ], [['Formularz dostawcy', 'Czytaj PDF'], ['Czytaj PDF', 'Dostawcy'], ['Dostawcy', 'Rejestr do porównania'], ['Rejestr do porównania', 'Sprawdź 7 rzeczy'], ['Sprawdź 7 rzeczy', 'Zapisz w rejestrze'], ['Zapisz w rejestrze', 'Dobra?'], ['Dobra?', 'Do robota', 0], ['Dobra?', 'Do człowieka', 1]],
  '## Przyjęcie faktury\n1. Dostawca wysyła PDF.\n2. Sprawdzamy: czytelność, NIP, dostawcę, sumę, konto, duplikat, kwotę od 20 000 zł.\n3. Dobra idzie do robota, reszta do człowieka.'),

  przeplyw(ID.odbior, 'Ziarenko 4 - Odbiór wyników', [
    ['Co minutę', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'minutes', minutesInterval: 1 }] } }],
    ['Czekające na wpis', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_rejestr'), ...gdzie('status', 'do wpisania'), returnAll: true }, PONOW],
    ['Czytaj wynik robota', 'n8n-nodes-base.readWriteFile', 1, { operation: 'read', fileSelector: `=${WYMIANA}/wyniki/{{ $json.sprawa }}.json`, options: {} }],
    ['Zamień na pola', 'n8n-nodes-base.extractFromFile', 1.1, { operation: 'fromJson', binaryPropertyName: 'data', destinationKey: 'wynik', options: {} }],
    ['Uzupełnij rejestr', DT, 1.1, zmien('sprawa', '={{ $json.wynik.sprawa }}', { status: '={{ $json.wynik.status }}', nr_wpisu: '={{ $json.wynik.nr_wpisu }}', opis: '={{ $json.wynik.opis }}', sekundy: '={{ Number(String($json.wynik.sekundy).replace(",", ".")) }}', zakonczono: '={{ $json.wynik.zakonczono }}' }), PONOW],
    ['Utknęły po drodze', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_rejestr'), matchType: 'anyCondition', filters: { conditions: [{ keyName: 'status', condition: 'eq', keyValue: 'dobra' }, { keyName: 'status', condition: 'eq', keyValue: 'zatwierdzona' }] }, returnAll: true }, { y: 220, ...PONOW }],
    ['Starsze niż minuta', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and', conditions: [{ id: 'wiek', leftValue: '={{ $json.przyjeto < $now.minus({ minutes: 1 }).toFormat("yyyy-MM-dd HH:mm:ss") }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }, { y: 220 }],
    ['Przekaż jeszcze raz', 'n8n-nodes-base.executeWorkflow', 1.2, { ...podprzeplyw(ID.przekaz, { sprawa: '={{ $json.sprawa }}' }), options: { waitForSubWorkflow: true } }, { y: 220 }],
  ], [['Co minutę', 'Utknęły po drodze'], ['Utknęły po drodze', 'Starsze niż minuta'], ['Starsze niż minuta', 'Przekaż jeszcze raz'], ['Co minutę', 'Czekające na wpis'], ['Czekające na wpis', 'Czytaj wynik robota'], ['Czytaj wynik robota', 'Zamień na pola'], ['Zamień na pola', 'Uzupełnij rejestr']],
  '## Odbiór wyników\nCo minutę szuka odpowiedzi robota tylko dla spraw, które na nią czekają. Powtórne uruchomienie niczego nie psuje.\nDolna gałąź: jeśli zapis pliku się nie udał, sprawa po minucie idzie jeszcze raz.'),

  przeplyw(ID.rejestr, 'Ziarenko 5 - Strona rejestru', [
    ['Otwarcie strony', 'n8n-nodes-base.webhook', 2, { httpMethod: 'GET', path: 'ziarenko-rejestr', responseMode: 'responseNode', options: {} }, { webhookId: 'ziarenko-rejestr' }],
    ['Rejestr', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_rejestr'), returnAll: true }, { alwaysOutputData: true }],
    ['Awarie', DT, 1.1, { resource: 'row', operation: 'get', dataTableId: tab('ziarenko_awarie'), returnAll: true }, { executeOnce: true, alwaysOutputData: true }],
    ['Złóż stronę', 'n8n-nodes-base.code', 2, { mode: 'runOnceForAllItems', jsCode: fs.readFileSync(path.join(TU, 'strona.js'), 'utf8') }],
    ['Pokaż', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }] } } }],
  ], [['Otwarcie strony', 'Rejestr'], ['Rejestr', 'Awarie'], ['Awarie', 'Złóż stronę'], ['Złóż stronę', 'Pokaż']], '## Strona rejestru\nJeden adres dla księgowej: co czeka na decyzję, co wpisane, co się zepsuło.'),
];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(path.join(TU, 'do-importu'), { recursive: true });
  for (const p of PRZEPLYWY) fs.writeFileSync(path.join(TU, 'do-importu', p.name.replace('Ziarenko ', '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^\w-]+/g, '-').replace(/-+/g, '-') + '.json'), JSON.stringify(p, null, 2));
  console.log('zapisano', PRZEPLYWY.length);
}
