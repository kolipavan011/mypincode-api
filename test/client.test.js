import test from "node:test";
import assert from "node:assert/strict";

import MyPincode, {
    MyPincode as NamedMyPincode,
    MyPincodeError,
    DEFAULT_BASE_URL,
    DEFAULT_TIMEOUT
} from "../src/index.js";

test("exports MyPincode and MyPincodeError from index", () => {
    assert.equal(MyPincode, NamedMyPincode);
    assert.equal(DEFAULT_BASE_URL, "https://mypincode.live/api/v1");
    assert.equal(DEFAULT_TIMEOUT, 10000);
});

test("creates a MyPincode client with defaults", () => {
    const api = new MyPincode();

    assert.equal(api.baseUrl, "https://mypincode.live/api/v1");
    assert.equal(api.timeout, 10000);
});

test("removes trailing slashes from baseUrl", () => {
    const api = new MyPincode({
        baseUrl: "https://example.com/api/v1///"
    });

    assert.equal(api.baseUrl, "https://example.com/api/v1");
});

test("validates constructor options", () => {
    assert.throws(
        () => new MyPincode({ baseUrl: "" }),
        (err) => err instanceof MyPincodeError && /baseUrl/.test(err.message)
    );

    assert.throws(
        () => new MyPincode({ timeout: 0 }),
        (err) => err instanceof MyPincodeError && /timeout/.test(err.message)
    );

    assert.throws(
        () => new MyPincode({ fetch: null }),
        (err) => err instanceof MyPincodeError && /fetch/.test(err.message)
    );
});

test("get() validates pincode input", async () => {
    const api = new MyPincode();

    await assert.rejects(() => api.get(), {
        name: "MyPincodeError",
        message: "Pincode is required."
    });

    await assert.rejects(() => api.get("   "), {
        name: "MyPincodeError",
        message: "Pincode is required."
    });

    await assert.rejects(() => api.get("12345"), {
        name: "MyPincodeError",
        message: "Pincode must be a 6-digit Indian PIN code."
    });

    await assert.rejects(() => api.get("40000A"), {
        name: "MyPincodeError",
        message: "Pincode must be a 6-digit Indian PIN code."
    });
});

test("get() requests /pincode/{pincode} and trims/accepts numbers", async () => {
    const requestedUrls = [];
    const customFetch = async (url, init) => {
        requestedUrls.push({ url, headers: init.headers });
        return new Response(
            JSON.stringify({
                success: true,
                message: "PIN code information retrieved successfully",
                data: {
                    pincode: "400001",
                    state: "MAHARASHTRA",
                    district: "MUMBAI",
                    offices_count: 1,
                    offices: [
                        {
                            area: "Mumbai G.P.O.",
                            office_type: "HO",
                            has_delivery: "Delivery"
                        }
                    ]
                }
            }),
            {
                status: 200,
                headers: { "Content-Type": "application/json" }
            }
        );
    };

    const api = new MyPincode({ fetch: customFetch });

    const res1 = await api.get(" 400001 ");
    const res2 = await api.get(400001);

    assert.equal(requestedUrls[0].url, "https://mypincode.live/api/v1/pincode/400001");
    assert.equal(requestedUrls[1].url, "https://mypincode.live/api/v1/pincode/400001");
    assert.equal(requestedUrls[0].headers.Accept, "application/json");
    assert.equal(res1.success, true);
    assert.equal(res1.data.pincode, "400001");
    assert.equal(res2.data.offices_count, 1);
});

test("detect() validates coordinates", async () => {
    const api = new MyPincode();

    await assert.rejects(() => api.detect(), {
        name: "MyPincodeError",
        message: "Both latitude (lat) and longitude (lng) are required."
    });

    await assert.rejects(() => api.detect({ lat: 19.076 }), {
        name: "MyPincodeError",
        message: "Both latitude (lat) and longitude (lng) are required."
    });

    await assert.rejects(() => api.detect(95, 72.8777), {
        name: "MyPincodeError",
        message: "Latitude (lat) must be a valid number between -90 and 90."
    });

    await assert.rejects(() => api.detect(19.076, -181), {
        name: "MyPincodeError",
        message: "Longitude (lng) must be a valid number between -180 and 180."
    });
});

