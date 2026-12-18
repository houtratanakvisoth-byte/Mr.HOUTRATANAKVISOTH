import { admin, auth, blogApi } from './cloud';
import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { BlogView } from './components/BlogView';
import { CVView } from './components/CVView';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { PostDetailView } from './components/PostDetailView';
import { AdminLoginView } from './components/AdminLoginView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';
import {
  initialProfile,
  initialCategories,
  initialPosts,
  initialCVData,
} from './data/portfolioData';
import { AppRoute, AuthUser, NavTab, Post, Profile, CVData } from './types';

function parseRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '');

  const matchRoute = (segment: string): AppRoute | null => {
    const clean = segment.toLowerCase();
    if (clean === 'admin/login') return 'admin-login';
    if (clean === 'admin' || clean.startsWith('admin/')) return 'admin';
    if (clean === 'home' || clean === '') return 'home';
    if (clean === 'blog' || clean === 'cv' || clean === 'about' || clean === 'contact') {
      return clean as NavTab;
    }
    return null;
  };

  if (pathname !== '/') {
    const pathMatch = matchRoute(pathname.slice(1));
    if (pathMatch) return pathMatch;
  }

  if (hash) {
    const hashMatch = matchRoute(hash);
    if (hashMatch) return hashMatch;
  }

  return 'home';
}

function routeToPath(route: AppRoute): string {
  switch (route) {
    case 'home':
      return '/';
    case 'admin-login':
      return '/admin/login';
    case 'admin':
      return '/admin';
    default:
      return `/${route}`;
  }
}

