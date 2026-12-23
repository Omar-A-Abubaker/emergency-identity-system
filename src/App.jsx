
import { IdCard, LogOut, Newspaper, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { IdentityPage } from './components/IdentityPage.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import { LibraryPage } from './pages/LibraryPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NewsPage } from './pages/NewsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

const VALID_PATHS = new Set([
  '/',
  '/identity',
  '/news',
  '/admin',
  '/login',
  '/register',
]);

const AUTH_STORAGE_KEY = 'counter_app_auth';

function normalizePath(pathname) {
  return VALID_PATHS.has(pathname) ? pathname : '/';
}

function getInitialAuth() {
  try {
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (parsed?.token && parsed?.user) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }

  return { token: null, user: null };
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname)
  );

  const [auth, setAuth] = useState(getInitialAuth);

  const navigate = useCallback((to) => {
    const next = normalizePath(to);

    if (next !== window.location.pathname) {
      window.history.pushState({}, '', next);
    }

    setCurrentPath(next);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const isAuthenticated = Boolean(auth.token && auth.user);
  const isAdmin = auth.user?.role === 'admin';

  useEffect(() => {
    if (
      !isAuthenticated &&
      ['/', '/identity', '/news', '/admin'].includes(currentPath)
    ) {
      navigate('/login');
    } else if (
      isAuthenticated &&
      (currentPath === '/login' || currentPath === '/register')
    ) {
      navigate('/identity');
    } else if (
      isAuthenticated &&
      !isAdmin &&
      currentPath === '/admin'
    ) {
      navigate('/');
    }
  }, [isAuthenticated, isAdmin, currentPath, navigate]);

  const handleAuthSuccess = useCallback(
    ({ token, user }) => {
      const nextAuth = { token, user };

      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify(nextAuth)
      );

      setAuth(nextAuth);
      navigate('/identity');
    },
    [navigate]
  );

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);

    setAuth({
      token: null,
      user: null,
    });

    navigate('/login');
  }, [navigate]);

  const handleLogout = async () => {
    const currentToken = auth.token;

    localStorage.removeItem(AUTH_STORAGE_KEY);

    setAuth({
      token: null,
      user: null,
    });

    navigate('/login');

    if (currentToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${currentToken}`,
          },
        });
      } catch {
        // Local session is already cleared
      }
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f6f7f9] text-slate-900"
    >
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-5 sm:px-8">

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate(isAuthenticated ? '/identity' : '/login');
            }}
            className="whitespace-nowrap shrink-0 text-base font-bold tracking-tight text-slate-900"
          >
            الهوية والطوارئ
          </a>

          {isAuthenticated ? (
            <>
              <nav
                aria-label="التنقل بين الصفحات"
                className="flex items-center gap-5 overflow-x-auto"
              >

                {/* Identity */}
                <a
                  href="/identity"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/identity');
                  }}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    currentPath === '/identity'
                      ? 'border-[#0f4c5c] text-[#0f4c5c]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <IdCard className="h-4 w-4" />
                  <span>بطاقة هويتي</span>
                </a>

                {/* Library */}
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/');
                  }}
                  className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    currentPath === '/'
                      ? 'border-[#0f4c5c] text-[#0f4c5c]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  المكتبة
                </a>

                {/* News */}
                <a
                  href="/news"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/news');
                  }}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    currentPath === '/news'
                      ? 'border-[#0f4c5c] text-[#0f4c5c]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Newspaper className="h-4 w-4" />
                  <span>أخبار منطقتي</span>
                </a>

                {/* Admin */}
                {isAdmin && (
                  <a
                    href="/admin"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/admin');
                    }}
                    className={`inline-flex items-center gap-1.5 border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      currentPath === '/admin'
                        ? 'border-[#0f4c5c] text-[#0f4c5c]'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>لوحة الأدمن</span>
                  </a>
                )}

              </nav>

              {/* User and Logout */}
              <div className="flex items-center gap-3">

                <span className="hidden text-xs text-slate-500 sm:inline">
                  {auth.user.name}
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>خروج</span>
                </button>

              </div>
            </>
          ) : (
            <nav
              aria-label="روابط الحساب"
              className="flex items-center gap-6"
            >

              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/login');
                }}
                className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 ${
                  currentPath === '/login'
                    ? 'border-[#0f4c5c] text-[#0f4c5c]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                تسجيل الدخول
              </a>

              <a
                href="/register"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/register');
                }}
                className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 ${
                  currentPath === '/register'
                    ? 'border-[#0f4c5c] text-[#0f4c5c]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                إنشاء حساب
              </a>

            </nav>
          )}

        </div>
      </header>

        {/* Main Content */}
      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-12">

        {!isAuthenticated ? (

          currentPath === '/register' ? (

            <RegisterPage
              onAuthSuccess={handleAuthSuccess}
              onNavigate={navigate}
            />

          ) : (

            <LoginPage
              onAuthSuccess={handleAuthSuccess}
              onNavigate={navigate}
            />

          )

        ) : currentPath === '/identity' ? (

          <IdentityPage token={auth.token} onUnauthorized={handleUnauthorized} />


        ) : currentPath === '/admin' && isAdmin ? (

          <AdminDashboard
            token={auth.token}
            onUnauthorized={handleUnauthorized}
          />

        ) : currentPath === '/news' ? (

          <NewsPage
            token={auth.token}
            currentUser={auth.user}
            onUnauthorized={handleUnauthorized}
          />

        ) : (

          <LibraryPage
            token={auth.token}
            onUnauthorized={handleUnauthorized}
          />

        )}

      </main>
    </div>
  );
}
