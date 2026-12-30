import { admin, auth, blogApi } from './cloud';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { BlogView } from './components/BlogView';
import { ProjectsView } from './components/ProjectsView';
import { CVView } from './components/CVView';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { PostDetailView } from './components/PostDetailView';
import { AdminLoginView } from './components/AdminLoginView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';
import { initialProfile } from './data/portfolioData';
import { projectPosts } from './data/projectPosts';
import { applySaved, mergePosts, SavedPortfolio, withSocialLinks } from './utils/portfolioUtils';
import { Location, parseLocation, pathFor } from './utils/routes';
import { pageMeta } from './utils/seo';
import { AppRoute, AuthUser, NavTab, Post, Profile, CVData } from './types';

const start = (): Location =>
  typeof window === 'undefined'
    ? { route: 'home', slug: '' }
    : parseLocation(window.location.pathname, window.location.hash);

interface AppProps {
  /** Portfolio content included in the page when the site was built. */
  saved?: SavedPortfolio | null;
  /** Page to show when there is no browser address, which is the case during the build. */
  initial?: Location;
}

export default function App({ saved = null, initial }: AppProps) {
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
  const [first] = useState(() => applySaved(saved));
  const [profile, setProfile] = useState<Profile>(first.profile);
  const [cvData, setCvData] = useState<CVData>(first.cvData);
  const [savedPosts, setPosts] = useState<Post[]>(first.posts);
  const posts = useMemo(() => mergePosts(projectPosts, savedPosts), [savedPosts]);
  const [categories, setCategories] = useState<string[]>(first.categories);

  // Only expose the dashboard after checking the active Supabase identity.
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  // Route & Filter states
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => (initial ?? start()).route);
  const [postSlug, setPostSlug] = useState(() => (initial ?? start()).slug);
  const activePost = postSlug ? posts.find((p) => p.slug === postSlug) || null : null;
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
          const next = applySaved(data);
          setProfile(next.profile);
          setCvData(next.cvData);
          setPosts(next.posts);
          setCategories(next.categories);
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

  // Paper is white, so print with the light colours and restore the theme afterwards.
  useEffect(() => {
    const root = document.documentElement;
    const before = () => root.classList.remove('dark');
    const after = () => root.classList.toggle('dark', darkMode);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, [darkMode]);

  // Move links shared earlier, such as #/projects, to the page's own address.
  useEffect(() => {
    if (!isAdminRoute && window.location.hash.startsWith('#/')) {
      window.history.replaceState({}, '', pathFor(currentRoute, postSlug));
    }
  }, [currentRoute, postSlug, isAdminRoute]);

  // Keep the tab title and the preferred address in step with the page.
  useEffect(() => {
    const meta = pageMeta(isAdminRoute ? 'home' : currentRoute, profile, activePost);
    document.title = isAdminRoute ? `Admin | ${profile.name}` : meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', meta.url);
  }, [currentRoute, isAdminRoute, profile, activePost]);

  // Sync browser Back/Forward & direct hash navigation
  useEffect(() => {
    const syncFromBrowser = () => {
      const { route, slug } = start();
      setPostSlug(slug);
      setCurrentRoute(route);
    };
    window.addEventListener('popstate', syncFromBrowser);
    window.addEventListener('hashchange', syncFromBrowser);
    return () => {
      window.removeEventListener('popstate', syncFromBrowser);
      window.removeEventListener('hashchange', syncFromBrowser);
    };
  }, []);

  const navigateTo = useCallback((route: AppRoute, replace = false, slug = '') => {
    setPostSlug(slug);
    setCurrentRoute(route);
    const targetPath = pathFor(route, slug);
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
  const verifiedUserId = useRef<string | null>(null);
  useEffect(() => {
    let generation = 0;
    const { data } = auth.onAuthStateChange((event, session) => {
      const current = ++generation;
      if (!session) {
        verifiedUserId.current = null;
        setAuthUser(null);
        setAuthToken(null);
        setAuthChecking(false);
        return;
      }
      // The Auth client repeats SIGNED_IN whenever the tab regains focus. Keep the
      // dashboard mounted for the owner already verified, so unsaved text survives.
      if (verifiedUserId.current === session.user.id) {
        setAuthToken(session.access_token);
        return;
      }
      if (event !== 'TOKEN_REFRESHED') setAuthChecking(true);
      // Run network checks outside the Auth client lock.
      setTimeout(async () => {
        if (current !== generation) return;
        try {
          const user = await admin(session.access_token);
          if (current !== generation) return;
          verifiedUserId.current = session.user.id;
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
    verifiedUserId.current = null;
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
      if (update.profile) setProfile(withSocialLinks(update.profile, initialProfile));
      if (update.posts) setPosts(update.posts);
      if (update.categories) setCategories(update.categories);
    },
    []
  );

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedTag('');
    setSearchQuery('');
    navigateTo('blog');
  };

  const handleSelectTag = (tag: string) => {
    setSelectedTag(tag);
    setSelectedCategory('All');
    setSearchQuery('');
    navigateTo('blog');
  };

  const handleSelectPost = (post: Post) => {
    navigateTo('blog', false, post.slug);
  };

  const handleHeaderSearch = (query: string) => {
    setSearchQuery(query);
    if (query && (currentRoute !== 'blog' || activePost)) navigateTo('blog');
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
        onSearchChange={handleHeaderSearch}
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
                  posts={savedPosts}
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
              onBack={() => navigateTo('blog')}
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

              {currentRoute === 'projects' && <ProjectsView projects={cvData.projects} />}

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
