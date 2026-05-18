/**
 * Company detail screen — shows the manager's company info and manager list.
 * Task 41.4: company detail + manager list.
 */
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_COMPANY_QUERY } from '@zeny/api-client';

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

  return (
    <View style={styles.managerRow} accessibilityRole="none">
      <View style={styles.managerAvatar}>
        <Text style={styles.managerAvatarText}>
          {manager.user.username.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.managerInfo}>
        <Text style={styles.managerName}>{manager.user.username}</Text>
        <Text style={styles.managerEmail}>{manager.user.email}</Text>
      </View>
      <View style={styles.roleBadge}>
        <Text style={styles.roleBadgeText}>
          {ROLE_LABEL[manager.role] ?? manager.role}
        </Text>
      </View>
    </View>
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
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const company: Company | null = data?.myCompany ?? null;

  if (!company) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>{t('company.noCompany')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>{company.name}</Text>

      {company.description ? (
        <Text style={styles.description}>{company.description}</Text>
      ) : null}

      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>{t('company.contactEmail')}</Text>
        <Text style={styles.infoValue}>{company.contactEmail}</Text>
      </View>

      {company.website ? (
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('company.website')}</Text>
          <Text style={styles.infoValue}>{company.website}</Text>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>{t('company.team')}</Text>

      <FlatList<Manager>
        data={company.managers}
        keyExtractor={(item: Manager) => item.id}
        renderItem={({ item }: { item: Manager }) => <ManagerRow manager={item} />}
        scrollEnabled={false}
        accessibilityRole="list"
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('company.noManagers')}</Text>
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  heading: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 8 },
  description: { fontSize: 15, color: '#6b7280', marginBottom: 16, lineHeight: 22 },
  infoRow: { marginBottom: 12 },
  infoLabel: { fontSize: 12, color: '#9ca3af', fontWeight: '600', marginBottom: 2 },
  infoValue: { fontSize: 15, color: '#374151' },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
  },
  managerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  managerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6366f122',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  managerAvatarText: { fontSize: 16, fontWeight: '700', color: '#6366f1' },
  managerInfo: { flex: 1 },
  managerName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  managerEmail: { fontSize: 12, color: '#9ca3af', marginTop: 1 },
  roleBadge: {
    backgroundColor: '#6366f122',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  roleBadgeText: { fontSize: 11, fontWeight: '600', color: '#6366f1' },
  emptyText: { color: '#9ca3af', fontSize: 15 },
});
