import type { ExpoConfig } from 'expo/config';
import { AndroidConfig, withAndroidManifest, withEntitlementsPlist } from 'expo/config-plugins';

const requiredEnvVars = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'] as const;

for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var ${key}. Copy .env.example to .env and fill it in.`);
  }
}

// The iOS client id backwards: Google's sign-in page returns to the app through this scheme.
const googleIosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.split('.').reverse().join('.');

const config: ExpoConfig = {
  name: 'RabbitHole',
  slug: 'rabbit-hole',
  version: '1.3.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'rabbithole',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'com.sdogantekin.rabbithole',
    supportsTablet: false,
    usesAppleSignIn: true,
    // Shared quizzes (/q) and Dig trails (/d) open in the app, like the intent filters below do on
    // Android. The paths are in https://sdogantekin.github.io/.well-known/apple-app-site-association.
    associatedDomains: ['applinks:sdogantekin.github.io'],
    googleServicesFile: './GoogleService-Info.plist',
    // Only HTTPS, so App Store Connect doesn't have to ask about encryption for every build.
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      // Setting this replaces what Expo would add for `scheme`, so that one is repeated here.
      ...(googleIosUrlScheme && {
        CFBundleURLTypes: [{ CFBundleURLSchemes: ['rabbithole', googleIosUrlScheme] }],
      }),
      // "Save Image" in the share sheet closes the app without this text.
      NSPhotoLibraryAddUsageDescription: 'Let RabbitHole save a trail picture to your photos.',
      // The camera library brings this permission along. The app only takes still photos.
      NSMicrophoneUsageDescription: 'RabbitHole only takes photos and does not record sound.',
    },
    // Reasons for the system APIs that React Native and Expo modules use. Apple requires them.
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1', '0A2A.1', '3B52.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
          NSPrivacyAccessedAPITypeReasons: ['E174.1', '85F4.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
          NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
        },
      ],
    },
  },
  android: {
    package: 'com.sdogantekin.rabbithole',
    // Firebase Analytics adds these by default. The app has no ads and the privacy policy says
    // no advertising identifiers are collected; firebase.json turns off the matching collection.
    blockedPermissions: [
      'com.google.android.gms.permission.AD_ID',
      'android.permission.ACCESS_ADSERVICES_AD_ID',
      'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
    ],
    googleServicesFile: './google-services.json',
    adaptiveIcon: {
      // Sampled directly from the icon artwork's own background (icons/appstore.png) rather
      // than picked separately, so the two match exactly. No backgroundImage/monochromeImage:
      // the icon pack (see icons/README.md) only ships a foreground layer + this flat color,
      // and doesn't include a themed/monochrome variant (Android 13+ only, optional — falls
      // back to the normal colored icon without one).
      backgroundColor: '#BDC9B7',
      foregroundImage: './assets/android-icon-foreground.png',
    },
    // Android App Links for shared quizzes (/q) and shared Dig trails (/d). autoVerify makes Android fetch
    // https://sdogantekin.github.io/.well-known/assetlinks.json at install time and, if this
    // package + its signing fingerprint are listed there, open these URLs directly in the app
    // with no disambiguation dialog. Without verification these would just open the browser.
    //
    // The host/path pair must stay in sync with SHARED_QUIZ_LINK_* in constants/quiz.ts
    // and DIG_LINK_PATH in constants/dig.ts;
    // app/+native-intent.ts is what turns the matched URL into a route.
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        category: ['BROWSABLE', 'DEFAULT'],
        data: [
          { scheme: 'https', host: 'sdogantekin.github.io', pathPrefix: '/rabbit-hole/q' },
          { scheme: 'https', host: 'sdogantekin.github.io', pathPrefix: '/rabbit-hole/d' },
        ],
      },
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  extra: {
    eas: {
      // Links this app config to the @serkan.dogantekin/rabbit-hole EAS project
      // (https://expo.dev/accounts/serkan.dogantekin/projects/rabbit-hole), created via
      // `eas init`. Not a secret — this id is meaningless without the account's own auth.
      projectId: '3d65b3f1-8f12-4e30-9ea5-18af62db47ea',
    },
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-image',
    // Each screen's own colour shows behind Android's navigation buttons.
    ['expo-navigation-bar', { enforceContrast: false }],
    [
      'expo-splash-screen',
      {
        // An image is required here even though we don't want a distinct native splash look:
        // the plugin's styles.xml writer (withAndroidSplashStyles.js) unconditionally points
        // windowSplashScreenAnimatedIcon at @drawable/splashscreen_logo, but only generates
        // that drawable (withAndroidSplashImages.js) when `image` is set — omitting it left
        // a dangling resource reference and broke the Gradle build
        // (processReleaseResources: "resource drawable/splashscreen_logo ... not found").
        //
        // assets/splash-mark.png is a static render of the exact ring+dot glyph
        // SplashScreenMimic.tsx draws (see the script in git history on this file), on the
        // app's own cream background rather than the adaptive icon's sage one. Android 12+
        // forces this OS-controlled icon phase regardless of config; matching its look to
        // SplashScreenMimic's static ring (which no longer animates — only the wordmark
        // fades in beneath it) makes the native phase read as the first frame of one
        // continuous screen instead of a second, visually distinct splash.
        image: './assets/splash-mark.png',
        imageWidth: 80,
        backgroundColor: '#fcf3ed',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Let RabbitHole use your photo library to set a profile picture.',
        cameraPermission: 'Let RabbitHole use your camera to take a profile picture.',
      },
    ],
    [
      'expo-notifications',
      { icon: './assets/notification-icon.png', color: '#2f6a4a', enableBackgroundRemoteNotifications: false },
    ],
    '@react-native-google-signin/google-signin',
    // iOS only: Firebase comes from CocoaPods as static frameworks, and without the part that reads
    // the advertising identifier.
    [
      'expo-build-properties',
      { ios: { useFrameworks: 'static', forceStaticLinking: ['RNFBApp', 'RNFBAnalytics'] } },
    ],
    ['@react-native-firebase/app', { ios: { disableSPM: true } }],
    ['@react-native-firebase/analytics', { ios: { withoutAdIdSupport: true } }],
  ],
};

// The daily notification is planned on the phone. expo-notifications also prepares the app for push
// messages; without these two, iOS builds would need Apple's push permission and Firebase would
// fetch a push token on Android.
function withoutPush(expoConfig: ExpoConfig): ExpoConfig {
  const withoutEntitlement = withEntitlementsPlist(expoConfig, (ios) => {
    delete ios.modResults['aps-environment'];
    return ios;
  });
  return withAndroidManifest(withoutEntitlement, (android) => {
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      AndroidConfig.Manifest.getMainApplicationOrThrow(android.modResults),
      'firebase_messaging_auto_init_enabled',
      'false',
    );
    return android;
  });
}

export default withoutPush(config);
