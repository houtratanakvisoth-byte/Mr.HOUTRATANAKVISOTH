import { blogApi } from '../cloud';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Shield,
  LogOut,
  FileText,
  UserCheck,
  Mail,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  AuthUser,
  Profile,
  Post,
  ContactMessage,
  NewsletterSubscriber,
} from '../types';

interface AdminDashboardViewProps {
  authUser: AuthUser;
  authToken: string;
  profile: Profile;
  posts: Post[];
  categories: string[];
  onPortfolioUpdated: (update: {
    profile?: Profile;
    posts?: Post[];
    categories?: string[];
  }) => void;
  onLogout: () => void;
}

type AdminSection = 'posts' | 'profile' | 'inbox';

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  authUser,
  authToken,
  profile,
  posts,
  categories,
  onPortfolioUpdated,
  onLogout,
}) => {
  const [section, setSection] = useState<AdminSection>('posts');
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Profile Editor State
  const [profileForm, setProfileForm] = useState<Profile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);

  // Post Editor State
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    category: categories[0] || 'Web Development',
    tags: '',
    coverImage: '',
    featured: false,
  });
  const [savingPost, setSavingPost] = useState(false);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  // Load once. A renewed token must not reload the forms over unsaved edits.
  const tokenRef = useRef(authToken);
  tokenRef.current = authToken;

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await blogApi('/api/admin/overview', {
        headers: { Authorization: `Bearer ${tokenRef.current}` },
      });
      if (res.status === 401 || res.status === 403) {
        onLogout();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to load admin overview.');
      } else {
        setMessages(data.messages || []);
        setSubscribers(data.subscribers || []);
        if (data.profile) setProfileForm(data.profile);
        onPortfolioUpdated({
          profile: data.profile,
          posts: data.posts,
          categories: data.categories,
        });
      }
    } catch {
      setError('Failed to connect to admin endpoint.');
    } finally {
      setLoading(false);
    }
  }, [onLogout, onPortfolioUpdated]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    try {
      const res = await blogApi('/api/admin/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Unable to update profile.');
      } else {
        onPortfolioUpdated({ profile: data.profile });
        showToast('Profile dossier saved and published.');
      }
    } catch {
      setError('Network error saving profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const openNewPost = () => {
    setEditingPostId(null);
    setPostForm({
      title: '',
      excerpt: '',
      content: '',
      category: categories[0] || 'Web Development',
      tags: '',
      coverImage: '',
      featured: false,
    });
    setShowPostForm(true);
  };

  const openEditPost = (post: Post) => {
    setEditingPostId(post.id);
    setPostForm({
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category,
      tags: post.tags.join(', '),
      coverImage: post.coverImage || '',
      featured: Boolean(post.featured),
    });
    setShowPostForm(true);
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPost(true);
    setError('');

    const tagsArray = postForm.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const url = editingPostId ? `/api/admin/posts/${editingPostId}` : '/api/admin/posts';
      const method = editingPostId ? 'PUT' : 'POST';
      const res = await blogApi(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          ...postForm,
          tags: tagsArray,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Unable to save article.');
      } else {
        onPortfolioUpdated({
          posts: data.posts,
          categories: data.categories || categories,
        });
        setShowPostForm(false);
        setEditingPostId(null);
        showToast(editingPostId ? 'Chronicle updated.' : 'New chronicle published.');
      }
    } catch {
      setError('Network error saving article.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Delete this article? This cannot be undone.')) return;
    setError('');
    try {
      const res = await blogApi(`/api/admin/posts/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to delete post.');
      } else {
        onPortfolioUpdated({ posts: data.posts });
        showToast('Chronicle removed from archive.');
      }
    } catch {
      setError('Network error deleting post.');
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!window.confirm('Delete this message? This cannot be undone.')) return;
    try {
      const res = await blogApi(`/api/admin/messages/${msgId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setMessages(data.messages || []);
      }
    } catch {
      setError('Failed to remove message.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Header Banner */}
      <div className="comic-box rounded-3xl bg-gradient-to-r from-[#A51C30] via-[#8F1729] to-[#74101F] p-6 text-amber-50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-slate-900 bg-amber-300 text-[#A51C30] shadow-[3px_3px_0px_0px_#000]">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <div className="inline-block rounded border border-slate-900 bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-950 uppercase tracking-widest">
                ADMINISTRATION CONSOLE · {authUser.username}
              </div>
              <h1 className="mt-1 font-serif-academic text-2xl sm:text-3xl font-extrabold text-white">
                Editorial & Dossier Control
              </h1>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="comic-btn inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-400 self-start sm:self-center"
          >
            <LogOut className="h-3.5 w-3.5 text-[#A51C30]" />
            <span>SIGN OUT ADMIN</span>
          </button>
        </div>

        {/* Admin Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setSection('posts')}
            className={`comic-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              section === 'posts'
                ? 'bg-amber-300 text-slate-950'
                : 'bg-white/95 text-slate-900 hover:bg-amber-100'
            }`}
          >
            <FileText className="h-3.5 w-3.5 text-[#A51C30]" />
            <span>CHRONICLES ({posts.length})</span>
          </button>

          <button
            onClick={() => setSection('profile')}
            className={`comic-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              section === 'profile'
                ? 'bg-amber-300 text-slate-950'
                : 'bg-white/95 text-slate-900 hover:bg-amber-100'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5 text-[#A51C30]" />
            <span>PROFILE & DOSSIER</span>
          </button>

          <button
            onClick={() => setSection('inbox')}
            className={`comic-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              section === 'inbox'
                ? 'bg-amber-300 text-slate-950'
                : 'bg-white/95 text-slate-900 hover:bg-amber-100'
            }`}
          >
            <Mail className="h-3.5 w-3.5 text-[#A51C30]" />
            <span>INBOX ({messages.length})</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="comic-box-sm flex items-center gap-2 rounded-xl bg-emerald-100 p-3.5 text-xs font-black text-emerald-950">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="comic-box-sm rounded-xl bg-rose-100 p-3.5 text-xs font-bold text-[#A51C30]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="comic-box rounded-2xl bg-white p-10 text-center dark:bg-[#161720]">
          <Loader2 className="h-6 w-6 animate-spin text-[#A51C30] mx-auto" />
          <p className="mt-2 text-xs font-bold text-slate-500">Loading secured repository...</p>
        </div>
      ) : (
        <>
          {/* Section 1: Chronicles / Posts Manager */}
          {section === 'posts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-comic text-xl tracking-wide text-slate-950 dark:text-amber-100">
                  PUBLISHED CHRONICLES & CASE STUDIES
                </h2>
                <button
                  onClick={openNewPost}
                  className="comic-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A51C30] px-4 py-2 text-xs font-black text-amber-50 hover:bg-[#8A1526]"
                >
                  <Plus className="h-3.5 w-3.5 text-amber-300" />
                  <span>NEW CHRONICLE</span>
                </button>
              </div>

              {showPostForm && (
                <form
                  onSubmit={handleSavePost}
                  className="comic-box rounded-2xl bg-white p-6 dark:bg-[#161720] space-y-4"
                >
                  <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 dark:border-slate-700">
                    <h3 className="font-comic text-lg text-slate-950 dark:text-amber-100">
                      {editingPostId ? 'EDIT CHRONICLE' : 'AUTHOR NEW CHRONICLE'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowPostForm(false)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1 uppercase">Title</label>
                      <input
                        type="text"
                        required
                        value={postForm.title}
                        onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                        className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 uppercase">Category</label>
                      <input
                        type="text"
                        required
                        value={postForm.category}
                        onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
                        className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1 uppercase">Excerpt</label>
                    <input
                      type="text"
                      required
                      value={postForm.excerpt}
                      onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })}
                      className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1 uppercase">
                        Tags (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={postForm.tags}
                        onChange={(e) => setPostForm({ ...postForm, tags: e.target.value })}
                        placeholder="economics, math, webdevelopment"
                        className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 uppercase">
                        Cover Image URL (optional)
                      </label>
                      <input
                        type="text"
                        value={postForm.coverImage}
                        onChange={(e) => setPostForm({ ...postForm, coverImage: e.target.value })}
                        placeholder="https://..."
                        className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1 uppercase">Content (Markdown)</label>
                    <textarea
                      rows={6}
                      required
                      value={postForm.content}
                      onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                      className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postForm.featured}
                      onChange={(e) => setPostForm({ ...postForm, featured: e.target.checked })}
                      className="h-4 w-4 accent-[#A51C30]"
                    />
                    <Sparkles className="h-3.5 w-3.5 text-[#A51C30]" />
                    <span>Feature this article on the Home dispatch banner</span>
                  </label>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingPost}
                      className="comic-btn rounded-xl bg-[#A51C30] px-5 py-2 text-xs font-black text-amber-50 hover:bg-[#8A1526]"
                    >
                      {savingPost ? 'SAVING...' : editingPostId ? 'UPDATE CHRONICLE' : 'PUBLISH CHRONICLE'}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="comic-box flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 dark:bg-[#161720]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase">
                        <span className="rounded border border-slate-900 bg-amber-300 px-1.5 py-0.5 text-slate-950">
                          {post.category}
                        </span>
                        {post.featured && (
                          <span className="rounded border border-slate-900 bg-[#A51C30] px-1.5 py-0.5 text-amber-200">
                            FEATURED
                          </span>
                        )}
                        <span className="text-slate-500">{post.date}</span>
                      </div>
                      <h3 className="mt-1 font-serif-academic text-base font-bold text-slate-950 dark:text-amber-50 truncate">
                        {post.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => openEditPost(post)}
                        className="comic-btn inline-flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-black text-slate-900 hover:bg-amber-200"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#A51C30]" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="comic-btn inline-flex items-center gap-1 rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-black text-[#A51C30] hover:bg-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 2: Profile Dossier */}
          {section === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="comic-box rounded-2xl bg-white p-6 dark:bg-[#161720] space-y-4"
            >
              <div className="border-b-2 border-slate-900 pb-2 dark:border-slate-700">
                <h2 className="font-comic text-xl text-slate-950 dark:text-amber-100">
                  PUBLIC PROFILE & CREDENTIALS
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">Role / Title</label>
                  <input
                    type="text"
                    required
                    value={profileForm.role}
                    onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">Hero Tagline</label>
                  <input
                    type="text"
                    required
                    value={profileForm.tagline}
                    onChange={(e) => setProfileForm({ ...profileForm, tagline: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">Location</label>
                  <input
                    type="text"
                    required
                    value={profileForm.location}
                    onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">Email</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">Phone</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">LinkedIn or website</label>
                  <input
                    type="text"
                    value={profileForm.linkedin}
                    placeholder="https://www.linkedin.com/in/..."
                    onChange={(e) => setProfileForm({ ...profileForm, linkedin: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 uppercase">GitHub</label>
                  <input
                    type="text"
                    value={profileForm.github}
                    placeholder="https://github.com/..."
                    onChange={(e) => setProfileForm({ ...profileForm, github: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 uppercase">Short Bio</label>
                <textarea
                  rows={2}
                  value={profileForm.bioShort}
                  onChange={(e) => setProfileForm({ ...profileForm, bioShort: e.target.value })}
                  className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 uppercase">Full Bio (About Dossier)</label>
                <textarea
                  rows={4}
                  value={profileForm.bioLong}
                  onChange={(e) => setProfileForm({ ...profileForm, bioLong: e.target.value })}
                  className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="comic-btn rounded-xl bg-[#A51C30] px-6 py-2.5 text-xs font-black text-amber-50 hover:bg-[#8A1526]"
              >
                {savingProfile ? 'SAVING PROFILE...' : 'SAVE PROFILE UPDATES'}
              </button>
            </form>
          )}

          {/* Section 3: Correspondence & Subscribers Inbox */}
          {section === 'inbox' && (
            <div className="space-y-6">
              <div className="comic-box rounded-2xl bg-white p-6 dark:bg-[#161720] space-y-4">
                <div className="border-b-2 border-slate-900 pb-2 dark:border-slate-700">
                  <h2 className="font-comic text-xl text-slate-950 dark:text-amber-100">
                    CORRESPONDENCE DISPATCHES ({messages.length})
                  </h2>
                </div>
                {messages.length === 0 ? (
                  <p className="text-xs font-medium text-slate-500">
                    No correspondence submissions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-xl border-2 border-slate-900 bg-amber-50/60 p-4 dark:border-slate-700 dark:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-black text-slate-950 dark:text-amber-100">
                              {msg.subject}
                            </div>
                            <div className="text-[11px] font-bold text-[#A51C30] dark:text-rose-400">
                              From: {msg.name} ({msg.email}) • {msg.createdAt.slice(0, 10)}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteMessage(msg.id)}
                            aria-label="Delete message"
                            className="rounded-lg border border-slate-900 bg-white p-1.5 text-[#A51C30] hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {msg.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="comic-box rounded-2xl bg-white p-6 dark:bg-[#161720] space-y-3">
                <div className="border-b-2 border-slate-900 pb-2 dark:border-slate-700">
                  <h2 className="font-comic text-xl text-slate-950 dark:text-amber-100">
                    GAZETTE SUBSCRIBERS ({subscribers.length})
                  </h2>
                </div>
                {subscribers.length === 0 ? (
                  <p className="text-xs font-medium text-slate-500">
                    No newsletter subscribers recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {subscribers.map((sub) => (
                      <li key={sub.id} className="py-2 flex items-center justify-between font-semibold">
                        <span>{sub.email}</span>
                        <span className="text-[11px] text-slate-500">{sub.subscribedAt.slice(0, 10)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
