/**
 * ErrorBoundary — catches unhandled render errors and shows a recovery screen
 * instead of a blank white crash. Required by AGENTS.md anti-pattern #7.
 *
 * Note: Class components cannot use hooks (useTranslation), so we use i18n.t()
 * directly from the i18n instance for translation.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import i18n from '@/lib/i18n';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    const message =
      error instanceof Error ? error.message : i18n.t('errors.unknown');
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>{i18n.t('common.somethingWentWrong')}</Text>
          <Text style={styles.message}>{this.state.message}</Text>
          <Pressable
            style={styles.btn}
            onPress={this.handleReset}
            accessibilityRole="button"
            accessibilityLabel={i18n.t('common.retry')}
          >
            <Text style={styles.btnText}>{i18n.t('common.retry')}</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#f9fafb',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 12 },
  message: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  btn: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
