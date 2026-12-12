import { api, API_URL } from "./api";

const OWN = /^\/api\/images\/[a-f0-9]{32}/;

export const imageUrl = (url: string) => (OWN.test(url) ? `${API_URL}${url}` : url);

export const imageSize = (url: string) => {
  const match = url.match(/[?&]s=(\d+)x(\d+)/);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : undefined;
};

/** A smaller copy exists for uploaded images; linked ones are used as they are. */
export const imageSources = (url: string) => {
  const own = url.match(OWN);
  if (!own) return { src: url };
  const full = imageUrl(url);
  const width = imageSize(url)?.width || 1600;
  const small = `${API_URL}${own[0]}/small`;
  return { src: full, srcSet: width > 640 ? `${small} 640w, ${full} ${width}w` : undefined };
};

const draw = (bitmap: ImageBitmap, maxWidth: number) => {
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  // JPEG has no transparency; without this, clear areas would turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
};

// Some browsers can't write WebP and silently return PNG instead, hence the fixed type.
const encode = (canvas: HTMLCanvasElement, type: string) => canvas.toDataURL(type, 0.82);
const base64 = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(",") + 1);

/** Resizes in the browser, uploads two sizes and returns the address to store. */
export const uploadImage = async (file: File) => {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That image couldn't be opened. Try a JPEG, PNG or WebP file.");
  });
  const large = draw(bitmap, 1600);
  const small = draw(bitmap, 640);
  bitmap.close();
  const webp = encode(small, "image/webp").startsWith("data:image/webp");
  const type = webp ? "image/webp" : "image/jpeg";
  const { url } = await api<{ url: string }>("/images", {
    method: "POST",
    auth: true,
    body: {
      large: base64(encode(large, type)),
      small: base64(encode(small, type)),
      width: large.width,
      height: large.height,
    },
  });
  return url;
};
