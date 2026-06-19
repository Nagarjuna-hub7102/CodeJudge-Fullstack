import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, X } from 'lucide-react';
import Editor from '@monaco-editor/react';

const API_BASE = 'http://localhost:5000/api';

const LANGUAGES = [
  { label: 'Java', value: 'java' },
  { label: 'Python', value: 'python' },
  { label: 'C++', value: 'cpp' },
  { label: 'C', value: 'c' },
  { label: 'JavaScript', value: 'javascript' },
];

const DEFAULT_CODE = {
  java: `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}`,
  python: `import sys\ninput = sys.stdin.readline\n\n# Write your solution here`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}`,
  c: `#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    return 0;\n}`,
  javascript: `const lines = require('fs').readFileSync('/dev/stdin','utf8').split('\\n');\n// Write your solution here`,
};

const RightPanel = ({ problemId, className = '', style }) => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState('java');
  const [code, setCode] = useState(DEFAULT_CODE['java']);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginAction, setLoginAction] = useState('run');

  const [runResults, setRunResults] = useState([]);
  const [submitResult, setSubmitResult] = useState(null);

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    setLanguage(lang);
    setCode(DEFAULT_CODE[lang]);
    setRunResults([]);
    setSubmitResult(null);
  };

  const getAuthHeader = () => {
    const token = localStorage.getItem('jwtToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const requireLogin = (action) => {
    const token = localStorage.getItem('jwtToken');

    if (token) return true;

    setLoginAction(action);
    setLoginModalOpen(true);
    return false;
  };

  const goToLogin = () => {
    setLoginModalOpen(false);
    navigate('/login');
  };

  const handleRunCode = async () => {
    if (!requireLogin('run')) return;

    setIsRunning(true);
    setRunResults([]);
    setSubmitResult(null);

    try {
      const res = await fetch(`${API_BASE}/user/code/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({
          code,
          language,
          problemId: Number(problemId)
        })
      });

      if (!res.ok) throw new Error('Failed to run code');

      const data = await res.json();
      setRunResults(data);
    } catch (err) {
      setRunResults([{
        input: '',
        expectedOutput: '',
        actualOutput: null,
        status: 'Error',
        error: 'Failed to connect to server. Please try again.',
        isCorrect: false
      }]);
      console.error(err);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!requireLogin('submit')) return;

    setIsSubmitting(true);
    setRunResults([]);
    setSubmitResult(null);

    try {
      const res = await fetch(`${API_BASE}/user/code/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({
          code,
          language,
          problemId: Number(problemId)
        })
      });

      if (!res.ok) throw new Error('Failed to submit code');

      const data = await res.json();
      setSubmitResult(data);
    } catch (err) {
      setSubmitResult({
        success: false,
        message: 'Failed to connect to server. Please try again.',
        failedInput: null,
        expectedOutput: null,
        actualOutput: null
      });
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${className} space-y-4 overflow-y-auto max-h-[80vh] p-5`} style={style}>
      <div>
        <label className="block text-slate-800 font-medium mb-2">Language</label>
        <select
          value={language}
          onChange={handleLanguageChange}
          className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
        >
          {LANGUAGES.map(lang => (
            <option key={lang.value} value={lang.value}>{lang.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-slate-800 font-medium mb-2">Your Code</label>
          <div className="h-80 overflow-hidden rounded border border-slate-300">
            <Editor
              height="100%"
              language={language === 'java' ? 'java' : language}
              value={code}
              onChange={(value) => setCode(value || '')}
              theme="vs-light"
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: 'Consolas, Monaco, monospace',
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: 'on'
              }}
            />
          </div>
      </div>

      <div className="flex gap-4 pt-2">
        <button
          onClick={handleRunCode}
          disabled={isRunning || isSubmitting}
          className="bg-slate-600 text-white px-6 py-2 rounded hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {isRunning ? 'Running...' : 'Run Code'}
        </button>

        <button
          onClick={handleSubmit}
          disabled={isRunning || isSubmitting}
          className="bg-orange-500 text-white px-6 py-2 rounded hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {isSubmitting ? 'Submitting...' : 'Submit'}
        </button>
      </div>

      {runResults.length > 0 && (
        <div>
          <label className="block text-slate-800 font-medium mb-2">
            Test Results ({runResults.filter(r => r.isCorrect).length}/{runResults.length} passed)
          </label>

          <div className="space-y-3">
            {runResults.map((result, index) => (
              <div
                key={index}
                className={`p-3 rounded border ${
                  result.isCorrect
                    ? 'bg-green-50 border-green-200'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">
                    Test Case {index + 1}
                  </span>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    result.isCorrect
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {result.isCorrect ? 'Passed' : 'Failed'}
                  </span>
                </div>

                <div className="font-mono text-xs space-y-1">
                  <div><span className="text-slate-500">Input:</span> {result.input}</div>
                  <div><span className="text-slate-500">Expected:</span> {result.expectedOutput}</div>
                  <div><span className="text-slate-500">Got:</span> {result.actualOutput || 'null'}</div>
                  {result.error && (
                    <div className="text-red-600 mt-1">
                      <span className="text-slate-500">Error:</span> {result.error}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {submitResult && (
        <div className={`p-4 rounded border ${
          submitResult.success
            ? 'bg-green-50 border-green-200'
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-lg font-bold ${
              submitResult.success ? 'text-green-700' : 'text-red-700'
            }`}>
              {submitResult.message}
            </span>
          </div>

          {!submitResult.success && submitResult.failedInput && (
            <div className="font-mono text-xs space-y-1 mt-2">
              <div><span className="text-slate-500">Failed on input:</span> {submitResult.failedInput}</div>
              <div><span className="text-slate-500">Expected:</span> {submitResult.expectedOutput}</div>
              <div><span className="text-slate-500">Got:</span> {submitResult.actualOutput}</div>
            </div>
          )}
        </div>
      )}

      {loginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Sign in required
              </h2>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-5 py-4">
              <p className="text-sm leading-6 text-slate-600">
                You need to sign in before you can {loginAction} code for this problem.
                Your current code will stay on this page until you navigate away.
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={goToLogin}
                className="inline-flex items-center gap-2 rounded bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RightPanel;