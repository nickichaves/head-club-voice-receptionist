# Head Club – AI Voice Receptionist for Court Bookings

A voice agent that answers calls for a tennis club and books courts in real time. Callers talk to an **ElevenLabs** conversational agent; the agent calls a webhook tool backed by an **n8n** workflow that checks availability, suggests alternatives when a slot is full, and confirms bookings with a reference code.

Built as a small "forward deployed" exercise: take a real operational process (phone bookings at a club), connect an AI agent to the system that owns the data, and make it reliable enough to hand over.

> 🎥 Demo video: [add link]

## How it works

```
Caller ──voice──▶ ElevenLabs Agent ──POST /webhook/tennis-booking──▶ n8n workflow
                      ▲                                                  │
                      └──────────── JSON: availability / booking ◀───────┘
```

1. The caller asks for a court ("Saturday at 10, please").
2. The agent calls `book_court` with `action: "check"`.
3. n8n resolves the date (weekday, "today", "tomorrow" or ISO date, in English or Portuguese), validates opening hours and checks both courts.
4. If the slot is full, n8n returns the nearest free times and the agent offers them.
5. Once the caller confirms and gives a name, the agent calls `book_court` with `action: "book"`; n8n stores the booking and returns a reference (e.g. `HC-1003`), which the agent reads back.

## Example conversation

> **Agent:** Hi, thanks for calling Head Club! Would you like to book a tennis court?
> **Caller:** Yes, Saturday at 10am.
> **Agent:** I'm sorry, 10am on Saturday is fully booked. I have 11am, 9am or 12pm. Would any of those work?
> **Caller:** 11 is fine. My name is Nicole, two players.
> **Agent:** Done! Court 1 is booked for Nicole on Saturday at 11:00. Your reference is H-C-1-0-0-3.

## Repository structure

| Path | What it is |
|---|---|
| `n8n/court-booking-workflow.json` | n8n workflow export: Webhook → Code (booking engine) → Respond to Webhook |
| `n8n/booking-engine.js` | The booking logic used in the Code node (date parsing, availability, alternatives, booking) |
| `elevenlabs/agent-prompt.md` | Agent first message, system prompt and tools |
| `elevenlabs/book_court-tool.json` | Webhook tool definition for the ElevenLabs agent |

## Run it yourself

1. **n8n** – import `n8n/court-booking-workflow.json` (n8n Cloud or self-hosted) and publish/activate it. Copy the production webhook URL.
2. **ElevenLabs** – create a blank agent in ElevenAgents, paste the first message and system prompt from `elevenlabs/agent-prompt.md`, and add a webhook tool using `elevenlabs/book_court-tool.json`, replacing `<your-n8n-instance>` with your webhook host. Enable the *End conversation* system tool.
3. Open the agent preview and call it from the browser.

Test the webhook directly:

```bash
curl -X POST https://<your-n8n-instance>/webhook/tennis-booking \
  -H "Content-Type: application/json" \
  -d '{"action":"check","date":"saturday","time":"10:00"}'
```

## Design decisions

- **Check before book.** The agent never promises availability; it always asks the backend first, and only books after the caller confirms.
- **Backend owns the rules.** Opening hours, slot length, court list and date parsing live in n8n, so the club can change them without touching the agent.
- **Errors are instructions.** Every error response is a plain sentence telling the agent what to ask next (e.g. missing name, time outside opening hours), which keeps the conversation recoverable.
- **Demo storage.** Bookings are kept in n8n workflow static data and two bookings are pre-seeded so the "slot full" path can be demonstrated. In production this node would call the club's booking system, a database or Google Sheets.

## Next steps

- Real phone number via Twilio / SIP trunk
- Persist bookings in Google Sheets or the club's booking software
- SMS/WhatsApp confirmation with the reference code
- Cancellations and changes; member lookup
- Evaluation set of recorded calls to measure booking success rate

## Tech

ElevenLabs ElevenAgents · n8n · JavaScript · Webhooks / REST

---
Built by [Nicole Chaves](https://www.linkedin.com/in/nicolechaves22/).
