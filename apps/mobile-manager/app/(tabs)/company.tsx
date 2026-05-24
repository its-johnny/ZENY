/**
 * Company detail screen — shows the manager's company info and manager list.
 * Task 41.4: company detail + manager list.
 */
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_COMPANY_QUERY } from '@zeny/api-client';
import {
  Screen,
  GlassSurface,
  Text,
  Badge,
  TOKENS,
} from '@zeny/mobile-ui';

interface Manager {
  id: string;
  user: { id: string; username: string; email: string };
  role: string;
}

interface Company {
  id: string;
  name: string;
  description: string | null;
  contactEmail: string;
  website: string | null;
  managers: Manager[];
}

function ManagerRow({ manager }: { manager: Manager }) {
  const { t } = useTranslation();

  const ROLE_LABEL: Record<string, string> = {
    COMPANY_ADMIN: t('company.admin'),
    MANAGER: t('company.manager'),
  };

  const ROLE_TYPE: Record<string, 'neon' | 'info'> = {
    COMPANY_ADMIN: 'neon',
    MANAGER: 'info',
  };

  return (
    <GlassSurface style={styles.managerRow} accessibilityRole="none">
      <View style={styles.managerAvatar}>
        <Text variant="md" weight="bold" color="cyan" style={styles.managerAvatarText}>
          {manager.user.username.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.managerInfo}>
        <Text variant="sm" weight="semibold" style={styles.managerName}>{manager.user.username}</Text>
        <Text variant="xs" color="textMuted" style={styles.managerEmail}>{manager.user.email}</Text>
      </View>
      <Badge
        label={ROLE_LABEL[manager.role] ?? manager.role}
        type={ROLE_TYPE[manager.role] ?? 'info'}
      />
    </GlassSurface>
  );
}

interface MyCompanyData {
  myCompany: Company | null;
}

export default function CompanyScreen() {
  const { t } = useTranslation();
  const { data, loading } = useQuery<MyCompanyData>(MY_COMPANY_QUERY);

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator size="large" color={TOKENS.colors.cyan} />
      </Screen>
    );
  }

  const company: Company | null = data?.myCompany ?? null;

  if (!company) {
    return (
      <Screen style={styles.center}>
        <Text variant="md" color="textSecondary">{t('company.noCompany')}</Text>
      </Screen>
    );
  }

  return (
    <Screen style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        <Text variant="xxl" weight="bold" style={styles.heading}>{company.name}</Text>

        {company.description ? (
          <Text variant="sm" color="textSecondary" style={styles.description}>{company.description}</Text>
        ) : null}

        <GlassSurface style={styles.card}>
          <View style={styles.infoRow}>
            <Text variant="xs" weight="semibold" color="textMuted">{t('company.contactEmail')}</Text>
            <Text variant="sm" weight="medium" style={styles.infoValue}>{company.contactEmail}</Text>
          </View>

          {company.website ? (
            <View style={[styles.infoRow, { marginBottom: 0, marginTop: 12 }]}>
              <Text variant="xs" weight="semibold" color="textMuted">{t('company.website')}</Text>
              <Text variant="sm" weight="medium" style={styles.infoValue}>{company.website}</Text>
            </View>
          ) : null}
        </GlassSurface>

        <Text variant="md" weight="bold" style={styles.sectionTitle}>{t('company.team')}</Text>

        <FlatList<Manager>
          data={company.managers}
          keyExtractor={(item: Manager) => item.id}
          renderItem={({ item }: { item: Manager }) => <ManagerRow manager={item} />}
          scrollEnabled={false}
          accessibilityRole="list"
          ListEmptyComponent={
            <GlassSurface style={styles.emptyContainer}>
              <Text variant="sm" color="textSecondary">{t('company.noManagers')}</Text>
            </GlassSurface>
          }
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 0, backgroundColor: TOKENS.colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: TOKENS.colors.background },
  heading: { marginBottom: 12 },
  description: { marginBottom: 20, lineHeight: 22 },
  card: { padding: 16, borderRadius: 12, marginBottom: 24 },
  infoRow: { flex: 1 },
  infoValue: { marginTop: 4, color: TOKENS.colors.white },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 12,
  },
  managerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  managerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.2)',
  },
  managerAvatarText: { lineHeight: 18 },
  managerInfo: { flex: 1 },
  managerName: { color: TOKENS.colors.white },
  managerEmail: { marginTop: 2 },
  emptyContainer: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
});

