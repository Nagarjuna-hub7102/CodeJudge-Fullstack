import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
//import Navbar from '../Components/Navbar';
import FilterBar from '../Components/ProblemPage/FilterBar';
import ProblemsTable from '../Components/ProblemPage/ProblemsTable';
import Pagination from '../Components/Pagination';
import { fetchWithAuth, fetchPublic } from '../utils/Api';

const PAGE_SIZE = 10;

const ProblemsPage = () => {
  const location = useLocation();

  // Problems data
  const [problems, setProblems] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Categories for FilterBar
  const [categories, setCategories] = useState([]);

  // Filter + sort + pagination state
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('problemId');
  const [sortOrder, setSortOrder] = useState('asc');
  const [pageNumber, setPageNumber] = useState(0);

  // Favourites
  const [favouriteIds, setFavouriteIds] = useState(new Set());
  const isLoggedIn = !!localStorage.getItem('jwtToken');

  // Fetch categories once on mount
  useEffect(() => {
    fetchPublic('/public/categories')
      .then(res => res.json())
      .then(data => setCategories(data.content || []))
      .catch(err => console.error('Failed to fetch categories', err));
  }, []);

  // FIXED: Fetch favourites every time user visits this page
  // Previously depended only on isLoggedIn — so navigating back to page
  // didn't re-fetch, leaving hearts empty
  // Now depends on location.pathname so it re-fetches on every visit
  useEffect(() => {
    if (!isLoggedIn) {
      setFavouriteIds(new Set());
      return;
    }
    const fetchFavourites = async () => {
      const res = await fetchWithAuth('/user/favourites?pageSize=1000');
      if (!res) return;
      if (res.ok) {
        const data = await res.json();
        const ids = new Set((data.problemDTOS || []).map(p => p.problemId));
        setFavouriteIds(ids);
      }
    };
    fetchFavourites();
  }, [location.pathname, isLoggedIn]);

  // Reset to page 0 whenever filters or sort changes
  useEffect(() => {
    setPageNumber(0);
  }, [selectedCategory, selectedDifficulty, searchQuery, sortBy, sortOrder]);

  // Fetch problems from backend with filters + pagination + sort
  const fetchProblems = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.append('categoryId', selectedCategory.categoryId);
      if (selectedDifficulty) params.append('difficulty', selectedDifficulty.toUpperCase());
      params.append('pageNumber', pageNumber);
      params.append('pageSize', PAGE_SIZE);
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);

      const res = await fetchPublic(`/public/problem?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch problems');
      const data = await res.json();
      setProblems(data.problemDTOS || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError('Failed to load problems. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, selectedDifficulty, pageNumber, sortBy, sortOrder]);

  // FIXED: Search was broken because backend returns HttpStatus.FOUND (302)
  // for keyword search endpoint — res.ok was false for 302 in some cases
  // Fix: read response text and parse JSON manually regardless of status
  useEffect(() => {
    if (searchQuery.trim()) {
      const searchProblems = async () => {
        setIsLoading(true);
        try {
          const res = await fetchPublic(
            `/public/problem/keyword/${encodeURIComponent(searchQuery.trim())}?pageNumber=${pageNumber}&pageSize=${PAGE_SIZE}`
          );
          const text = await res.text();
          try {
            const data = JSON.parse(text);
            setProblems(data.problemDTOS || []);
            setTotalPages(data.totalPages || 0);
            setTotalElements(data.totalElements || 0);
          } catch {
            setProblems([]);
            setTotalPages(0);
            setTotalElements(0);
          }
        } catch (err) {
          console.error('Search failed', err);
          setProblems([]);
        } finally {
          setIsLoading(false);
        }
      };
      // Debounce 400ms — don't call API on every keystroke
      const timer = setTimeout(searchProblems, 400);
      return () => clearTimeout(timer);
    } else {
      fetchProblems();
    }
  }, [searchQuery, pageNumber, fetchProblems]);

  // Toggle favourite with optimistic UI update
  const handleToggleFavourite = async (problemId) => {
    if (!isLoggedIn) {
      alert('Please sign in to add favourites');
      return;
    }
    // Update UI immediately — don't wait for API
    setFavouriteIds(prev => {
      const next = new Set(prev);
      next.has(problemId) ? next.delete(problemId) : next.add(problemId);
      return next;
    });
    // Call API in background
    const res = await fetchWithAuth(`/user/toggle/${problemId}`, { method: 'POST' });
    if (!res) {
      // 401 — revert optimistic update
      setFavouriteIds(prev => {
        const next = new Set(prev);
        next.has(problemId) ? next.delete(problemId) : next.add(problemId);
        return next;
      });
    }
  };

  // Sort button click — toggle direction if same field, else switch field
  const handleSortChange = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
   
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Coding Problems</h1>
          <p className="text-gray-600 mt-1">
            Practice your coding skills with these challenges
          </p>
        </div>

        <FilterBar
          categories={categories}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedDifficulty={selectedDifficulty}
          setSelectedDifficulty={setSelectedDifficulty}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />

        <div className="mb-4 flex justify-between items-center">
          <div className="text-sm text-gray-600">
            {isLoading
              ? 'Loading...'
              : `Showing ${problems.length} of ${totalElements} problems`
            }
          </div>

          {/* FIXED: Replaced Newest/Most Solved (not implemented) with
              actual sortBy buttons wired to backend sort params */}
          <div className="flex gap-2">
            <button
              onClick={() => handleSortChange('problemName')}
              className={`px-3 py-1 text-sm rounded border transition-colors ${
                sortBy === 'problemName'
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-white border-gray-300 hover:bg-gray-50'
              }`}
            >
              Name {sortBy === 'problemName' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
            <button
              onClick={() => handleSortChange('difficulty')}
              className={`px-3 py-1 text-sm rounded border transition-colors ${
                sortBy === 'difficulty'
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-white border-gray-300 hover:bg-gray-50'
              }`}
            >
              Difficulty {sortBy === 'difficulty' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
            {error}
          </div>
        )}

        <ProblemsTable
          problems={problems}
          isLoading={isLoading}
          favouriteIds={favouriteIds}
          onToggleFavourite={handleToggleFavourite}
          isLoggedIn={isLoggedIn}
        />

        {/* Pagination */}
        <Pagination
          pageNumber={pageNumber}
          totalPages={totalPages}
          onPageChange={setPageNumber}
        />
      </main>
    </div>
  );
};

export default ProblemsPage;
