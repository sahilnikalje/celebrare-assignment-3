// Runs in a separate thread — keeps UI responsive during image processing
self.onmessage = async (e) => {
  const { imageUrl, imageId } = e.data;

  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();

    // Convert blob to base64 so we can load it as an image inside the worker
    const arrayBuffer = await blob.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Build a data URL from the raw bytes
    let binary = "";
    for (let i = 0; i < uint8Array.length; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    const base64 = btoa(binary);
    const dataUrl = `data:image/jpeg;base64,${base64}`;

    // Use ImageBitmap via a Blob constructed from the data URL
    const imageResponse = await fetch(dataUrl);
    const imageBlob = await imageResponse.blob();
    const bitmap = await createImageBitmap(imageBlob);

    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");

    ctx.drawImage(bitmap, 0, 0);

    // Draw watermark
    ctx.font = "bold 36px sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const x = canvas.width / 2;
    const y = canvas.height / 2;

    ctx.strokeText("Celebrare", x, y);
    ctx.fillText("Celebrare", x, y);

    const resultBlob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });

    self.postMessage({ success: true, blob: resultBlob, imageId });
  } catch (error) {
    self.postMessage({ success: false, error: error.message, imageId });
  }
};