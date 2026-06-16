import React, { useState, useCallback, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import ImageCard from "./ImageCard";
import Lightbox from "./Lightbox";
import SelectionTray from "./SelectionTray";

const TOTAL_IMAGES = 100;
const COLUMN_COUNT = 5;

const SAFE_IDS = [
  1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,
  21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,
  41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,
  61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,
  81,82,83,84,85,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101
];

const images = SAFE_IDS.map((id) => ({ id }));
const rows = [];
for (let i = 0; i < images.length; i += COLUMN_COUNT) {
  rows.push(images.slice(i, i + COLUMN_COUNT));
}

// Draw watermark on main thread using Canvas API
const downloadWithWatermark = (image) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
img.src = `https://picsum.photos/800/600?random=${image.id}`;    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext("2d");

      // Draw the image
      ctx.drawImage(img, 0, 0);

      // Draw watermark text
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

      // Trigger download
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `celebrare-image-${image.id}.jpg`;
        a.click();
        URL.revokeObjectURL(url);
        resolve();
      }, "image/jpeg", 0.92);
    };

    img.onerror = () => reject(new Error("Image failed to load"));
  });
};

const downloadInBatches = async (ids, onProgress) => {
  const BATCH_SIZE = 3;
  let completed = 0;

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (id) => {
        await downloadWithWatermark({ id });
        completed++;
        onProgress(completed);
      })
    );
  }
};

const Gallery = () => {
  const [lightboxImage, setLightboxImage] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const parentRef = useRef(null);

  const selectAll = selectedIds.size === TOTAL_IMAGES;

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 210,
    overscan: 2,
  });

  const handleSelect = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(new Set(images.map((img) => img.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleDownloadSingle = async (image) => {
    await downloadWithWatermark(image);
  };

  const handleDownloadSelected = async () => {
    const ids = Array.from(selectedIds);
    setIsDownloading(true);
    setDownloadProgress(0);
    await downloadInBatches(ids, (count) => setDownloadProgress(count));
    setIsDownloading(false);
    setDownloadProgress(0);
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-24">

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-semibold text-gray-800">Image Gallery</h1>
          <p className="text-sm text-gray-500">100 images — virtualized for performance</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={selectAll}
            onChange={handleSelectAll}
            className="w-4 h-4 accent-blue-600 cursor-pointer"
          />
          Select All
        </label>
      </div>

      <div ref={parentRef} style={{ height: "680px", overflow: "auto" }}>
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: "relative" }}>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => (
            <div
              key={virtualRow.index}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <div className="grid grid-cols-5 gap-3 pr-1">
                {rows[virtualRow.index].map((image) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    isSelected={selectedIds.has(image.id)}
                    onSelect={handleSelect}
                    onOpenLightbox={setLightboxImage}
                    onDownload={handleDownloadSingle}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Lightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />

      <SelectionTray
        count={selectedIds.size}
        onDownloadSelected={handleDownloadSelected}
        onClearSelection={handleClearSelection}
        isDownloading={isDownloading}
        downloadProgress={downloadProgress}
      />
    </div>
  );
};

export default Gallery;