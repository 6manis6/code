// Browser only: phone photos are several MB; the shop never shows one wider than this.
const MAX = 1600;

export async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file; // a canvas would freeze the animation
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.92));
    return small && small.size < file.size ? small : file;
  } catch {
    return file; // a format this browser cannot read is uploaded as it is
  }
}
