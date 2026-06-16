import React, { useState } from "react";

const ImageCard = ({ image, isSelected, onSelect, onOpenLightbox, onDownload }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async (e) => {
    e.stopPropagation();
    setDownloading(true);
    await onDownload(image);
    setDownloading(false);
  };

  const handleCheckbox = (e) => {
    e.stopPropagation();
    onSelect(image.id);
  };

  return (
    <div
      className={`relative rounded-xl overflow-hidden cursor-pointer border-2 transition-all duration-150 group
        ${isSelected ? "border-blue-500 shadow-md" : "border-transparent hover:border-gray-300"}`}
      onClick={() => onOpenLightbox(image)}
    >
      <img
src={`https://picsum.photos/400/300?random=${image.id}`}        alt={`Image ${image.id}`}
        loading="lazy"
        className="w-full h-48 object-cover"
      />

      {/* Checkbox */}
      <div className="absolute top-2 left-2" onClick={handleCheckbox}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={handleCheckbox}
          className="w-4 h-4 accent-blue-600 cursor-pointer"
        />
      </div>

      {/* Download on hover */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="text-xs text-white bg-white/20 hover:bg-white/30 px-2 py-1 rounded-md transition-colors cursor-pointer disabled:opacity-50"
        >
          {downloading ? "Processing..." : "Download"}
        </button>
      </div>
    </div>
  );
};

export default ImageCard;