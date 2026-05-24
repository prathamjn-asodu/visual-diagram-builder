import React, { useEffect, useState } from 'react';
import { signOut, onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getAllDiagrams, getUserDiagrams, type Diagram } from './diagramService';
import { useNavigate } from 'react-router-dom';
import { auth, db } from './firebase';
import './Dashboard.css';

const QUICK_ACTIONS = [
  { icon: '＋', label: 'New Diagram', description: 'Start from a blank canvas' },
];

const relativeTime = (date: Date): string => {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172800) return 'Yesterday';
  return `${Math.floor(diff / 86400)} days ago`;
};

const Dashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string>('');
  const [recentDiagrams, setRecentDiagrams] = useState<Diagram[]>([]);
  const [diagramsLoading, setDiagramsLoading] = useState(false);
  const [diagramsError, setDiagramsError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const snap = await getDoc(doc(db, 'users', currentUser.uid));
        const userRole = snap.exists() ? ((snap.data().role as string) ?? '') : '';
        if (snap.exists()) setRole(userRole);
        setDiagramsLoading(true);
        setDiagramsError(null);
        try {
          const diagrams = userRole.toLowerCase() === 'viewer'
            ? await getAllDiagrams()
            : await getUserDiagrams(currentUser.uid);
          setRecentDiagrams(diagrams);
        } catch (err) {
          setDiagramsError(err instanceof Error ? err.message : 'Failed to load diagrams.');
        } finally {
          setDiagramsLoading(false);
        }
      } else {
        setRole('');
        setRecentDiagrams([]);
      }
    });
    return unsubscribe;
  }, []);

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/login', { replace: true });
  };

  const displayName = user?.displayName ?? user?.email ?? 'User';
  const initials = displayName
    .split(' ')
    .map((n: string) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="dashboard-root">
      <header className="dashboard-header">
        <div className="dashboard-header-brand">
          <span className="dashboard-logo">◈</span>
          <span className="dashboard-brand-name">DiagramBuilder</span>
        </div>
        <div className="dashboard-header-user">
          <div className="dashboard-avatar">{initials}</div>
          <span className="dashboard-username">{displayName}</span>
          <button className="dashboard-signout-btn" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <h1 className="dashboard-welcome-title">Welcome back, {user?.displayName?.split(' ')[0] ?? 'there'} 👋</h1>
          <p className="dashboard-welcome-sub">Pick up where you left off or start something new.</p>
        </section>

        {role.toLowerCase() !== 'viewer' && (
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">Quick Actions</h2>
            <div className="dashboard-actions-grid">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  className="dashboard-action-card"
                  onClick={() => action.label === 'New Diagram' && navigate('/diagram/new')}
                >
                  <span className="dashboard-action-icon">{action.icon}</span>
                  <span className="dashboard-action-label">{action.label}</span>
                  <span className="dashboard-action-desc">{action.description}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="dashboard-section">
          <h2 className="dashboard-section-title">Recent Diagrams</h2>
          <div className="dashboard-diagrams-list">
            {diagramsLoading ? (
              <p className="dashboard-diagrams-empty">Loading…</p>
            ) : diagramsError ? (
              <p className="dashboard-diagrams-empty" style={{ color: 'red' }}>{diagramsError}</p>
            ) : recentDiagrams.length === 0 ? (
              <p className="dashboard-diagrams-empty">No diagrams yet. Create one to get started!</p>
            ) : (
              recentDiagrams.map((diagram) => (
                <div key={diagram.id} className="dashboard-diagram-row">
                  <div className="dashboard-diagram-thumb">◈</div>
                  <div className="dashboard-diagram-info">
                    <span className="dashboard-diagram-name">{diagram.name}</span>
                    <span className="dashboard-diagram-meta">
                      {diagram.nodes.length} nodes · Updated {relativeTime(diagram.updatedAt.toDate())}
                    </span>
                  </div>
                  <button
                    className="dashboard-diagram-open"
                    onClick={() => navigate(`/diagram/${diagram.id}`)}
                  >
                    Open →
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
