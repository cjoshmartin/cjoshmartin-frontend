import type { Metadata } from 'next'
import { IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import Nav from './components/layout/Nav';
import Footer from './components/layout/Footer';
import { GoogleAnalytics } from '@next/third-parties/google'
import PlausibleProvider from 'next-plausible'

import styles from './layout.module.css'

import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
import AnimationContainer from './components/layout/AnimationContainer';
import LoaderContainer from './components/Loader/LoaderContainer';
import LazyAsciiFluid from './components/layout/LazyAsciiFluid';
import { draftMode } from 'next/headers';
import { VisualEditing } from 'next-sanity/visual-editing';
import { SanityLive } from '@/sanity/lib/live';
import { DisableDraftMode } from './components/DisableDraftMode/DisableDraftMode';
import { DEFAULT_IMAGE, LOCALE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo';

config.autoAddCss = false;


const inter = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700"],
  display: 'swap',
});


/*
 * Defaults for every page. Pages set their own title, description, canonical URL and link-preview
 * tags with `pageMetadata` (lib/seo.ts); there is no canonical URL here, because a page without its
 * own would otherwise point search engines at the home page.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: LOCALE,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { isEnabled: isDraftMode } = await draftMode();

  return (
    <html lang="en">
      <body className={inter.className}>
        <LazyAsciiFluid
          className="fixed inset-0 -z-10"
          theme="dark"
          color="#85ffa7"
          backgroundColor="#000000"
        />
        <PlausibleProvider
          domain="cjoshmartin.com"
          selfHosted={true}
          customDomain="https://plausible.technicalchicago.com"
        >
            <div className={styles.bodyContent}>
              <div className={styles.innerBodyContent}>
                <Nav />
              <LoaderContainer>
                <AnimationContainer>
                  {children}
                  <Footer />
                </AnimationContainer>
              </LoaderContainer>
              </div>
            </div>
        </PlausibleProvider>
        <GoogleAnalytics gaId="G-P8XH0GSQTV" />
        {/* Live Content API: published edits appear without a redeploy; in Draft Mode it also streams draft changes. */}
        <SanityLive />
        {isDraftMode && (
          <>
            <VisualEditing />
            <DisableDraftMode />
          </>
        )}
      </body>
    </html>
  );
}