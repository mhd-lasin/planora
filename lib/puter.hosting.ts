import puter from "@heyputer/puter.js";
import {
  createHostingSlug,
  fetchBlobFromUrl,
  getHostedUrl,
  getImageExtension,
  HOSTING_CONFIG_KEY,
  imageUrlToPngBlob,
  isHostedUrl,
} from "./utils";

let pendingHostingConfig: Promise<HostingConfig | null> | null = null;

export const getOrCreateHostingConfig =
  async (): Promise<HostingConfig | null> => {
    if (pendingHostingConfig) return pendingHostingConfig;

    pendingHostingConfig = (async () => {
      try {
        const existing = (await puter.kv.get(
          HOSTING_CONFIG_KEY,
        )) as HostingConfig | null;

        if (existing?.subdomain) return { subdomain: existing.subdomain };

        const subdomain = createHostingSlug();
        const created = await puter.hosting.create(subdomain, ".");
        const record: HostingConfig = { subdomain: created.subdomain };

        await puter.kv.set(HOSTING_CONFIG_KEY, record);

        return record;
      } catch (e) {
        console.warn(`Could not resolve hosting subdomain: ${e}`);
        return null;
      } finally {
        pendingHostingConfig = null;
      }
    })();

    return pendingHostingConfig;
  };

export const uploadImageToHosting = async ({
  hosting,
  url,
  projectId,
  label,
}: StoreHostedImageParams): Promise<HostedAsset | null> => {
  if (!hosting?.subdomain || !url) return null;
  if (isHostedUrl(url, hosting.subdomain)) return { url };

  try {
    const resolved =
      label === "rendered"
        ? await imageUrlToPngBlob(url).then((blob) =>
            blob ? { blob, contentType: "image/png" } : null,
          )
        : await fetchBlobFromUrl(url);

    if (!resolved) return null;

    const contentType = resolved.contentType || resolved.blob.type || "";
    const ext = getImageExtension(contentType, url);
    const dir = `projects/${projectId}`;
    const filePath = `${dir}/${label}.${ext}`;

    const uploadFile = new File([resolved.blob], `${label}.${ext}`, {
      type: contentType,
    });

    await puter.fs.write(filePath, uploadFile, {
      createMissingParents: true,
      overwrite: true,
    });

    const hostedUrl = getHostedUrl({ subdomain: hosting.subdomain }, filePath);
    return hostedUrl ? { url: hostedUrl } : null;
  } catch (e) {
    console.warn(`Failed to store hosted image: ${e}`);
    return null;
  }
};
