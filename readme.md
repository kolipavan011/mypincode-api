# mypincode-api

Zero-dependency JavaScript & TypeScript SDK for the **MyPincode Public REST API v1** (`https://mypincode.live/api/v1`).

Look up Indian postal PIN codes and detect the nearest matching Indian PIN code and post office from GPS coordinates.

## Attribution

If you use this package or data from the MyPincode API in your application, please give a reference back to [MyPincode](https://mypincode.live).

## Features

- Public API — no API key or authentication required
- Supports both `GET /api/v1/pincode/{pincode}` and `GET /api/v1/detect`
- Zero runtime dependencies (uses native `fetch` in Node.js >= 18 and modern browsers)
- Full TypeScript type declarations included
- Built-in input validation, request timeout handling, and structured `MyPincodeError` with rate-limit metadata (`retryAfter`, `rateLimitRemaining`)

## Installation

```bash
npm install mypincode-api
```

## Quick Start

```js
import MyPincode from "mypincode-api";

const api = new MyPincode();

// Look up a 6-digit Indian PIN code
const pincodeResult = await api.get("400001");
console.log(pincodeResult.data);

// Detect nearest PIN code from GPS coordinates
const detected = await api.detect(19.076, 72.8777);
console.log(detected.data);
```

## API Methods

### `api.get(pincode)`

Retrieve all post offices associated with a 6-digit Indian PIN code (`GET /api/v1/pincode/{pincode}`).

```js
const result = await api.get("400001");
```

Example response (`200 OK`):

```json
{
  "success": true,
  "message": "PIN code information retrieved successfully",
  "data": {
    "pincode": "400001",
    "state": "MAHARASHTRA",
    "district": "MUMBAI",
    "offices_count": 1,
    "offices": [
      {
        "area": "Mumbai G.P.O.",
        "office_type": "HO",
        "has_delivery": "Delivery"
      }
    ]
  }
}
```

### `api.detect(lat, lng)` / `api.detect({ lat, lng })`

Detect the nearest matching Indian PIN code and post office from GPS coordinates (`GET /api/v1/detect?lat=...&lng=...`).

```js
const result = await api.detect(19.076, 72.8777);
// or
const resultFromObj = await api.detect({ lat: 19.076, lng: 72.8777 });
```

## Configuration

```js
const api = new MyPincode({
  baseUrl: "https://mypincode.live/api/v1", // Default base URL
  timeout: 10000,                           // Request timeout in ms (default: 10000)
  fetch: customFetch,                       // Optional custom fetch implementation
  headers: {}                               // Optional default headers
});
```

## Error Handling & Rate Limiting

The MyPincode Public REST API is rate-limited to **60 requests / minute** per IP.

All validation, network, timeout, and HTTP errors throw `MyPincodeError`:

```js
import MyPincode, { MyPincodeError } from "mypincode-api";

const api = new MyPincode();

try {
  const result = await api.get("400001");
  console.log(result.data);
} catch (error) {
  if (error instanceof MyPincodeError) {
    console.error("Status:", error.status);   // e.g. 404, 422, 429, or null
    console.error("Message:", error.message);

    if (error.status === 429) {
      console.error("Retry-After (s):", error.retryAfter);
      console.error("Remaining:", error.rateLimitRemaining);
    }
  } else {
    throw error;
  }
}
```

### HTTP Status Codes

| Status | Meaning |
| --- | --- |
| `200` | Request succeeded and JSON payload returned |
| `404` | Requested PIN code or location did not match any record |
| `422` | Invalid PIN code format, missing query parameters, or out-of-bounds coordinates |
| `429` | Rate limit exceeded (60 requests/minute per IP) — inspect `error.retryAfter` and `error.rateLimitRemaining` |

## Links

- [MyPincode Website](https://mypincode.live)
- [MyPincode API Documentation](https://mypincode.live/api-documentation)

## License

MIT
