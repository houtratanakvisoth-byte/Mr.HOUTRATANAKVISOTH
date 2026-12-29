import React from 'react';
import { ExternalLink } from 'lucide-react';
import { CVData } from '../types';
import { toSafeUrl } from '../utils/urlUtils';

export const ProjectsView: React.FC<{ projects: CVData['projects'] }> = ({ projects }) => (
  <div className="space-y-6">
    <div className="comic-box rounded-2xl bg-white p-6 dark:bg-[#161720]">
      <div className="inline-block rounded-md border border-slate-900 bg-[#A51C30] px-2 py-0.5 text-[10px] font-black text-amber-200 uppercase tracking-widest">
        PORTFOLIO
      </div>
      <h1 className="mt-1 font-comic text-2xl sm:text-3xl tracking-wide text-slate-950 dark:text-amber-100">
        PROJECTS
      </h1>
      <p className="mt-1 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
        Apps and websites I have built. Open the live ones to try them.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {projects.map((project) => (
        <article key={project.name} className="comic-box flex flex-col rounded-2xl bg-white p-5 dark:bg-[#161720]">
          <h2 className="font-serif-academic text-xl font-bold text-slate-950 dark:text-amber-50">{project.name}</h2>
          <p className="mt-1 text-xs font-black text-[#A51C30] uppercase dark:text-rose-400">{project.title}</p>
          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-700 font-medium dark:text-slate-300">
            {project.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.tech.map((t) => (
              <span key={t} className="rounded border border-slate-900 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                {t}
              </span>
            ))}
          </div>
          <div className="mt-auto pt-5">
            {project.link ? (
              <a
                href={toSafeUrl(project.link, 'https')}
                target="_blank"
                rel="noreferrer"
                className="comic-btn inline-flex items-center gap-2 rounded-xl bg-[#A51C30] px-4 py-2 text-xs font-black text-amber-50 hover:bg-[#8A1526]"
              >
                <span>{project.linkLabel || 'Open project'}</span>
                <ExternalLink className="h-3.5 w-3.5 text-amber-300" />
              </a>
            ) : (
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">No public link yet</span>
            )}
          </div>
        </article>
      ))}
    </div>
  </div>
);
