import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
//import Navbar from '../Components/Navbar';
import Pagination from '../Components/Pagination';

const API_BASE = 'http://localhost:5000/api';
const PAGE_SIZE = 10;

const ProgressPage = () => {
  const navigate = useNavigate();
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [totalSolvedCount, setTotalSolvedCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProblem, setSelectedProblem] = useState(null);
  const [modalCode, setModalCode] = useState('');
  const [modalTime, setModalTime] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    const fetchProgress = async () => {
      setIsLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('jwtToken');
        const params = new URLSearchParams({
          pageNumber,
          pageSize: PAGE_SIZE
        });

        const res = await fetch(`${API_BASE}/user/solved?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) throw new Error('Failed to fetch progress');

        const data = await res.json();
        const list = data.solvedProblems || [];

        setSolvedProblems(list);
        setTotalSolvedCount(data.totalSolvedCount || data.totalElements || list.length);
        setTotalPages(data.totalPages || 0);
      } catch (err) {
        setError('Failed to load progress. Please try again.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProgress();
  }, [pageNumber]);

  const openModal = async (problem) => {
    setSelectedProblem(problem);
    setModalCode('');
    setModalTime('');
    setModalLoading(true);

    try {
      const token = localStorage.getItem('jwtToken');
      const res = await fetch(`${API_BASE}/user/solved/${problem.problemId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setModalCode(data.code);
        setModalTime(data.submissionTime);
      }
    } catch (err) {
      setModalCode('Failed to load code.');
      console.error(err);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedProblem(null);
    setModalCode('');
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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

          <h1 className="text-3xl font-bold text-slate-900 mb-2">Progress</h1>
          <p className="text-slate-600">
            View your Progress
            {!isLoading && (
              <span className="ml-2 bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full text-sm font-medium">
                {totalSolvedCount} solved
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
                    Problem ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Problem Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-slate-200">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 4 }).map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : solvedProblems.length > 0 ? (
                  solvedProblems.map((problem) => (
                    <tr key={problem.problemId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                        {problem.problemId}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {problem.problemName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {problem.categoryName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => openModal(problem)}
                          className="text-orange-500 underline cursor-pointer hover:text-orange-600 transition-colors text-sm font-medium"
                        >
                          Code
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-10 text-center text-sm text-slate-500">
                      No solved problems yet. Start solving!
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

      {selectedProblem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-lg max-w-3xl w-full shadow-lg max-h-[80vh] overflow-y-auto">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-1">
                {selectedProblem.problemName}
              </h2>
              {modalTime && (
                <p className="text-sm text-slate-500">
                  Last solved: {formatTime(modalTime)}
                </p>
              )}
            </div>

            <div className="mb-4">
              <h3 className="text-lg font-semibold text-slate-900 mb-3">Latest Accepted Code:</h3>
              {modalLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                </div>
              ) : (
                <pre className="font-mono text-sm bg-slate-100 p-4 rounded overflow-x-auto border">
                  <code className="text-slate-800">{modalCode}</code>
                </pre>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                onClick={closeModal}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded hover:bg-slate-200 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProgressPage;