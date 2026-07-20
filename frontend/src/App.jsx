import { useState, useEffect } from 'react';
import AuthPage from './pages/AuthPage';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import PatientEditor from './pages/PatientEditor';
import MemoryGame from './pages/MemoryGame';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [currentHash, setCurrentHash] = useState(window.location.hash || '#/');

  // Subscribe to hash changes for single page routing
  useEffect(() => {
    const handleHash = () => {
      setCurrentHash(window.location.hash || '#/');
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const navigateTo = (hash) => {
    // Standardize leading slash and clean format
    const targetHash = hash.startsWith('#') ? hash : `#${hash}`;
    window.location.hash = targetHash;
    setCurrentHash(targetHash);
  };

  const handleLoginSuccess = (loggedInUser) => {
    setToken(localStorage.getItem('token') || '');
    setUser(loggedInUser);

    // Redirect based on role
    if (loggedInUser.role === 'doctor') {
      navigateTo('/doctor');
    } else {
      navigateTo('/');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    navigateTo('/auth');
  };

  // Auth Guard redirects
  useEffect(() => {
    if (!token || !user) {
      if (currentHash !== '#/auth') {
        navigateTo('/auth');
      }
      return;
    }

    // Role specific index redirects
    if (currentHash === '#/auth' || currentHash === '#/') {
      if (user.role === 'doctor') {
        navigateTo('/doctor');
      } else {
        navigateTo('/');
      }
    }
  }, [token, user, currentHash]);

  // Loading page helper
  if (token && !user) {
    return (
      <div className="flex-center" style={{ minHeight: '100vh', flexDirection: 'column' }}>
        <p>Verifying session context...</p>
      </div>
    );
  }

  // Router dispatcher
  const renderRoute = () => {
    // 1. Unauthenticated view
    if (!token || !user) {
      return <AuthPage onLoginSuccess={handleLoginSuccess} />;
    }

    // 2. Doctor routes
    if (user.role === 'doctor') {
      if (currentHash === '#/doctor') {
        return <DoctorDashboard user={user} onLogout={handleLogout} navigateTo={navigateTo} />;
      }

      if (currentHash.startsWith('#/doctor/patients/')) {
        // Extract patient id
        const patientId = currentHash.replace('#/doctor/patients/', '');
        if (patientId) {
          return <PatientEditor patientId={patientId} onBack={() => navigateTo('/doctor')} />;
        }
      }

      if (currentHash === '#/game') {
        return <MemoryGame onBackClick={() => navigateTo('/doctor')} />;
      }

      // Default fallback
      return <DoctorDashboard user={user} onLogout={handleLogout} navigateTo={navigateTo} />;
    }

    // 3. Patient routes
    if (user.role === 'patient') {
      if (currentHash === '#/' || currentHash === '#/patient') {
        return <PatientDashboard user={user} onLogout={handleLogout} navigateTo={navigateTo} />;
      }

      if (currentHash === '#/game') {
        return <MemoryGame onBackClick={() => navigateTo('/')} />;
      }

      // Default fallback
      return <PatientDashboard user={user} onLogout={handleLogout} navigateTo={navigateTo} />;
    }

    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  };

  return (
    <div className="app-container">
      <main className="main-content">
        {renderRoute()}
      </main>
    </div>
  );
}

export default App;
