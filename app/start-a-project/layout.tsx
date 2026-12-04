import type { Metadata } from 'next';
import { staticPageMetadata } from '@/sanity/lib/siteSettings';

/**
 * The page is a client component, so its metadata is set here. Its title and description are
 * edited in Sanity, in Site settings (Pages).
 */
export function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata('startAProjectPage');
}

export default function StartAProjectLayout({ children }: { children: React.ReactNode }) {
  return children;
}
