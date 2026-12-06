// this is a next.js page using the app router
import { staticPageMetadata } from '@/sanity/lib/siteSettings';


export async function generateMetadata() {
  return {
    // The app's settings page: kept out of search results. Its title is edited in Sanity, in
    // Site settings (Pages).
    ...(await staticPageMetadata('settingsPage')),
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