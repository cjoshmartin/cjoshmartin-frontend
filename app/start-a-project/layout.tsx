import type { Metadata } from 'next';
import { pageMetadata, pageTitle } from '@/lib/seo';

/** The page is a client component, so its metadata is set here. */
export const metadata: Metadata = pageMetadata({
  path: '/start-a-project',
  title: pageTitle('Start a Project'),
  shareTitle: 'Start a Project',
  description:
    'Start a project with Josh Martin, a Chicago based freelance programmer who can build your next mobile app, web application or embedded project.',
});

export default function StartAProjectLayout({ children }: { children: React.ReactNode }) {
  return children;
}
