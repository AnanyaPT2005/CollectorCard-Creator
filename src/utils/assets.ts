import { db } from "../db/db";

export async function storeImage(file: File) {
  const id = crypto.randomUUID();
  await db.assets.add({ id, name: file.name, blob: file, mimeType: file.type, createdAt: Date.now() });
  return id;
}

export function readSize(file: File): Promise<{ w: number; h: number }> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ w: 750, h: 1050 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}