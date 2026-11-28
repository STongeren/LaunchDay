# Proof: mini-prototype (26 nov)

Een testversie om de lastige stukken vóór zaterdag uit te proberen. **Dit is niet de versie voor zaterdag.** Zaterdag bouw je opnieuw, met dit als voorbeeld. De jury beoordeelt wat je op de dag zelf maakt.

## Starten
```
npm --prefix D:\proof-hackathon\prototype run build
npm --prefix D:\proof-hackathon\prototype run start -- -p 3334
```
Open daarna http://localhost:3334

## 3 standen (zet ze in `.env`)
| Stand | Instelling | Wat er gebeurt |
|---|---|---|
| **Simulator** (nu) | `MOLLIE_SIMULATOR="1"`, `MOLLIE_API_KEY=""` | Een lokale nabootsing van Mollie. Een oranje balk toont "SIMULATION". De checkout laat je iDEAL of kaart kiezen en de uitkomst (Paid, Failed, Canceled, Expired). De webhook krijgt seintjes zoals bij echt Mollie |
| **Mollie-testmodus** | `MOLLIE_API_KEY="test_..."` | De echte Mollie-checkout, zonder echt geld. Een zwarte balk toont "MOLLIE TEST MODE". Omdat Mollie test steeds dezelfde nep-betaler teruggeeft, vult de koper een vervangende naam en IBAN in |
| **Live** | `MOLLIE_API_KEY="live_..."` | Echt geld. De betalergegevens komen van de bank via Mollie |

Krijg je een testsleutel van Boris of van Mollie? Zet hem in `MOLLIE_API_KEY`, bouw opnieuw en start opnieuw. De rest werkt meteen: dezelfde code, alleen een andere verbinding.

## Wat de simulator nabootst (volgens de Mollie-docs)
- `POST /v2/payments`, `GET /v2/payments/{id}` en `POST/GET /v2/payments/{id}/refunds`, met antwoorden in Mollie's formaat: `tr_`- en `re_`-nummers, statussen, `details`, `_links.checkout`, en foutmeldingen zoals bij Mollie.
- Betalergegevens:
  - bij iDEAL: `consumerName`, `consumerAccount` en `consumerBic`;
  - bij een kaart: `cardHolder`, de laatste 4 cijfers en `cardFingerprint`.
- Een webhook met alleen het betalingsnummer. De app vraagt de status daarna zelf op, net als bij echt Mollie.
- Zonder de juiste sleutel krijg je een 401, zoals Mollie dat ook doet.

**Eerlijk:** de officiële Mollie-bibliotheek praat alleen via https met erkende certificaten. In de simulator gebruikt de app daarom een kleine adapter met dezelfde functies. De app-code is hetzelfde, alleen de verbinding verschilt.

## Getest (14 van de 14 geslaagd)
- 5 echte backers komen binnen via de webhook.
- Mislukte en geannuleerde betalingen tellen niet mee.
- Tom met ING en Revolut en 3 e-mailadressen telt als 1, via een gedeelde rekening en naam.
- Dezelfde kaart onder andere namen telt als 1.
- De IBAN van de founder en een wegwerp-e-mailadres tellen niet mee.
- Terugbetalen werkt. Twee keer terugbetalen wordt geweigerd, met een verkeerde token ook, en 5 verzoeken tegelijk ook. Wie zijn geld terugkreeg, telt niet meer mee.
- De simulator weigert verzoeken zonder sleutel, en het betalingsobject ziet eruit zoals bij Mollie.
- De bedankpagina is alleen te openen met de geheime token.
- De handtekening van het certificaat klopt.
- Daarnaast in de browser: pledge, nagebootste checkout, bedankpagina met de knop "Refund my deposit", zonder fouten in de console.

## Bekende grenzen
- Namen samenvoegen gaat op de genormaliseerde naam. "T. Cheater" en "Tom Cheater" zijn zonder gedeelde rekening of kaart **niet** hetzelfde.
- Nog niet gebouwd: de GPT-samenvatting en de Decisions API, Mollie Connect plus applicationFee, en kaartblokkering (manual capture).
- De lijst met wegwerp-e-mailadressen is kort: 24 domeinen.
