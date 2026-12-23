import { IdCard, LogOut, MessageSquare, Newspaper, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { IdentityPage } from './components/IdentityPage.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import { ChatPage } from './pages/ChatPage.jsx';
import { LibraryPage } from './pages/LibraryPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NewsPage } from './pages/NewsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

const VALID_PATHS = new Set([
  '/',
  '/identity',
  '/news',
  '/chat',
  '/admin',
  '/login',
  '/register',
]);

const PROTECTED_PATHS = ['/', '/identity', '/news', '/chat', '/admin'];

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
    // تجاهل أخطاء التخزين
  }
  return { token: null, user: null };
}

// رابط تنقل موحّد بدلاً من تكرار نفس الشيفرة لكل صفحة
function NavLink({ to, currentPath, navigate, icon: Icon, children }) {
  const isActive = currentPath === to;

  return (
    <a
      href={to}
      aria-current={isActive ? 'page' : undefined}
      onClick={(e) => {
        e.preventDefault();
        navigate(to);
      }}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors ${
        isActive
          ? 'border-[#0f4c5c] text-[#0f4c5c]'
          : 'border-transparent text-slate-600 hover:text-slate-900'
      }`}
    >
      {Icon && <Icon className="h-4 w-4" />}
      <span>{children}</span>
    </a>
  );
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname)
  );
  const [auth, setAuth] = useState(getInitialAuth);
  const [chatAction, setChatAction] = useState(null);

  const isAuthenticated = Boolean(auth.token && auth.user);
  const isAdmin = auth.user?.role === 'admin';

  // replace: true تُستخدم في التحويل التلقائي حتى لا يعلق زر الرجوع
  const navigate = useCallback((to, { replace = false } = {}) => {
    const next = normalizePath(to);
    if (next !== window.location.pathname) {
      const method = replace ? 'replaceState' : 'pushState';
      window.history[method]({}, '', next);
    }
    setCurrentPath(next);
  }, []);

  // الانتقال إلى الدردشة عند ضغط أزرار بطاقة القريب
  const handleStartRelativeChat = useCallback(
    (targetUserId, actionType) => {
      setChatAction({ targetUserId, type: actionType });
      navigate('/chat');
    },
    [navigate]
  );

  // متابعة زرَّي الرجوع والتقدم في المتصفح
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // حماية المسارات
  useEffect(() => {
    if (!isAuthenticated && PROTECTED_PATHS.includes(currentPath)) {
      navigate('/login', { replace: true });
    } else if (
      isAuthenticated &&
      (currentPath === '/login' || currentPath === '/register')
    ) {
      navigate('/identity', { replace: true });
    } else if (isAuthenticated && !isAdmin && currentPath === '/admin') {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isAdmin, currentPath, navigate]);

  const handleAuthSuccess = useCallback(
    ({ token, user }) => {
      const nextAuth = { token, user };
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      } catch {
        // تبقى الجلسة في الذاكرة إن تعذر التخزين
      }
      setAuth(nextAuth);
      navigate('/identity');
    },
    [navigate]
  );

  // مسح الجلسة المحلية (مشترك بين الخروج وانتهاء الجلسة)
  const clearSession = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // تجاهل أخطاء التخزين
    }
    setAuth({ token: null, user: null });
    setChatAction(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  const handleLogout = async () => {
    const currentToken = auth.token;
    clearSession();

    if (currentToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // الجلسة المحلية مُسحت بالفعل
      }
    }
  };

  const renderPage = () => {
    if (!isAuthenticated) {
      return currentPath === '/register' ? (
        <RegisterPage onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />
      ) : (
        <LoginPage onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />
      );
    }

    switch (currentPath) {
      case '/identity':
        return (
          <IdentityPage
            token={auth.token}
            currentUser={auth.user}
            onUnauthorized={clearSession}
            onStartRelativeChat={handleStartRelativeChat}
          />
        );
      case '/news':
        return (
          <NewsPage
            token={auth.token}
            currentUser={auth.user}
            onUnauthorized={clearSession}
          />
        );
      case '/chat':
        return (
          <ChatPage
            token={auth.token}
            currentUser={auth.user}
            initialAction={chatAction}
            onClearInitialAction={() => setChatAction(null)}
            onUnauthorized={clearSession}
          />
        );
      case '/admin':
        if (isAdmin) {
          return <AdminDashboard token={auth.token} onUnauthorized={clearSession} />;
        }
      // غير الأدمن يرى المكتبة
      // falls through
      default:
        return <LibraryPage token={auth.token} onUnauthorized={clearSession} />;
    }
  };

  const linkProps = { currentPath, navigate };

  return (
    <div dir="rtl" className="min-h-screen bg-[#f6f7f9] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-5 sm:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate(isAuthenticated ? '/identity' : '/login');
            }}
            className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-slate-900"
          >
            الهوية والطوارئ
          </a>

          {isAuthenticated ? (
            <>
              <nav
                aria-label="التنقل بين الصفحات"
                className="flex min-w-0 items-center gap-5 overflow-x-auto"
              >
                <NavLink {...linkProps} to="/identity" icon={IdCard}>
                  بطاقة هويتي
                </NavLink>
                <NavLink {...linkProps} to="/">
                  المكتبة
                </NavLink>
                <NavLink {...linkProps} to="/news" icon={Newspaper}>
                  أخبار منطقتي
                </NavLink>
                <NavLink {...linkProps} to="/chat" icon={MessageSquare}>
                  المستخدمون والدردشة
                </NavLink>
                {isAdmin && (
                  <NavLink {...linkProps} to="/admin" icon={ShieldCheck}>
                    لوحة الأدمن
                  </NavLink>
                )}
              </nav>

              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden text-xs text-slate-500 sm:inline">
                  {auth.user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>خروج</span>
                </button>
              </div>
            </>
          ) : (
            <nav aria-label="روابط الحساب" className="flex items-center gap-6">
              <NavLink {...linkProps} to="/login">
                تسجيل الدخول
              </NavLink>
              <NavLink {...linkProps} to="/register">
                إنشاء حساب
              </NavLink>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-12">
        {renderPage()}
      </main>
    </div>
  );
}
