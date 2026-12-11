import { MyPincodeError } from "./errors.js";

export const DEFAULT_BASE_URL = "https://mypincode.live/api/v1";
export const DEFAULT_TIMEOUT = 10000;

const PINCODE_REGEX = /^\d{6}$/;

function parseHeaderNumber(headers, name) {
    if (!headers || typeof headers.get !== "function") {
        return null;
    }

    const raw = headers.get(name);
    if (raw === null || raw === "") {
        return null;
    }

    const num = Number(raw);
    return Number.isFinite(num) ? num : raw;
}

/**
 * Client for the MyPincode Public REST API v1.
 */
export class MyPincode {
    /**
     * @param {object} [options]
     * @param {string} [options.baseUrl] Base URL for the MyPincode API v1
     * @param {number} [options.timeout] Request timeout in milliseconds
     * @param {typeof globalThis.fetch} [options.fetch] Custom fetch implementation
     * @param {Record<string, string>} [options.headers] Additional default headers
     */
    constructor(options = {}) {
        const {
            baseUrl = DEFAULT_BASE_URL,
            timeout = DEFAULT_TIMEOUT,
            fetch: customFetch = globalThis.fetch,
            headers = {}
        } = options;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
            throw new MyPincodeError("baseUrl must be a non-empty string.");
        }

        if (typeof timeout !== "number" || !Number.isFinite(timeout) || timeout <= 0) {
            throw new MyPincodeError("timeout must be a positive number.");
        }

        if (typeof customFetch !== "function") {
            throw new MyPincodeError(
                "A fetch implementation is required (Node.js >= 18 or custom options.fetch)."
            );
        }

        this.baseUrl = baseUrl.trim().replace(/\/+$/, "");
        this.timeout = timeout;
        this.fetch = customFetch;
        this.headers = { ...headers };
    }

    /**
     * Send an HTTP request to the MyPincode API.
     *
     * @param {string} endpoint
     * @param {RequestInit} [options]
     * @returns {Promise<any>}
     */
    async request(endpoint, options = {}) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await this.fetch(`${this.baseUrl}${endpoint}`, {
                ...options,
                signal: controller.signal,
                headers: {
                    Accept: "application/json",
                    ...this.headers,
                    ...options.headers
                }
            });

            const retryAfter = parseHeaderNumber(response.headers, "Retry-After");
            const rateLimitRemaining = parseHeaderNumber(
                response.headers,
                "X-RateLimit-Remaining"
            );

            let data;
            try {
                data = await response.json();
            } catch {
                throw new MyPincodeError("Invalid JSON response from MyPincode API.", {
                    status: response.status,
                    retryAfter,
                    rateLimitRemaining
                });
            }

            if (!response.ok) {
                throw new MyPincodeError(
                    data?.message || `MyPincode API request failed with status ${response.status}.`,
                    {
                        status: response.status,
                        data,
                        retryAfter,
                        rateLimitRemaining
                    }
                );
            }

            return data;
        } catch (error) {
            if (error?.name === "AbortError") {
                throw new MyPincodeError("MyPincode API request timed out.");
            }

            if (error instanceof MyPincodeError) {
                throw error;
            }

            throw new MyPincodeError(
                error?.message || "Unable to connect to MyPincode API."
            );
        } finally {
            clearTimeout(timeoutId);
        }
    }

    /**
     * Retrieve all post offices associated with a 6-digit Indian PIN code.
     *
     * @param {string|number} pincode
     * @returns {Promise<any>}
     */
    async get(pincode) {
        if (pincode === undefined || pincode === null) {
            throw new MyPincodeError("Pincode is required.");
        }

        const normalized = String(pincode).trim();
        if (!normalized) {
            throw new MyPincodeError("Pincode is required.");
        }

        if (!PINCODE_REGEX.test(normalized)) {
            throw new MyPincodeError("Pincode must be a 6-digit Indian PIN code.");
        }

        return this.request(`/pincode/${encodeURIComponent(normalized)}`);
    }

    /**
     * Detect the nearest matching Indian PIN code and post office from GPS coordinates.
     *
     * @param {number|string|{lat: number|string, lng: number|string}} latOrCoords
     * @param {number|string} [lng]
     * @returns {Promise<any>}
     */
    async detect(latOrCoords, lng) {
        const isObject =
            latOrCoords !== null &&
            typeof latOrCoords === "object" &&
            !Array.isArray(latOrCoords);

        const rawLat = isObject ? latOrCoords.lat : latOrCoords;
        const rawLng = isObject ? latOrCoords.lng : lng;

        if (
            rawLat === undefined ||
            rawLat === null ||
            rawLat === "" ||
            rawLng === undefined ||
            rawLng === null ||
            rawLng === ""
        ) {
            throw new MyPincodeError(
                "Both latitude (lat) and longitude (lng) are required."
            );
        }

        const parsedLat = Number(rawLat);
        const parsedLng = Number(rawLng);

        if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
            throw new MyPincodeError(
                "Latitude (lat) must be a valid number between -90 and 90."
            );
        }

        if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
            throw new MyPincodeError(
                "Longitude (lng) must be a valid number between -180 and 180."
            );
        }

        const params = new URLSearchParams({
            lat: String(parsedLat),
            lng: String(parsedLng)
        });

        return this.request(`/detect?${params.toString()}`);
    }
}

export default MyPincode;
