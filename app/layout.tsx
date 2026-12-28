import type { Metadata } from 'next'
import { IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import { GoogleAnalytics } from '@next/third-parties/google'
import PlausibleProvider from 'next-plausible'

import styles from './layout.module.css'

import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
import AnimationContainer from './components/layout/AnimationContainer';
import { SiteNav } from './components/layout/SiteNav';
import { Suspense } from 'react';
import { draftMode, headers } from 'next/headers';
import { VisualEditing } from 'next-sanity/visual-editing';
import { SanityLive } from '@/sanity/lib/live';
import { DisableDraftMode } from './components/DisableDraftMode/DisableDraftMode';
import { AfterPageParsed } from './components/AfterPageParsed/AfterPageParsed';
import { LOCALE, SITE_URL } from '@/lib/seo';
import { getSiteSettings } from '@/sanity/lib/siteSettings';
import { showsSiteFooter } from '@/lib/siteChrome';
import { silkscreen } from '@/components/design-system/fonts';
import { AsciiFluid } from '@/components/design-system/ascii/AsciiFluid';
import { SiteFooter } from '@/components/design-system/navigation/SiteFooter';
import { Spinner } from '@/components/design-system/feedback/Spinner';

config.autoAddCss = false;


const inter = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700"],
  display: 'swap',
  // Lets the design system's tokens name this font (`--font-mono` in components/design-system/tokens.css).
  // Its variable is set on <html>, where the tokens are, so --font-mono resolves (REP-242).
  variable: '--font-ibm-plex-mono',
});


/*
 * Defaults for every page. Pages set their own title, description, canonical URL and link-preview
 * tags with `pageMetadata` (lib/seo.ts); there is no canonical URL here, because a page without its
 * own would otherwise point search engines at the home page. The site's name, description and
 * default image are edited in Sanity, in Site settings.
 *
 * The icon links (favicon and Apple touch icon) come from the favicon in Site settings, as square
 * PNGs on the Sanity CDN; there is no app/favicon.ico, and /favicon.ico redirects to the favicon
 * (app/favicon.ico/route.ts).
 */
export async function generateMetadata(): Promise<Metadata> {
  const { site, icons } = await getSiteSettings()
  return {
    metadataBase: new URL(SITE_URL),
    icons,
    title: site.name,
    description: site.description,
    openGraph: {
      type: 'website',
      siteName: site.name,
      locale: LOCALE,
      title: site.name,
      description: site.description,
      images: site.defaultImage ? [site.defaultImage] : [],
    },
    twitter: {
      card: site.defaultImage ? 'summary_large_image' : 'summary',
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { isEnabled: isDraftMode } = await draftMode();
  // Set by proxy.ts on every request. Standalone pages (lib/siteChrome.ts) have no site nav or
  // footer, and the /screen kiosk has no nav.
  const pathname = (await headers()).get('x-pathname') ?? '/';

  return (
    <html lang="en" className={`${inter.variable} ${silkscreen.variable}`}>
      <body className={inter.className}>
        {/* Fixed behind the whole page: 12px cells with the idle swirl (AsciiFluid's defaults). */}
        <AsciiFluid style={{ position: 'fixed', zIndex: -10 }} />
        <PlausibleProvider
          domain="cjoshmartin.com"
          selfHosted={true}
          customDomain="https://plausible.technicalchicago.com"
        >
            <div className={styles.bodyContent}>
              <div className={styles.innerBodyContent}>
                {/* A client component: the layout doesn't re-render on client-side navigation,
                    so the header reads the path itself to keep the right link active. */}
                <SiteNav requestPathname={pathname} />
              <Suspense fallback={<Spinner />}>
                <AnimationContainer>
                  {children}
                  {showsSiteFooter(pathname) && <SiteFooter />}
                </AnimationContainer>
              </Suspense>
              </div>
            </div>
        </PlausibleProvider>
        <GoogleAnalytics gaId="G-P8XH0GSQTV" />
        {/* Live Content API: published edits appear without a redeploy; in Draft Mode it also streams draft changes. */}
        <SanityLive />
        {isDraftMode && (
          <>
            {/* After the HTML is parsed, so its overlay scans the page once (AfterPageParsed). */}
            <AfterPageParsed>
              <VisualEditing />
            </AfterPageParsed>
            <DisableDraftMode />
          </>
        )}
      </body>
    </html>
  );
}