test("detect() requests /detect?lat=...&lng=... with positional or object args", async () => {
    const requestedUrls = [];
    const customFetch = async (url) => {
        requestedUrls.push(url);
        return new Response(
            JSON.stringify({
                success: true,
                message: "PIN code detected successfully",
                data: {
                    pincode: "400070",
                    office_name: "Kurla West",
                    distance_meters: 796.98
                }
            }),
            {
                status: 200,
                headers: { "Content-Type": "application/json" }
            }
        );
    };

    const api = new MyPincode({ fetch: customFetch });

    const res1 = await api.detect(19.076, 72.8777);
    const res2 = await api.detect({ lat: "19.0760", lng: "72.8777" });

    assert.equal(
        requestedUrls[0],
        "https://mypincode.live/api/v1/detect?lat=19.076&lng=72.8777"
    );
    assert.equal(
        requestedUrls[1],
        "https://mypincode.live/api/v1/detect?lat=19.076&lng=72.8777"
    );
    assert.equal(res1.success, true);
    assert.equal(res2.data.pincode, "400070");
});

test("throws MyPincodeError for 404 and 422 API errors", async () => {
    const customFetch = async (url) => {
        if (url.includes("000000")) {
            return new Response(
                JSON.stringify({
                    success: false,
                    message: "PIN code not found."
                }),
                { status: 404, headers: { "Content-Type": "application/json" } }
            );
        }

        return new Response(
            JSON.stringify({
                success: false,
                message: "Out-of-bounds coordinates."
            }),
            { status: 422, headers: { "Content-Type": "application/json" } }
        );
    };

    const api = new MyPincode({ fetch: customFetch });

    await assert.rejects(
        () => api.get("000000"),
        (error) => {
            assert.ok(error instanceof MyPincodeError);
            assert.equal(error.status, 404);
            assert.equal(error.message, "PIN code not found.");
            assert.deepEqual(error.data, {
                success: false,
                message: "PIN code not found."
            });
            return true;
        }
    );

    await assert.rejects(
        () => api.detect(0, 0),
        (error) => {
            assert.ok(error instanceof MyPincodeError);
            assert.equal(error.status, 422);
            assert.equal(error.message, "Out-of-bounds coordinates.");
            return true;
        }
    );
});

test("captures Retry-After and X-RateLimit-Remaining on 429 rate limit", async () => {
    const customFetch = async () => {
        return new Response(
            JSON.stringify({
                success: false,
                message: "Too many requests."
            }),
            {
                status: 429,
                headers: {
                    "Content-Type": "application/json",
                    "Retry-After": "42",
                    "X-RateLimit-Remaining": "0"
                }
            }
        );
    };

    const api = new MyPincode({ fetch: customFetch });

    await assert.rejects(
        () => api.get("400001"),
        (error) => {
            assert.ok(error instanceof MyPincodeError);
            assert.equal(error.status, 429);
            assert.equal(error.message, "Too many requests.");
            assert.equal(error.retryAfter, 42);
            assert.equal(error.rateLimitRemaining, 0);
            return true;
        }
    );
});

test("throws MyPincodeError when API returns invalid JSON", async () => {
    const customFetch = async () => {
        return new Response("invalid json", {
            status: 502,
            headers: { "Content-Type": "application/json" }
        });
    };

    const api = new MyPincode({ fetch: customFetch });

    await assert.rejects(
        () => api.get("400001"),
        (error) => {
            assert.ok(error instanceof MyPincodeError);
            assert.equal(error.status, 502);
            assert.equal(error.message, "Invalid JSON response from MyPincode API.");
            return true;
        }
    );
});

test("throws MyPincodeError on request timeout", async () => {
    const customFetch = (_url, init) =>
        new Promise((_resolve, reject) => {
            init.signal.addEventListener("abort", () => {
                const err = new Error("Aborted");
                err.name = "AbortError";
                reject(err);
            });
        });

    const api = new MyPincode({ timeout: 20, fetch: customFetch });

    await assert.rejects(
        () => api.get("400001"),
        (error) => {
            assert.ok(error instanceof MyPincodeError);
            assert.equal(error.message, "MyPincode API request timed out.");
            return true;
        }
    );
});
