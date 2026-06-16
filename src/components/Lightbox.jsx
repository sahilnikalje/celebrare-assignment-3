import React, { useEffect } from "react";

const Lightbox = ({ image, onClose }) => {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={`https://picsum.photos/id/${image.id}/800/600`}
          alt={`Image ${image.id}`}
          className="w-full rounded-xl shadow-2xl"
        />
        <button
          onClick={onClose}
          className="absolute top-3 right-3 bg-white/20 hover:bg-white/30 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm transition-colors cursor-pointer"
        >
          X
        </button>
      </div>
    </div>
  );
};

export default Lightbox;