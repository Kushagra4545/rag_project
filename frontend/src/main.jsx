import { useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { useSession } from './hooks/useSession.js';
import { AuthPage } from './pages/AuthPage.jsx';
import { Workspace } from './pages/Workspace.jsx';
import './style.css';

function App() {
  const [token, setToken] = useSession();
  const signOut = useCallback(() => setToken(null), [setToken]);
  return token
    ? <Workspace key={token} token={token} onSignOut={signOut} />
    : <AuthPage onSignIn={setToken} />;
}

createRoot(document.getElementById('root')).render(<App />);
