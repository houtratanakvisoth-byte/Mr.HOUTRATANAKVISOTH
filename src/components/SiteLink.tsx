import React from 'react';
import { NavTab } from '../types';
import { pathFor } from '../utils/routes';

interface SiteLinkProps {
  to: NavTab;
  slug?: string;
  onNavigate: () => void;
  className?: string;
  children: React.ReactNode;
}

/** A real link, so search engines can follow it and people can open it in a new tab. */
export const SiteLink: React.FC<SiteLinkProps> = ({ to, slug, onNavigate, className, children }) => (
  <a
    href={pathFor(to, slug)}
    className={className}
    onClick={(event) => {
      event.stopPropagation();
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onNavigate();
    }}
  >
    {children}
  </a>
);
