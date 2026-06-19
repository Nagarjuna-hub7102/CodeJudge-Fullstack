import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';

const DifficultyBadge = ({ difficulty }) => {
  const badgeClasses = {
    'Easy':   'bg-green-100 text-green-800',
    'Medium': 'bg-yellow-100 text-yellow-800',
    'Hard':   'bg-red-100 text-red-800'
  };
  return (
    <span className={`px-2 py-1 inline-flex text-xs leading-4 font-medium rounded-full ${badgeClasses[difficulty] || 'bg-gray-100 text-gray-800'}`}>
      {difficulty}
    </span>
  );
};

const SkeletonRow = () => (
  <tr>
    {Array.from({ length: 5 }).map((_, i) => (
      <td key={i} className="px-6 py-4">
        <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
      </td>
    ))}
  </tr>
);

const ProblemsTable = ({
  problems,
  isLoading,
  favouriteIds,     // Set of favourited problemIds
  onToggleFavourite,// (problemId) => void
  isLoggedIn        // boolean — only show heart when logged in
}) => {
  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow">
      <table className="min-w-full divide-y divide-gray-200">
        <thead>
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Problem Name
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Difficulty
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Category
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Action
            </th>
            {/* Only show favourite column when logged in */}
            {isLoggedIn && (
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Favourite
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
          ) : problems.length > 0 ? (
            problems.map((problem) => {
              const isFavourited = favouriteIds?.has(problem.problemId);
              return (
                <tr key={problem.problemId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {problem.problemName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {problem.categoryName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <Link
                      to={`/problems/${problem.problemId}`}
                      className="inline-flex items-center px-3 py-1 rounded text-sm font-medium bg-orange-500 text-white hover:bg-orange-600 transition-colors"
                    >
                      Solve
                    </Link>
                  </td>
                  {/* Heart toggle — only when logged in */}
                  {isLoggedIn && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => onToggleFavourite(problem.problemId)}
                        title={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
                        className="p-1 rounded hover:bg-gray-100 transition-colors"
                      >
                        <Heart
                          className={`h-5 w-5 transition-colors ${
                            isFavourited
                              ? 'fill-red-500 text-red-500'   // filled red = favourited
                              : 'text-gray-400 hover:text-red-400' // empty = not favourited
                          }`}
                        />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={isLoggedIn ? 5 : 4} className="px-6 py-10 text-center text-sm text-gray-500">
                No problems found matching your filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ProblemsTable;
