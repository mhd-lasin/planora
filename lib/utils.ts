export const HOSTING_CONFIG_KEY = "roomify_hosting_config";
export const HOSTING_DOMAIN_SUFFIX = ".puter.site";

const normalizeHost = (subdomain: string) =>
    subdomain.endsWith(HOSTING_DOMAIN_SUFFIX)
        ? subdomain
        : `${subdomain}${HOSTING_DOMAIN_SUFFIX}`;

export const isHostedUrl = (
    value: unknown,
    expectedSubdomain?: string,
): value is string => {
    if (typeof value !== "string") return false;

    try {
        const parsed = new URL(value);
        if (parsed.protocol !== "https:") return false;

        const hostname = parsed.hostname.toLowerCase();
        if (expectedSubdomain !== undefined) {
            const trimmed = expectedSubdomain.trim();
            if (!trimmed) return false;
            return hostname === normalizeHost(trimmed).toLowerCase();
        }

        return (
            hostname.endsWith(HOSTING_DOMAIN_SUFFIX) &&
            hostname.length > HOSTING_DOMAIN_SUFFIX.length
        );
    } catch {
        return false;
    }
};

export const createHostingSlug = () =>
    `roomify-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;

export const getHostedUrl = (
    hosting: { subdomain: string },
    filePath: string,
): string | null => {
    if (!hosting?.subdomain) return null;
    const host = normalizeHost(hosting.subdomain);
    return `https://${host}/${filePath}`;
};

export const getImageExtension = (contentType: string, url: string): string => {
    const type = (contentType || "").toLowerCase();
    const typeMatch = type.match(/image\/(png|jpe?g|webp|gif|svg\+xml|svg)/);
    if (typeMatch?.[1]) {
        const ext = typeMatch[1].toLowerCase();
        return ext === "jpeg" || ext === "jpg"
            ? "jpg"
            : ext === "svg+xml"
                ? "svg"
                : ext;
    }

    const dataMatch = url.match(/^data:image\/([a-z0-9+.-]+);/i);
    if (dataMatch?.[1]) {
        const ext = dataMatch[1].toLowerCase();
        return ext === "jpeg" ? "jpg" : ext;
    }

    const extMatch = url.match(/\.([a-z0-9]+)(?:$|[?#])/i);
    if (extMatch?.[1]) return extMatch[1].toLowerCase();

    return "png";
};

const decodePercentEncodedToBytes = (input: string): Uint8Array => {
    const bytes: number[] = [];
    const encoder = new TextEncoder();

    for (let i = 0; i < input.length; ) {
        if (input[i] === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (/^[0-9a-fA-F]{2}$/.test(hex)) {
                bytes.push(parseInt(hex, 16));
                i += 3;
                continue;
            }
        }

        const code = input.charCodeAt(i);
        if (code < 0x80) {
            bytes.push(code);
            i += 1;
        } else {
            const cp = input.codePointAt(i)!;
            const char = String.fromCodePoint(cp);
            for (const b of encoder.encode(char)) {
                bytes.push(b);
            }
            i += char.length;
        }
    }

    return new Uint8Array(bytes);
};

export const dataUrlToBlob = (
    dataUrl: string,
): { blob: Blob; contentType: string } | null => {
    try {
        const match = dataUrl.match(/^data:([^;]+)?(;base64)?,([\s\S]*)$/i);
        if (!match) return null;
        const contentType = match[1] || "";
        const isBase64 = !!match[2];
        const data = match[3] || "";

        let bytes: Uint8Array<ArrayBuffer>;
        if (isBase64) {
            const raw = atob(data.replace(/\s/g, ""));
            bytes = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i += 1) {
                bytes[i] = raw.charCodeAt(i);
            }
        } else {
            const decoded = decodePercentEncodedToBytes(data);
            bytes = new Uint8Array(decoded.length);
            bytes.set(decoded);
        }

        return { blob: new Blob([bytes], { type: contentType }), contentType };
    } catch {
        return null;
    }
};

export const fetchBlobFromUrl = async (
    url: string,
): Promise<{ blob: Blob; contentType: string } | null> => {
    if (url.startsWith("data:")) {
        return dataUrlToBlob(url);
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch image");
        return {
            blob: await response.blob(),
            contentType: response.headers.get("content-type") || "",
        };
    } catch {
        return null;
    }
};

export const imageUrlToPngBlob = async (url: string): Promise<Blob | null> => {
    if (typeof window === "undefined") return null;

    try {
        const img = new Image();
        img.crossOrigin = "anonymous";

        const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Failed to load image"));
            img.src = url;
        });

        const width = loaded.naturalWidth || loaded.width;
        const height = loaded.naturalHeight || loaded.height;
        if (!width || !height) return null;

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;

        ctx.drawImage(loaded, 0, 0, width, height);

        return await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((result) => resolve(result), "image/png");
        });
    } catch {
        return null;
    }
};