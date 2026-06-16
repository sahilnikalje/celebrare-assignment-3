import React from "react";

const SelectionTray = ({ count, onDownloadSelected, onClearSelection, isDownloading, downloadProgress }) => {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg px-6 py-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-700 font-medium">
          {count} image{count > 1 ? "s" : ""} selected
        </p>
        <div className="flex gap-2">
          <button
            onClick={onClearSelection}
            disabled={isDownloading}
            className="text-sm px-3 py-1.5 border border-gray-300 rounded-md text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
          >
            Clear
          </button>
          <button
            onClick={onDownloadSelected}
            disabled={isDownloading}
            className="text-sm px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer disabled:opacity-60"
          >
            {isDownloading ? `Downloading ${downloadProgress}/${count}...` : "Download Selected"}
          </button>
        </div>
      </div>

      {/*//! Progress bar during bulk download */}
      {isDownloading && (
        <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-300"
            style={{ width: `${(downloadProgress / count) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default SelectionTray;