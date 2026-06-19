import React from 'react';
import { Search } from 'lucide-react';

// Difficulties are fixed — no need to fetch from backend
const difficulties = [
  { name: 'Easy', color: 'green' },
  { name: 'Medium', color: 'yellow' },
  { name: 'Hard', color: 'red' }
];

const FilterBar = ({
  categories,           // fetched from API — list of { categoryId, categoryName }
  selectedCategory,     // { categoryId, categoryName } or null
  setSelectedCategory,
  selectedDifficulty,   // 'Easy' | 'Medium' | 'Hard' or null
  setSelectedDifficulty,
  searchQuery,
  setSearchQuery
}) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-6 border border-gray-100">

      {/* Search input */}
      <div className="mb-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search problems..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 block w-full rounded-md border border-gray-300 bg-gray-50 py-2 text-gray-900 focus:border-orange-500 focus:ring-orange-500 shadow-sm focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col space-y-4">

        {/* Category filter — populated from API */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">Categories</h3>
          <div className="flex flex-wrap gap-2">
            {/* All button */}
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                !selectedCategory
                  ? 'bg-gray-800 text-white'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              All
            </button>

            {/* Dynamic categories from API */}
            {categories.map((category) => (
              <button
                key={category.categoryId}
                onClick={() => setSelectedCategory(
                  selectedCategory?.categoryId === category.categoryId ? null : category
                )}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  selectedCategory?.categoryId === category.categoryId
                    ? 'bg-gray-800 text-white'
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
              >
                {category.categoryName}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">Difficulty</h3>
          <div className="flex flex-wrap gap-2">
            {difficulties.map((difficulty) => (
              <button
                key={difficulty.name}
                onClick={() => setSelectedDifficulty(
                  selectedDifficulty === difficulty.name ? null : difficulty.name
                )}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  selectedDifficulty === difficulty.name
                    ? difficulty.name === 'Easy'
                      ? 'bg-green-500 text-white'
                      : difficulty.name === 'Medium'
                        ? 'bg-yellow-500 text-white'
                        : 'bg-red-500 text-white'
                    : difficulty.name === 'Easy'
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : difficulty.name === 'Medium'
                        ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                        : 'bg-red-100 text-red-800 hover:bg-red-200'
                }`}
              >
                {difficulty.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
