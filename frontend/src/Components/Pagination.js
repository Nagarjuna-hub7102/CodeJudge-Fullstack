import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Reusable pagination component
// Used by Problems, Submissions, Progress, Favourites pages
const Pagination = ({ pageNumber, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-6">

      {/* Previous button */}
      <button
        onClick={() => onPageChange(pageNumber - 1)}
        disabled={pageNumber === 0}
        className="p-2 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft className="h-4 w-4 text-gray-600" />
      </button>

      {/* Page number buttons */}
      {Array.from({ length: totalPages }, (_, i) => {
        const showPage =
          i === 0 ||
          i === totalPages - 1 ||
          Math.abs(i - pageNumber) <= 1;

        const showEllipsisBefore = i === pageNumber - 2 && pageNumber > 3;
        const showEllipsisAfter = i === pageNumber + 2 && pageNumber < totalPages - 4;

        if (showEllipsisBefore || showEllipsisAfter) {
          return <span key={i} className="px-2 text-gray-400">...</span>;
        }

        if (!showPage) return null;

        return (
          <button
            key={i}
            onClick={() => onPageChange(i)}
            className={`px-3 py-1 rounded border text-sm font-medium transition-colors ${
              i === pageNumber
                ? 'bg-orange-500 text-white border-orange-500'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {i + 1}
          </button>
        );
      })}

      {/* Next button */}
      <button
        onClick={() => onPageChange(pageNumber + 1)}
        disabled={pageNumber === totalPages - 1}
        className="p-2 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronRight className="h-4 w-4 text-gray-600" />
      </button>
    </div>
  );
};

export default Pagination;
