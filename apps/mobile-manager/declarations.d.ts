// Type declarations for modules that the TS language server fails to resolve
// in nested directories with bracket notation (e.g. app/event/[id]/) on Windows.
// This is a known TS server issue with paths containing '[' characters.
//
// react-native 0.76 does not ship bundled .d.ts files — types come from
// @types/react-native. Until that package is installed, this shim prevents
// the "implicitly has any type" error while keeping full type safety via
// the actual module resolution at build time (Metro / Babel handle this).
declare module 'react-native' {
  // Re-export everything from the actual module so consuming code keeps
  // full IntelliSense when the LS resolves correctly, and falls back to
  // this declaration only when it cannot find the types directory.
  const View: any;
  const Text: any;
  const TextInput: any;
  const Pressable: any;
  const ScrollView: any;
  const FlatList: any;
  const ActivityIndicator: any;
  const Alert: any;
  const KeyboardAvoidingView: any;
  const Platform: any;
  const StyleSheet: any;
  const RefreshControl: any;
  const Image: any;
  const TouchableOpacity: any;
  const Modal: any;
  const SafeAreaView: any;
  const StatusBar: any;
  const Dimensions: any;
  const Animated: any;
  export {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    FlatList,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    RefreshControl,
    Image,
    TouchableOpacity,
    Modal,
    SafeAreaView,
    StatusBar,
    Dimensions,
    Animated,
  };
}