export default function App() {
  // Theme state (UI preference only)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('portfolio_theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Public portfolio state hydrated from server
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [cvData, setCvData] = useState<CVData>(initialCVData);
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [categories, setCategories] = useState<string[]>(initialCategories);

  // Only expose the dashboard after checking the active Supabase identity.
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  // Route & Filter states
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTag, setSelectedTag] = useState('');

  const isAdmin = Boolean(authToken && authUser?.role === 'admin');
  const isAdminRoute = currentRoute === 'admin' || currentRoute === 'admin-login';
  const currentTab: NavTab = isAdminRoute ? 'home' : (currentRoute as NavTab);

  // Fetch persisted portfolio content from backend on initial mount
  useEffect(() => {
    let cancelled = false;
    blogApi('/api/portfolio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          if (data.profile) setProfile(data.profile);
          if (data.cvData) setCvData(data.cvData);
          if (Array.isArray(data.posts)) setPosts(data.posts);
          if (Array.isArray(data.categories)) setCategories(data.categories);
        }
      })
      .catch(() => {
        // Fallback to bundled initial data cleanly
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply dark mode class to html document
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('portfolio_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('portfolio_theme', 'light');
    }
  }, [darkMode]);

  // Sync browser Back/Forward & direct hash navigation
  useEffect(() => {
    const syncFromBrowser = () => {
      setActivePost(null);
      setCurrentRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', syncFromBrowser);
    window.addEventListener('hashchange', syncFromBrowser);
    return () => {
      window.removeEventListener('popstate', syncFromBrowser);
      window.removeEventListener('hashchange', syncFromBrowser);
    };
  }, []);

  const navigateTo = useCallback((route: AppRoute, replace = false) => {
    setActivePost(null);
    setCurrentRoute(route);
    const targetPath = import.meta.env.BASE_URL + '#' + routeToPath(route);
    if (window.location.pathname + window.location.hash !== targetPath) {
      if (replace) {
        window.history.replaceState({}, '', targetPath);
      } else {
        window.history.pushState({}, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTab = useCallback(
    (tab: NavTab) => {
      navigateTo(tab);
    },
    [navigateTo]
  );

  const handleSelectAdmin = useCallback(() => {
    navigateTo(isAdmin ? 'admin' : 'admin-login');
  }, [isAdmin, navigateTo]);

  const [loginError, setLoginError] = useState('');
  useEffect(() => {
    let generation = 0;
    const { data } = auth.onAuthStateChange((event, session) => {
      const current = ++generation;
      if (!session) {
        setAuthUser(null);
        setAuthToken(null);
        setAuthChecking(false);
        return;
      }
      if (event !== 'TOKEN_REFRESHED') setAuthChecking(true);
      // Run network checks outside the Auth client lock.
      setTimeout(async () => {
        if (current !== generation) return;
        try {
          const user = await admin(session.access_token);
          if (current !== generation) return;
          setAuthToken(session.access_token);
          setAuthUser({ username: user.username, role: 'admin' });
          setLoginError('');
          if (sessionStorage.getItem('cv-google-login')) {
            sessionStorage.removeItem('cv-google-login');
            navigateTo('admin', true);
          }
        } catch {
          if (current !== generation) return;
          setAuthToken(null);
          setAuthUser(null);
          setLoginError('Could not verify owner access. Check your connection and sign in with the owner account.');
          sessionStorage.removeItem('cv-google-login');
          navigateTo('admin-login', true);
          await auth.signOut({ scope: 'local' });
        } finally {
          if (current === generation) setAuthChecking(false);
        }
      }, 0);
    });
    return () => { generation++; data.subscription.unsubscribe(); };
  }, [navigateTo]);

  const handleLogout = useCallback(async () => {
    setAuthToken(null);
    setAuthUser(null);
    navigateTo('home', true);
    const { error } = await auth.signOut({ scope: 'local' });
    if (error) {
      setLoginError('Sign-out could not finish. Reconnect and try again.');
      navigateTo('admin-login', true);
    }
  }, [navigateTo]);

  const handlePortfolioUpdated = useCallback(
    (update: { profile?: Profile; posts?: Post[]; categories?: string[] }) => {
      if (update.profile) setProfile(update.profile);
      if (update.posts) setPosts(update.posts);
      if (update.categories) setCategories(update.categories);
    },
    []
  );

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    navigateTo('blog');
  };

  const handleSelectTag = (tag: string) => {
    setSelectedTag(tag);
    navigateTo('blog');
  };

  const handleSelectPost = (post: Post) => {
    setActivePost(post);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isCVTab = currentRoute === 'cv' && !activePost;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-slate-900 dark:bg-[#0E0E12] dark:text-slate-100 transition-colors duration-150">
      {/* Navigation header with admin sign-in */}
      <Header
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        profile={profile}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isAdmin={isAdmin}
        isAdminRoute={isAdminRoute}
        onSelectAdmin={handleSelectAdmin}
      />

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {currentRoute === 'admin-login' ? (
          <AdminLoginView
            authUser={authUser}
            authToken={authToken}
            loginError={loginError} checking={authChecking}
            onNavigateAdmin={() => navigateTo('admin', true)}
            onReturnHome={() => navigateTo('home', true)}
          />
        ) : currentRoute === 'admin' ? (
          <ProtectedAdminRoute
            authUser={authUser}
            authToken={authToken}
            authChecking={authChecking}
            onRedirectLogin={() => navigateTo('admin-login', true)}
            onReturnHome={() => navigateTo('home', true)}
          >
            {authUser && authToken && (
              <div className="max-w-5xl mx-auto">
                <AdminDashboardView
                  authUser={authUser}
                  authToken={authToken}
                  profile={profile}
                  posts={posts}
                  categories={categories}
                  onPortfolioUpdated={handlePortfolioUpdated}
                  onLogout={handleLogout}
                />
              </div>
            )}
          </ProtectedAdminRoute>
        ) : activePost ? (
          /* Single Article Reader View */
          <div className="max-w-4xl mx-auto">
            <PostDetailView
              post={activePost}
              onBack={() => setActivePost(null)}
              onSelectTag={handleSelectTag}
            />
          </div>
        ) : isCVTab ? (
          /* CV Page: Centered Document Layout */
          <div className="max-w-4xl mx-auto">
            <CVView profile={profile} cvData={cvData} />
          </div>
        ) : (
          /* Standard 2-Column Layout (Home, Blog, About, Contact) */
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* Primary Content Column */}
            <div className="flex-1 w-full min-w-0">
              {currentRoute === 'home' && (
                <HomeView
                  profile={profile}
                  posts={posts}
                  categories={categories}
                  onSelectTab={handleSelectTab}
                  onSelectCategory={handleSelectCategory}
                  onSelectPost={handleSelectPost}
                />
              )}

              {currentRoute === 'blog' && (
                <BlogView
                  posts={posts}
                  categories={categories}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  selectedTag={selectedTag}
                  onSelectTag={setSelectedTag}
                  onSelectPost={handleSelectPost}
                />
              )}

              {currentRoute === 'about' && (
                <AboutView
                  profile={profile}
                  onSelectTab={handleSelectTab}
                />
              )}

              {currentRoute === 'contact' && (
                <ContactView profile={profile} />
              )}
            </div>

            {/* Complementary Sidebar Column */}
            <Sidebar
              profile={profile}
              posts={posts}
              onSelectTab={handleSelectTab}
              onSelectCategory={handleSelectCategory}
              onSelectTag={handleSelectTag}
              onSelectPost={handleSelectPost}
            />
          </div>
        )}
      </main>

      {/* Site Footer: Admin link rendered ONLY when authenticated with admin role */}
      <Footer
        profile={profile}
        onSelectTab={handleSelectTab}
        isAdmin={isAdmin}
        onSelectAdmin={handleSelectAdmin}
      />
    </div>
  );
}
