/**
 * Compressão de imagens no navegador antes do upload (Ata de Reunião: otimizar armazenamento de 15 GB).
 * Converte automaticamente para WebP redimensionado (máx. 1200px) reduzindo em até 85% o tamanho do arquivo.
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 1200,
  quality = 0.78
): Promise<{ blob: Blob; originalKB: number; compressedKB: number }> {
  const originalKB = Math.round(file.size / 1024);

  const imageBitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / imageBitmap.width);
  const targetWidth = Math.round(imageBitmap.width * scale);
  const targetHeight = Math.round(imageBitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { blob: file, originalKB, compressedKB: originalKB };
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Falha ao comprimir imagem"));
      },
      "image/webp",
      quality
    );
  });

  return {
    blob,
    originalKB,
    compressedKB: Math.max(1, Math.round(blob.size / 1024)),
  };
}
