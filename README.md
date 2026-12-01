<p align="center">
  <img src="public/proof-logo.png" alt="Proof" width="72">
</p>

<h1 align="center">Proof</h1>

<p align="center"><strong>RSVPs lie. Deposits don't.</strong><br>
Hackathon registrations with a small refundable deposit, so organisers know how many people will actually show up.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Launch%20Day%202026-Finalist%20(top%2010)-1e3a8a" alt="Launch Day 2026 finalist">
  <img src="https://img.shields.io/badge/payments-Mollie-0a0a0a" alt="Payments by Mollie">
  <img src="https://img.shields.io/badge/AI-OpenAI-0a0a0a" alt="OpenAI">
  <img src="https://img.shields.io/badge/Next.js-15-0a0a0a" alt="Next.js 15">
</p>

<p align="center">
  <img src="docs/screens/home.png" alt="Proof homepage" width="900">
</p>

## Finalist at Launch Day Paris

Proof was built at **Launch Day**, the hackathon by **Mollie** and **OpenAI**, hosted by Boris de Wit at Eugenia School in Paris on 28 November 2026. Out of about 70 teams, our team of two finished in the **top 10**, at our first hackathon.

The idea came from the event itself. Around 250 people signed up and fewer than half came. Free sign-ups cost nothing, so they mean nothing, and organisers buy food and rent rooms for people who stay home. After feedback from the jury on the day, we rebuilt Proof around hackathons and events.

<p align="center">
  <img src="docs/screens/launch-day-stage.jpg" alt="Lenny Bos, Boris de Wit and Stefano van Tongeren on stage at Launch Day" width="640">
</p>

## How it works

| | Organiser | Participant |
|---|---|---|
| **1. Before** | Creates a hackathon page and shares the link | Reserves a place with a small deposit (€1 to €5) through Mollie checkout |
| **2. At the door** | Searches the private guest list and checks people in | Shows the booking code |
| **3. After** | Sees a count of confirmed people they can plan around | Gets the deposit back on check-in |

One registration counts per email address, and only confirmed deposits count towards the public number.

<table>
  <tr>
    <td width="50%"><img src="docs/screens/new.png" alt="Create a hackathon page"></td>
    <td width="50%"><img src="docs/screens/host.png" alt="Host dashboard with the private guest list and check-in"></td>
  </tr>
  <tr>
    <td align="center"><sub>Create a hackathon page</sub></td>
    <td align="center"><sub>Host dashboard: guest list, check-in and refund</sub></td>
  </tr>
</table>

## Features

- **Mollie payments**: real Mollie checkout in test mode, plus a local Mollie simulator with the same API shape (payments, refunds, webhooks) for demos without keys
- **Check-in and refunds**: the host checks guests in from a private dashboard and requests the refund in one click
- **Organiser accounts**: events published while signed in appear under My events
- **OpenAI**: GPT helps write page descriptions and turns the dashboard numbers into a short plain-language summary, with a fallback when no key is set
- **Branding**: optional company logo or banner per event
- **English and French** interface

## Built with

Next.js 15, React 19, TypeScript, Tailwind CSS 4, Prisma (SQLite locally, PostgreSQL on Supabase in production), the Mollie API client and the OpenAI API. Deployed on Vercel.

## Run it locally

Needs Node.js 22 or newer.

```bash
npm ci
npm run demo
```

Then open http://127.0.0.1:3198. The demo sets up a local SQLite database, seeds sample data and runs the Mollie simulator, so no keys or real payments are needed. Try the full host and guest flow at `/event-demo`.

Database, Supabase and Vercel setup: see [docs/SETUP.md](docs/SETUP.md).

## Status

Proof is a hackathon prototype and runs in Mollie **test mode** only: no real money moves. Today the deposit is paid at registration and refunded at check-in. The next step is holding the deposit on the card (Mollie manual capture) and capturing it only on a no-show, which needs clear consent terms, an appeal window and Mollie's capture deadline handled first.

## Team

- **Stefano van Tongeren** ([@STongeren](https://github.com/STongeren))
- **Lenny Bos**

Both students of the Associate degree Cyber Security at Hogeschool van Amsterdam.
