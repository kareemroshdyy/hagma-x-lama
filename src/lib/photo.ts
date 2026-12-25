// Makes every player photo the same shape and small enough to send on a phone connection.

const WIDTH = 640;
const HEIGHT = 800;

export type PhotoError = "photoType" | "photoSmall";

/** Cuts the photo to a 4:5 portrait and returns it as a JPG data address. */
export async function preparePhoto(file: File): Promise<string> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw "photoType" satisfies PhotoError;
  }
  if (image.width < 300 || image.height < 300) throw "photoSmall" satisfies PhotoError;

  const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fffef2";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  // Faces are usually near the top, so a tall photo loses more from the bottom.
  context.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) * 0.25, w, h);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function toBlob(dataUrl: string): Blob {
  const bytes = atob(dataUrl.split(",")[1]);
  const array = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
  return new Blob([array], { type: "image/jpeg" });
}
