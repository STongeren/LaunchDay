# Prototype evenementen voor Supabase

Open lokaal `/event-demo`. De demo bewaart alleen fictieve scenario’s in deze browser. Met **Reset demo** kun je alle voorbeelden opnieuw proberen. De route staat op Vercel standaard uit. De bestaande productie-URL is [proof-launchday.vercel.app](https://proof-launchday.vercel.app/).

## Zo controleer je de vier kaarten

| Kaart | Test in de demo |
| --- | --- |
| [Mijn evenementen](https://trello.com/c/dPN2Z4Av) | Verstuur een demo-e-mail en open de eenmalige link. Meld je af en kies een andere voorbeeldhost. Elke host krijgt alleen de eigen evenementen te zien. |
| [Privé-gastenlijst](https://trello.com/c/ZjOTKWEz) | Open Paris Demo Night als Alex. Zoek op de twee gelijke namen of gebruik de individuele codes. De onbetaalde reservering kan niet inchecken. |
| [€3 borg terug bij check-in](https://trello.com/c/tcgpYqJv) | Check één Jamie in. De aankomst is meteen geregistreerd. De refund heeft een eigen status. Simuleer bevestiging of een fout. De andere Jamie blijft ongecheckt. |
| [Afzegtermijn](https://trello.com/c/F5uedkaJ) | Kies als Alex bij Design Workshop een termijn en publiceer. Open de gastweergave, kies dit event en test een reservering vóór, op en na de deadline. De gast ziet de deadline al vóór de gesimuleerde betaling. |

## Aansluiting op de echte database

De namen in deze tabel beschrijven rollen van gegevens. Stem de definitieve tabellen, kolommen en bestaande relaties af op het Supabase-project van Stefano.

| Gegevens | Wat de server nodig heeft |
| --- | --- |
| Organisator | Het geverifieerde Supabase Auth-ID van de eigenaar. Koppel bestaande evenementen één keer na geldige privésessie of beheerlink en trek die oude toegang daarna in. |
| Evenement | Eigenaar, starttijd als absoluut tijdstip, IANA-tijdzone, vastgelegde afzegtermijn en borgbeleid. De server berekent de deadline en bewaart de gepubliceerde voorwaarden. |
| Reservering | Evenement-ID, gastnaam, unieke boekingscode, verwijzing naar de bevestigde betaling, afzonderlijke timestamps voor check-in en afzegging. De boekingscode dient aan de deur. Een aparte geheime bevestigingslink of sessie geeft de gast toegang om af te zeggen. |
| Refundverzoek | Reserverings-ID, reden, bedrag, provider-ID, idempotentiesleutel, poging en uitkomst. Houd het verzoek los van check-in en afzegging. |

- Controleer het eigenaar-ID in elke privéquery en mutatie. Gebruik geverifieerde e-mailauthenticatie voor **Mijn evenementen**. Beperk directe cliënttoegang met RLS als die nodig wordt. Gegevens uit de gastenlijst blijven buiten openbare pagina’s en analytics. [Supabase e-maillogin](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Claim check-in of afzegging atomair voor één betaalde, actieve reservering. Registreer daarbij hoogstens één refundverzoek. Valideer voor de check-in-demo het bedrag en de testmodus tegen de provider. Vraag de refund daarna aan met een stabiele idempotentiesleutel. Controleer bij een time-out eerst de providerstatus. Bewaar de refund-ID en toon **Terugbetaald** pas na bevestiging. Een refundfout verandert de check-instatus niet. [Mollie refunds](https://docs.mollie.com/docs/refunds)
- Gasten kunnen tot en met de deadline afzeggen zolang het evenement niet is begonnen. Test start- en deadlinegrenzen, klokwissels, late boekingen, dubbele aanvragen en gelijktijdige check-in en afzegging. Stel uitzonderingen bij verplaatsing of annulering door de host en de bewaartermijn vast vóór livegebruik.

Voor de productie-integratie moeten de echte Supabase-tabellen, authenticatie en mailbezorging beschikbaar zijn. Test daarna eigenaarstoegang op twee browsers en de refundflow met Mollie-testmodus, inclusief herstel bij een onduidelijke providerstatus.
