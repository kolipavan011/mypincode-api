/**
 * Error thrown by the MyPincode SDK for validation, network, timeout, and API errors.
 */
export class MyPincodeError extends Error {
    /**
     * @param {string} message
     * @param {object|number|null} [optionsOrStatus]
     * @param {unknown} [legacyData]
     */
    constructor(message, optionsOrStatus = {}, legacyData = null) {
        super(message);

        const options =
            typeof optionsOrStatus === "number" || optionsOrStatus === null
                ? { status: optionsOrStatus, data: legacyData }
                : optionsOrStatus || {};

        this.name = "MyPincodeError";
        this.status = options.status ?? null;
        this.data = options.data ?? null;
        this.retryAfter = options.retryAfter ?? null;
        this.rateLimitRemaining = options.rateLimitRemaining ?? null;
    }
}
