import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import Pagination from '../Components/Pagination';

const API_BASE = 'http://localhost:5000/api';
const PAGE_SIZE = 10;

const DifficultyBadge = ({ difficulty }) => {
  const badgeClasses = {
    Easy: 'bg-green-100 text-green-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    Hard: 'bg-red-100 text-red-800'
  };

  return (
    <span className={`px-2 py-1 inline-flex text-xs leading-4 font-medium rounded-full ${badgeClasses[difficulty] || 'bg-gray-100 text-gray-800'}`}>
      {difficulty}
    </span>
  );
};

const FavouritesPage = () => {
  const navigate = useNavigate();
  const [problems, setProblems] = useState([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchFavourites = async () => {
      setIsLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('jwtToken');
        const params = new URLSearchParams({
          pageNumber,
          pageSize: PAGE_SIZE
        });

        const res = await fetch(`${API_BASE}/user/favourites?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) throw new Error('Failed to fetch favourites');

        const data = await res.json();
        const list = data.problemDTOS || [];

        setProblems(list);
        setTotalPages(data.totalPages || 0);
        setTotalElements(data.totalElements || list.length);
      } catch (err) {
        setError('Failed to load favourites. Please try again.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFavourites();
  }, [pageNumber]);

  const handleRemove = async (problemId) => {
    const previousProblems = problems;
    setProblems(prev => prev.filter(p => p.problemId !== problemId));

    try {
      const token = localStorage.getItem('jwtToken');

      const res = await fetch(`${API_BASE}/user/toggle/${problemId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to remove favourite');

      setTotalElements(prev => Math.max(prev - 1, 0));

      if (problems.length === 1 && pageNumber > 0) {
        setPageNumber(prev => prev - 1);
      }
    } catch (err) {
      console.error('Failed to remove favourite', err);
      setProblems(previousProblems);
    }
  };

  return (
    <div className="min-h-screen bg-white">
     

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="text-orange-500 hover:text-orange-600 text-sm font-medium flex items-center mb-4"
          >
            <ArrowLeft className="h-5 w-5 mr-1" />
            Back
          </button>

          <div className="flex items-center gap-3 mb-2">
            <Heart className="h-7 w-7 fill-red-500 text-red-500" />
            <h1 className="text-3xl font-bold text-slate-900">Revision Sheet</h1>
          </div>

          <p className="text-slate-600">
            Your personal collection of favourite problems to revisit
            {!isLoading && (
              <span className="ml-2 bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-sm font-medium">
                {totalElements} problems
              </span>
            )}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Problem Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Difficulty
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Remove
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-slate-200">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : problems.length > 0 ? (
                  problems.map((problem) => (
                    <tr key={problem.problemId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                        {problem.problemName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <DifficultyBadge difficulty={problem.difficulty} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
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
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleRemove(problem.problemId)}
                          title="Remove from favourites"
                          className="p-1 rounded hover:bg-red-50 transition-colors"
                        >
                          <Heart className="h-5 w-5 fill-rose-500 text-rose-500 hover:fill-red-300" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-10 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Heart className="h-12 w-12 text-gray-300" />
                        <p className="text-slate-500 text-sm">
                          No favourite problems yet.
                        </p>
                        <Link
                          to="/problems"
                          className="text-orange-500 hover:text-orange-600 text-sm font-medium underline"
                        >
                          Browse problems and add some!
                        </Link>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Pagination
          pageNumber={pageNumber}
          totalPages={totalPages}
          onPageChange={setPageNumber}
        />
      </div>
    </div>
  );
};

export default FavouritesPage;