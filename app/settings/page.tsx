// this is a next.js page using the app router
import { pageMetadata, pageTitle } from '@/lib/seo';


export async function generateMetadata() {
  return {
    // The app's settings page: kept out of search results.
    ...pageMetadata({
      path: '/settings',
      title: pageTitle('Settings'),
      shareTitle: 'Settings',
      noIndex: true,
    }),
    itunes: {
      appId: "6748627407",
      appArgument: "https://cjoshmartin.com/settings"
    },
  };
}

export default function SettingsPage() {
  return <div>
    <h1>Settings</h1>
  </div>;
}