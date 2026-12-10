import type { SourceItem } from '../../components/design-system/content/Sources.tsx'

/*
 * Sample text for the /design-system demos of components that have no content in Sanity yet,
 * from the export's preview/demos.jsx.
 */

export const PAGE_TITLE = 'Portfolio'

/** The opening line of /start-a-project. */
export const TYPEWRITER_TEXT = 'Lets gather a little info about your project so we can better help you and get this process started!'

/** Sources of the BLE post. */
export const BLE_SOURCES: SourceItem[] = [
  {
    title: 'Topology options',
    publisher: 'Bluetooth SIG',
    url: 'https://www.bluetooth.com/learn-about-bluetooth/topology-options/',
    note: 'point-to-point vs. broadcast vs. mesh',
  },
  { title: 'BLE on the ESP32 (Arduino core)', publisher: 'Espressif', url: 'https://github.com/espressif/arduino-esp32/tree/master/libraries/BLE' },
  { title: 'react-native-ble-plx', publisher: 'dotintent', url: 'https://github.com/dotintent/react-native-ble-plx', note: 'React Native BLE library' },
  {
    title: 'Bluetooth Core Specification 5.4, Vol 3, Part F: Attribute Protocol',
    publisher: 'Bluetooth SIG',
    url: 'https://www.bluetooth.com/specifications/specs/core-specification-5-4/',
    note: '512-byte attribute limit',
  },
]

/** Links in the body of the iOS Universal Links post. */
export const UNIVERSAL_LINKS: SourceItem[] = [{ title: 'iOS Universal Links', url: 'https://docs.expo.dev/linking/ios-universal-links/' }]

export const DEEP_LINKING_LINKS: SourceItem[] = [
  { title: 'Deep linking', url: 'https://reactnavigation.org/docs/deep-linking/' },
  { title: 'Configuring links', url: 'https://reactnavigation.org/docs/configuring-links' },
]

export const CODE_LINKS: SourceItem[] = [
  { title: 'Mobile code', url: 'https://github.com/cjoshmartin/pokemon-mobile/tree/main' },
  { title: 'Web code', url: 'https://github.com/cjoshmartin/pokemon-web/tree/main' },
  { title: 'app.json scheme', url: 'https://github.com/cjoshmartin/pokemon-mobile/blob/951183d09d9b34d5a61697aceb7ecf5a48430789/app.json#L10' },
]
