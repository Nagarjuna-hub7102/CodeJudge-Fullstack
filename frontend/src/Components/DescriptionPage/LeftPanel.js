import React, { useEffect, useState } from 'react';
import Pagination from '../Pagination';

const API_BASE = 'http://localhost:5000/api';
const PAGE_SIZE = 10;

const LeftPanel = ({ description, problemId, className = '', style }) => {
  const [activeTab, setActiveTab] = useState('description');
  const [submissions, setSubmissions] = useState([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [submissionsError, setSubmissionsError] = useState('');

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [modalCode, setModalCode] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (activeTab !== 'submissions' || !problemId) return;

    const fetchProblemSubmissions = async () => {
      setSubmissionsLoading(true);
      setSubmissionsError('');

      try {
        const params = new URLSearchParams({
          pageNumber,
          pageSize: PAGE_SIZE,
          sortBy: 'submissionTime',
          sortOrder: 'desc'
        });

        const res = await fetch(
          `${API_BASE}/public/problem/${problemId}/submissions?${params.toString()}`
        );

        if (!res.ok) throw new Error('Failed to fetch submissions');

        const data = await res.json();
        const list = data.submissionDTOS || [];

        setSubmissions(list);
        setTotalPages(data.totalPages || 0);
        setTotalElements(data.totalElements || list.length);
      } catch (err) {
        setSubmissionsError('Failed to load submissions. Please try again.');
        console.error(err);
      } finally {
        setSubmissionsLoading(false);
      }
    };

    fetchProblemSubmissions();
  }, [activeTab, problemId, pageNumber]);

  if (!description) return null;

  const difficultyClass = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatConstraints = (constraints) => {
    if (!constraints) return [];

    return constraints
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);
  };

  const formatInputFormat = (inputFormat) => {
    if (!inputFormat) return [];

    return inputFormat
      .split('.')
      .map(item => item.trim())
      .filter(Boolean)
      .map(item => `${item}.`);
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

  const openCodeModal = async (submission) => {
    const token = localStorage.getItem('jwtToken');

    setSelectedSubmission(submission);
    setModalCode('');
    setModalError('');

    if (!token) {
      setModalError('Please sign in to view submitted code.');
      return;
    }

    setModalLoading(true);

    try {
      const res = await fetch(`${API_BASE}/user/submissions/${submission.submissionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Failed to load code');

      const code = await res.text();
      setModalCode(code);
    } catch (err) {
      setModalError('Failed to load submitted code. Please try again.');
      console.error(err);
    } finally {
      setModalLoading(false);
    }
  };

  const closeCodeModal = () => {
    setSelectedSubmission(null);
    setModalCode('');
    setModalError('');
  };

  const constraintsList = formatConstraints(description.constraints);
  const inputFormatList = formatInputFormat(description.inputFormat || description.inputformat);

  return (
    <div className={`${className} overflow-y-auto max-h-[80vh] p-5`} style={style}>
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200 mb-6">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'description'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Description
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'submissions'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Submissions
          </button>
        </div>
      </div>

      {activeTab === 'description' && (
        <div className="space-y-6">
          <div>
            <div className="text-orange-500 text-sm font-medium mb-1">
              {description.category?.categoryName}
            </div>

            <h1 className="text-2xl font-semibold text-slate-800 mb-2">
              {description.problemName}
            </h1>

            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${difficultyClass(description.difficulty)}`}>
              {description.difficulty}
            </span>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-3">Description</h2>
            <p className="text-slate-700 leading-relaxed">
              {description.problemStatement}
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-3">Constraints</h2>

            <div className="bg-slate-50 p-3 rounded border">
              {constraintsList.length > 0 ? (
                <ul className="list-disc list-inside space-y-2">
                  {constraintsList.map((constraint, index) => (
                    <li
                      key={`${constraint}-${index}`}
                      className="text-slate-700 font-mono text-sm leading-relaxed"
                    >
                      {constraint}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-700 font-mono text-sm">
                  No constraints provided.
                </p>
              )}
            </div>
          </div>

          {inputFormatList.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-800 mb-3">Input Format</h2>

              <div className="bg-slate-50 p-3 rounded border">
                <ul className="list-disc list-inside space-y-2">
                  {inputFormatList.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="text-slate-700 font-mono text-sm leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-3">Example</h2>

            <div className="bg-slate-50 p-4 rounded border">
              <div className="space-y-2 text-sm">
                <div>
                    <span className="font-medium text-slate-700 block mb-2">
                      Input:
                    </span>

                    <pre className="font-mono bg-white px-3 py-2 rounded border text-sm whitespace-pre-wrap overflow-x-auto">
                      {description.sampleInput}
                    </pre>
                  </div>

                <div>
                    <span className="font-medium text-slate-700 block mb-2">
                      Output:
                    </span>

                    <pre className="font-mono bg-white px-3 py-2 rounded border text-sm whitespace-pre-wrap overflow-x-auto">
                      {description.sampleOutput}
                    </pre>
                  </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'submissions' && (
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-800">
              Problem Submissions
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              {submissionsLoading
                ? 'Loading submissions...'
                : `${totalElements} submissions for this problem`}
            </p>
          </div>

          {submissionsError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
              {submissionsError}
            </div>
          )}

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      Language
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      Time
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white divide-y divide-slate-200">
                  {submissionsLoading ? (
                    Array.from({ length: 4 }).map((_, rowIndex) => (
                      <tr key={rowIndex}>
                        {Array.from({ length: 5 }).map((_, colIndex) => (
                          <td key={colIndex} className="px-4 py-4">
                            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : submissions.length > 0 ? (
                    submissions.map((submission) => (
                      <tr key={submission.submissionId} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-sm font-medium text-slate-900">
                          {submission.username || 'Unknown'}
                        </td>

                        <td className="px-4 py-3 text-sm text-slate-600">
                          {submission.language || '-'}
                        </td>

                        <td className="px-4 py-3 text-sm">
                          {submission.accepted ? (
                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                              Accepted
                            </span>
                          ) : (
                            <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-medium">
                              Failed
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-sm text-slate-500 whitespace-nowrap">
                          {formatTime(submission.submissionTime)}
                        </td>

                        <td className="px-4 py-3 text-sm">
                          <button
                            type="button"
                            onClick={() => openCodeModal(submission)}
                            className="text-orange-500 underline hover:text-orange-600 font-medium"
                          >
                            Code
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-sm text-slate-500">
                        No submissions yet for this problem.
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
      )}

      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-xl font-semibold text-slate-900">
                Submitted Code
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {selectedSubmission.username || 'Unknown'} - {selectedSubmission.language || '-'}
              </p>
            </div>

            <div className="p-5">
              {modalLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                </div>
              ) : modalError ? (
                <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {modalError}
                </div>
              ) : (
                <pre className="font-mono text-sm bg-slate-100 p-4 rounded overflow-x-auto border">
                  <code className="text-slate-800">{modalCode}</code>
                </pre>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                onClick={closeCodeModal}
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

export default LeftPanel;