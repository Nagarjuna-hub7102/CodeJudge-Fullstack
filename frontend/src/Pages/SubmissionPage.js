import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
//import Navbar from '../Components/Navbar';
import Pagination from '../Components/Pagination';

const API_BASE = 'http://localhost:5000/api';
const PAGE_SIZE = 10;

const SubmissionPage = () => {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [modalCode, setModalCode] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    const fetchSubmissions = async () => {
      setIsLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('jwtToken');
        const params = new URLSearchParams({
          pageNumber,
          pageSize: PAGE_SIZE
        });

        const res = await fetch(`${API_BASE}/user/submissions?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) throw new Error('Failed to fetch submissions');

        const data = await res.json();
        const list = data.submissionDTOS || [];

        setSubmissions(list);
        setTotalPages(data.totalPages || 0);
        setTotalElements(data.totalElements || list.length);
      } catch (err) {
        setError('Failed to load submissions. Please try again.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSubmissions();
  }, [pageNumber]);

  const openModal = async (submission) => {
    setSelectedSubmission(submission);
    setModalCode('');
    setModalLoading(true);

    try {
      const token = localStorage.getItem('jwtToken');
      const res = await fetch(`${API_BASE}/user/submissions/${submission.submissionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const code = await res.text();
        setModalCode(code);
      }
    } catch (err) {
      setModalCode('Failed to load code.');
      console.error(err);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedSubmission(null);
    setModalCode('');
  };

  const formatTime = (isoString) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (accepted) => {
    return accepted ? (
      <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm font-medium">
        Passed
      </span>
    ) : (
      <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm font-medium">
        Failed
      </span>
    );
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

          <h1 className="text-3xl font-bold text-slate-900 mb-2">Submissions</h1>
          <p className="text-slate-600">
            View your coding problem submissions and results
            {!isLoading && (
              <span className="ml-2 bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full text-sm font-medium">
                {totalElements} total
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
                    Submission ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Problem Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Language
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-slate-200">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : submissions.length > 0 ? (
                  submissions.map((submission) => (
                    <tr key={submission.submissionId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                        {submission.submissionId}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                        {submission.problemName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {submission.language || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(submission.accepted)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {formatTime(submission.submissionTime)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => openModal(submission)}
                          className="text-orange-500 underline cursor-pointer hover:text-orange-600 transition-colors text-sm font-medium"
                        >
                          Code
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-10 text-center text-sm text-slate-500">
                      No submissions yet. Start solving problems!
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

      {selectedSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-lg max-w-3xl w-full shadow-lg max-h-[80vh] overflow-y-auto">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-1">
                {selectedSubmission.problemName}
              </h2>
              <div className="flex items-center gap-3">
                {getStatusBadge(selectedSubmission.accepted)}
                {selectedSubmission.language && (
                  <span className="text-sm text-slate-500">{selectedSubmission.language}</span>
                )}
                <span className="text-sm text-slate-500">
                  {formatTime(selectedSubmission.submissionTime)}
                </span>
              </div>
            </div>

            <div className="mb-4">
              <h3 className="text-lg font-semibold text-slate-900 mb-3">Submitted Code:</h3>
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

export default SubmissionPage;