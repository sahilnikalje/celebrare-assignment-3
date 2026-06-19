import React, { useState, useCallback, useRef, useEffect } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import ImageCard from "./ImageCard";
import Lightbox from "./Lightbox";
import SelectionTray from "./SelectionTray";
import { getAllImageMeta, saveImageMeta } from "../utils/imageDB";

const TOTAL_IMAGES = 100;
const COLUMN_COUNT = 5;

const SAFE_IDS = [
  1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,
  21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,
  41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,
  61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,
  81,82,83,84,85,87,88,89,90,91,92,93,94,95,96,98,99,100,101,102
];

const allImages = SAFE_IDS.map((id) => ({ id }));

const rows = [];
for (let i = 0; i < allImages.length; i += COLUMN_COUNT) {
  rows.push(allImages.slice(i, i + COLUMN_COUNT));
}

// In-memory cache for already-loaded images so scrolling back up is instant
const memoryCache = new Map();

const downloadWithWatermark = (image) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = `https://picsum.photos/800/600?random=${image.id}`;

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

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
  const [images, setImages] = useState(allImages);
  const [fromCache, setFromCache] = useState(false);
  const [cacheLoading, setCacheLoading] = useState(true);

  const parentRef = useRef(null);

  const selectAll = selectedIds.size === TOTAL_IMAGES;

  // On mount — check IndexedDB first before using network
  useEffect(() => {
    const loadFromCache = async () => {
      try {
        const cached = await getAllImageMeta();

        if (cached && cached.length > 0) {
          // Data found in IndexedDB — load from cache
          const sorted = cached.sort((a, b) => a.id - b.id);
          setImages(sorted);
          setFromCache(true);
          setCacheLoading(false);
        } else {
          // No cache — use default images and save them to IndexedDB
          setFromCache(false);
          setCacheLoading(false);

          // Save image metadata to IndexedDB in background
          for (const img of allImages) {
            await saveImageMeta({
              id: img.id,
              url: `https://picsum.photos/400/300?random=${img.id}`,
              cachedAt: Date.now(),
            });

            // Also store in memory cache
            memoryCache.set(img.id, img);
          }
        }
      } catch (error) {
        console.error("IndexedDB error:", error);
        setCacheLoading(false);
      }
    };

    loadFromCache();
  }, []);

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
      setSelectedIds(new Set(allImages.map((img) => img.id)));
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

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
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

      {/* Cache indicator */}
      {!cacheLoading && (
        <div className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full mb-4 font-medium
          ${fromCache ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${fromCache ? "bg-green-500" : "bg-blue-500"}`} />
          {fromCache ? "Loaded from IndexedDB cache" : "Loaded from network — cached for next visit"}
        </div>
      )}

      {/* Virtualized scroll container */}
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