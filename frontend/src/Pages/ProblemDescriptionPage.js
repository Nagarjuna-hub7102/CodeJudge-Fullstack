import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Columns2, Maximize2, PanelLeftClose, PanelRightClose } from 'lucide-react';
import LeftPanel from '../Components/DescriptionPage/LeftPanel';
import RightPanel from '../Components/DescriptionPage/RightPanel';
//import Navbar from '../Components/Navbar';

const API_BASE = 'http://localhost:5000/api';

const ProblemDescriptionPage = () => {
  const { problemId } = useParams();

  const [description, setDescription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [panelMode, setPanelMode] = useState('both');
  const [leftWidth, setLeftWidth] = useState(50);
  const containerRef = useRef(null);

  useEffect(() => {
    const fetchProblemData = async () => {
      setIsLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_BASE}/public/problem/${problemId}/description`);
        if (!res.ok) throw new Error('Problem not found');

        const data = await res.json();
        setDescription(data);
      } catch (err) {
        setError('Failed to load problem. Please try again.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    if (problemId) fetchProblemData();
  }, [problemId]);

  const handleResizeStart = (event) => {
    event.preventDefault();

    const handleMouseMove = (moveEvent) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const nextWidth = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      const clampedWidth = Math.min(75, Math.max(25, nextWidth));

      setLeftWidth(clampedWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const showLeftPanel = panelMode === 'both' || panelMode === 'left';
  const showRightPanel = panelMode === 'both' || panelMode === 'right';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
       
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white">
        
        <div className="flex items-center justify-center h-96">
          <p className="text-red-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
     

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="mb-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setPanelMode('both')}
            title="Show both panels"
            className={`p-2 rounded border transition-colors ${
              panelMode === 'both'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Columns2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPanelMode('left')}
            title="Maximize problem description"
            className={`p-2 rounded border transition-colors ${
              panelMode === 'left'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <PanelRightClose className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPanelMode('right')}
            title="Maximize code editor"
            className={`p-2 rounded border transition-colors ${
              panelMode === 'right'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPanelMode('both');
              setLeftWidth(50);
            }}
            title="Reset layout"
            className="p-2 rounded border bg-white text-slate-600 border-slate-300 hover:bg-slate-50 transition-colors"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        <div
          ref={containerRef}
          className="flex flex-col md:flex-row gap-0 border border-slate-200 rounded-lg overflow-hidden bg-white"
        >
          {showLeftPanel && (
            <LeftPanel
  description={description}
  problemId={problemId}
  className="w-full"
  style={{
    width: panelMode === 'both' ? `${leftWidth}%` : '100%'
  }}
/>
          )}

          {panelMode === 'both' && (
            <div
              onMouseDown={handleResizeStart}
              className="hidden md:flex w-2 cursor-col-resize bg-slate-100 hover:bg-orange-200 transition-colors items-center justify-center"
              title="Drag to resize panels"
            >
              <div className="h-10 w-1 rounded-full bg-slate-300"></div>
            </div>
          )}

          {showRightPanel && (
            <RightPanel
              problemId={problemId}
              className="w-full"
              style={{
                width: panelMode === 'both' ? `${100 - leftWidth}%` : '100%'
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default ProblemDescriptionPage;