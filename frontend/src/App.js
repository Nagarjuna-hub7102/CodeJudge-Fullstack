import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './Components/MainLayout';
import LandingPage from './Pages/LandingPage';
import ProblemsPage from './Pages/ProblemPage';
import ProblemDescriptionPage from './Pages/ProblemDescriptionPage';
import SubmissionPage from './Pages/SubmissionPage';
import ProgressPage from './Pages/ProgressPage';
import LoginRegisterPage from './Pages/LoginRegisterPage';
import FavouritesPage from './Pages/FavouritesPage';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('jwtToken');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/problems" element={<ProblemsPage />} />
          <Route path="/problems/:problemId" element={<ProblemDescriptionPage />} />

          <Route
            path="/submissions"
            element={
              <ProtectedRoute>
                <SubmissionPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/progress"
            element={
              <ProtectedRoute>
                <ProgressPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/favourites"
            element={
              <ProtectedRoute>
                <FavouritesPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="/login" element={<LoginRegisterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;