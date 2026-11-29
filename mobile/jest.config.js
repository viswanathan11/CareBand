module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-screens|react-native-safe-area-context|react-native-svg|lucide-react-native|react-native-ble-plx|react-native-permissions|react-native-maps|react-native-geolocation-service|react-native-sms|@react-native-firebase|@react-native-google-signin|@react-native-async-storage)/)',
  ],
};
