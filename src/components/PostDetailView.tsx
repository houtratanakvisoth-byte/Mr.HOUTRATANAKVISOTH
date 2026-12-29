import React, { useState } from 'react';
import { ArrowLeft, Clock, Calendar, Eye, Share2, Check, Bookmark, Award } from 'lucide-react';
import { CoverImage } from './CoverImage';
import { Markdown } from './Markdown';
import { Post } from '../types';

interface PostDetailViewProps {
  post: Post;
  onBack: () => void;
  onSelectTag: (tag: string) => void;
}

export const PostDetailView: React.FC<PostDetailViewProps> = ({
  post,
  onBack,
  onSelectTag,
}) => {
  const [copiedShare, setCopiedShare] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 3000);
    } catch {
      // Clipboard access was refused; leave the label unchanged.
    }
  };

  return (
    <article className="space-y-6">
      {/* Back Button & Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="comic-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-black text-slate-900 hover:bg-amber-100 dark:bg-slate-800 dark:text-amber-100"
        >
          <ArrowLeft className="h-4 w-4 text-[#A51C30]" />
          <span>RETURN TO CHRONICLES</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="comic-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            {copiedShare ? <Check className="h-3.5 w-3.5 text-[#A51C30]" /> : <Share2 className="h-3.5 w-3.5 text-[#A51C30]" />}
            <span>{copiedShare ? 'LINK COPIED!' : 'SHARE DISPATCH'}</span>
          </button>
        </div>
      </div>

      {/* Main Post Container (Comic Box Frame) */}
      <div className="comic-box rounded-3xl bg-white p-6 sm:p-10 dark:bg-[#161720]">
        {/* Meta Header */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
          <span className="rounded-md border border-slate-900 bg-[#A51C30] px-2.5 py-1 text-amber-200 uppercase tracking-wider text-[11px] font-black shadow-[1.5px_1.5px_0px_0px_#000]">
            {post.category}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-[#A51C30]" />
            {post.date}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#A51C30]" />
            {post.readTime}
          </span>
          {post.views > 0 && (
            <>
              <span>•</span>
              <span className="flex items-center gap-1 text-[#A51C30] font-bold">
                <Eye className="h-3.5 w-3.5" />
                {post.views} views
              </span>
            </>
          )}
        </div>

        {/* Title in Collegiate Serif */}
        <h1 className="mt-4 font-serif-academic text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-amber-50 leading-tight">
          {post.title}
        </h1>

        {/* Excerpt with Comic Callout Banner */}
        <div className="my-4 rounded-xl border-2 border-slate-900 bg-amber-50/80 p-4 shadow-[2px_2px_0px_0px_#18181b] dark:bg-slate-800/80">
          <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-amber-100 leading-relaxed italic border-l-4 border-[#A51C30] pl-3">
            {post.excerpt}
          </p>
        </div>

        {/* Cover Image with Comic Frame */}
        {post.coverImage && (
          <div className="my-6 overflow-hidden rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#18181b] aspect-16/9 bg-slate-900">
            <CoverImage
              label={post.category}
              src={post.coverImage}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Article Body */}
        <div className="mt-6 border-t-2 border-slate-900 pt-6 dark:border-slate-700">
          <Markdown content={post.content} />
        </div>

        {/* Tags with Comic Inked Badges */}
        <div className="mt-8 border-t-2 border-slate-900 pt-6 dark:border-slate-700">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-comic text-sm tracking-wider text-slate-950 dark:text-amber-200">
              DISCIPLINE TAGS:
            </span>
            {post.tags.map((t) => (
              <button
                key={t}
                onClick={() => onSelectTag(t)}
                className="rounded-lg border-[1.5px] border-slate-900 bg-amber-100 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-[1.5px_1.5px_0px_0px_#000] hover:bg-[#A51C30] hover:text-white transition"
              >
                #{t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
};
