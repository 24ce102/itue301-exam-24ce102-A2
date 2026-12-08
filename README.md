# SwiftParcel Courier Booking & Tracking System

## Run locally

1. Start MongoDB locally or use a MongoDB Atlas connection string.
2. Copy the root `.env.example` to `backend/.env`. Set `MONGO_URI`, a long random `JWT_SECRET` and `PORT`.
3. From `backend`, run `npm install`, `npm run seed` and `npm start`. You can also start the API with `node server.js`.
4. Copy `frontend/.env.example` to `frontend/.env` and adjust `VITE_API_URL` if needed. From `frontend`, run `npm install` and `npm run dev`. Open the Vite URL printed in the terminal.
5. Register a customer from the login page and book a parcel using an operational hub.
6. For agent testing, register a separate account, sign out, then update that account directly in MongoDB. Run the following in `mongosh` connected to the configured database and sign in again. The newly issued JWT will contain the agent role.

```javascript
use swiftparcel
db.customers.updateOne({ email: "your-agent@example.com" }, { $set: { role: "agent" } })
```

## API verification

Import `SwiftParcel.postman_collection.json` and fill in the four customer and agent credential variables locally. Register and log in, read the hubs to set the hub ID, then book a parcel. Run **Cancel booked parcel** using a freshly booked parcel. Run **Advance parcel** and **Reject cancellation after dispatch** using a separate parcel. Run **Toggle hub** twice to return it to its original operational state.

The API reaches **Richardson Level 2**. It uses resource URLs and HTTP methods together with meaningful HTTP status codes.
Responses contain JSON resource data without hypermedia controls for discovering available transitions.

## Bundle size

From `frontend`, run `npm run build:eager` and then `npm run build`. Both use the same source, with the eager comparison replacing the AgentPanel dynamic import with a static import.

| Build | Main JS (kB) | Main JS gzip (kB) |
| --- | ---: | ---: |
| Before lazy loading | 273.27 | 86.45 |
| After lazy loading | 273.38 | 86.76 |

The lazy build emitted a 1.23 kB AgentPanel chunk (0.63 kB gzip). Vite added 0.11 kB to the main bundle in this comparison. The small panel still loads on demand when an agent opens its route.

For the Network screenshot, run `npm run preview`, sign in as an agent on the home page, then open DevTools Network and select Slow 3G and Disable cache. Reload the home page with DevTools open, then click **Agent panel**. The production AgentPanel chunk should appear only after this navigation.

## Cache timings

In Postman, read the hub list twice for each trial. Wait at least 60 seconds between pairs or toggle a hub before starting the next pair. Record the request times with their `X-Cache` headers.

| Trial | MISS (ms) | HIT (ms) |
| --- | ---: | ---: |
| 1 | 8 | 5 |
| 2 | 6 | 3 |
| 3 | 7 | 3 |
| Average | 7.00 | 3.67 |

These local timings were measured by running the Postman collection with Newman, using a hub toggle before each MISS. The run passed 31 assertions over 22 requests, including checks for the X-Cache headers. Hits averaged 3.67 ms versus 7.00 ms for misses because hits skipped the MongoDB query. The desktop Postman screenshots are pending.

## Notification timing

The integration run recorded this booking, with timestamps in UTC.

```text
[NOTIFY] start 2026-12-08T08:04:35.957Z SP-22FDA3F7-64EC-47C4-AEF0-154AE47F8522
[POST] [/api/v1/parcels] [201] [20.62 ms]
[NOTIFY] done 2026-12-08T08:04:37.972Z SP-22FDA3F7-64EC-47C4-AEF0-154AE47F8522 to Ahmedabad
```

## Scaling to three instances

Each instance would have its own hub cache, so toggling a hub on one instance could leave stale entries on the other two until their TTL expires.
Use Redis as a shared cache and invalidate its hub key after each successful update.
An in-process EventEmitter reaches listeners only on the booking instance, and a restart can lose pending notifications.
Use a durable queue with independent workers, retries and idempotency. A transactional outbox can bridge the parcel save and queue publish.
Shared storage and messaging allow any API instance to handle a request without relying on local state.

## Report evidence

Capture the My parcels page with parcel status badges and filter, Postman booking 201 and validation 400 or duplicate 409, Vite build output and Slow 3G AgentPanel download, Postman MISS then HIT, the server log showing `[POST] ... [201]` before `[NOTIFY] done`, and a saved parcel in Compass or Atlas. Export these screenshots as `[RollNo]_SetA_Report.pdf`.
