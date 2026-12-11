export declare const DEFAULT_BASE_URL: "https://mypincode.live/api/v1";
export declare const DEFAULT_TIMEOUT: 10000;

export interface MyPincodeOptions {
    baseUrl?: string;
    timeout?: number;
    fetch?: typeof globalThis.fetch;
    headers?: Record<string, string>;
}

export interface Coordinates {
    lat: number | string;
    lng: number | string;
}

export interface PostOffice {
    id?: number;
    pincode?: string;
    area: string;
    state?: string;
    district?: string;
    division?: string;
    region?: string;
    circle?: string;
    office_type: string;
    has_delivery: string;
    latitude?: string;
    longitude?: string;
}

export interface PincodeData {
    pincode: string;
    state: string;
    district: string;
    division?: string;
    region?: string;
    circle?: string;
    offices_count: number;
    offices: PostOffice[];
}

export interface DetectAlternative extends PostOffice {
    distance_meters: number;
    distance_km: number;
}

export interface DetectData {
    pincode: string;
    office_name: string;
    office_type: string;
    delivery_status: string;
    district: string;
    state: string;
    division?: string;
    region?: string;
    circle?: string;
    latitude: string;
    longitude: string;
    distance_meters: number;
    distance_km: number;
    alternatives: DetectAlternative[];
    accuracy_note?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export interface MyPincodeErrorOptions {
    status?: number | null;
    data?: unknown;
    retryAfter?: number | string | null;
    rateLimitRemaining?: number | string | null;
}

export declare class MyPincodeError extends Error {
    status: number | null;
    data: unknown;
    retryAfter: number | string | null;
    rateLimitRemaining: number | string | null;

    constructor(
        message: string,
        optionsOrStatus?: MyPincodeErrorOptions | number | null,
        legacyData?: unknown
    );
}

export declare class MyPincode {
    baseUrl: string;
    timeout: number;
    fetch: typeof globalThis.fetch;
    headers: Record<string, string>;

    constructor(options?: MyPincodeOptions);

    request<T = unknown>(endpoint: string, options?: RequestInit): Promise<T>;
    get(pincode: string | number): Promise<ApiResponse<PincodeData>>;
    detect(lat: number | string, lng: number | string): Promise<ApiResponse<DetectData>>;
    detect(coords: Coordinates): Promise<ApiResponse<DetectData>>;
}

export default MyPincode;
