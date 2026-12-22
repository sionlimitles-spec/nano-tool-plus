import { createUploadthing, type FileRouter } from "uploadthing/server";

const f = createUploadthing();

/**
 * Router server-side. Batas ukuran ditegakkan di sini, bukan di client, jadi
 * tidak bisa dilewati dengan mengubah JavaScript di browser.
 */
export const uploadRouter = {
  imageUploader: f({ image: { maxFileSize: "4MB", maxFileCount: 4 } })
    .middleware(() => ({ uploadedAt: new Date().toISOString() }))
    .onUploadComplete(({ file, metadata }) => {
      console.log("[uploadthing] image", file.name, file.size, metadata.uploadedAt);
      return { url: file.ufsUrl, name: file.name, size: file.size };
    }),

  documentUploader: f({
    pdf: { maxFileSize: "8MB", maxFileCount: 2 },
    text: { maxFileSize: "8MB", maxFileCount: 2 },
  })
    .middleware(() => ({ uploadedAt: new Date().toISOString() }))
    .onUploadComplete(({ file, metadata }) => {
      console.log("[uploadthing] document", file.name, file.size, metadata.uploadedAt);
      return { url: file.ufsUrl, name: file.name, size: file.size };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof uploadRouter;
