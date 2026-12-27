import puter from "@heyputer/puter.js";
import { PLANORA_RENDER_PROMPT, PUTER_TEST_MODE } from "./constants";

const GEMINI_IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-2.5-flash-image",
] as const;

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error !== null) {
    const obj = error as { message?: unknown; error?: { message?: unknown } };
    if (typeof obj.message === "string" && obj.message) return obj.message;
    if (typeof obj.error?.message === "string" && obj.error.message) {
      return obj.error.message;
    }
  }
  return String(error);
};

const isNonRetryableError = (error: unknown): boolean => {
  const msg = extractErrorMessage(error).toLowerCase();
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : "";
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : NaN;

  return (
    status === 401 ||
    status === 402 ||
    status === 403 ||
    code.includes("insufficient") ||
    code.includes("balance") ||
    code.includes("auth") ||
    msg.includes("insufficient") ||
    msg.includes("low balance") ||
    msg.includes("funding") ||
    msg.includes("unauthorized")
  );
};

export async function fetchAsDataUrl(url: string): Promise<string> {
  let response: Response;

  try {
    response = await fetch(url);
  } catch {
    // Fall back to Puter's CORS-free fetch for cross-origin hosted images
    response = await puter.net.fetch(url);
  }

  if (!response.ok) {
    throw new Error(
      `Failed to fetch image (${response.status} ${response.statusText})`,
    );
  }

  const blob = await response.blob();

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to convert blob to data URL"));
      }
    };

    reader.onerror = () => {
      reject(reader.error ?? new Error("Failed to read blob as data URL"));
    };

    reader.readAsDataURL(blob);
  });
}

export const generate3DView = async ({
  sourceImage,
  quality = "512",
}: Generate3DViewParams) => {
  const dataUrl = sourceImage.startsWith("data:")
    ? sourceImage
    : await fetchAsDataUrl(sourceImage);

  const commaIndex = dataUrl.indexOf(",");
  const header = commaIndex !== -1 ? dataUrl.slice(0, commaIndex) : "";
  const base64Data = commaIndex !== -1 ? dataUrl.slice(commaIndex + 1) : "";
  const mimeMatch = header.match(/^data:([^;]+)/i);
  const mimeType = mimeMatch?.[1];

  if (!mimeType || !base64Data) {
    throw new Error("Invalid source image payload");
  }

  let response: HTMLImageElement | null = null;
  let lastError: unknown = null;

  for (const model of GEMINI_IMAGE_MODELS) {
    try {
      response = await puter.ai.txt2img(
        {
          prompt: PLANORA_RENDER_PROMPT,
          provider: "gemini",
          model,
          // Pass full data URI so Puter auto-stages images over 1 MiB
          input_image: dataUrl,
          input_image_mime_type: mimeType,
          quality,
        },
        PUTER_TEST_MODE,
      );
      break;
    } catch (err) {
      lastError = err;
      console.warn(`txt2img failed with model "${model}":`, err);
      if (isNonRetryableError(err)) break;
    }
  }

  if (!response) {
    throw new Error(extractErrorMessage(lastError) || "3D generation failed");
  }

  const rawImageUrl = response.src ?? null;

  if (!rawImageUrl) {
    return { renderedImage: null, renderedPath: undefined };
  }

  const renderedImage = rawImageUrl.startsWith("data:")
    ? rawImageUrl
    : await fetchAsDataUrl(rawImageUrl);

  return { renderedImage, renderedPath: undefined };
};
