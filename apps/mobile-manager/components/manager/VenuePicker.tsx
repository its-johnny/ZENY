/**
 * VenuePicker — modal-based searchable venue selector.
 * Task 102.1: venue picker for event creation.
 * Fetches venues via VENUES_QUERY and allows client-side filtering.
 * Includes option to create a new venue inline.
 */
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@apollo/client/react';
import { VENUES_QUERY, CREATE_VENUE_MUTATION } from '@zeny/api-client';

interface Venue {
  id: string;
  name: string;
  address: string;
  capacity: number | null;
}

interface VenueEdge {
  node: Venue;
  cursor: string;
}

interface VenuePickerProps {
  companyId: string;
  selectedVenueId: string;
  selectedVenueName: string;
  onSelect: (venueId: string, venueName: string) => void;
}

interface VenuesData {
  venues: {
    edges: VenueEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface CreateVenueData {
  createVenue: { id: string; name: string } | null;
}

export function VenuePicker({
  companyId,
  selectedVenueId,
  selectedVenueName,
  onSelect,
}: VenuePickerProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const { data, loading } = useQuery<VenuesData>(VENUES_QUERY, {
    variables: { companyId, first: 100 },
    skip: !companyId || !visible,
  });

  const [createVenue, { loading: creating }] = useMutation<CreateVenueData>(CREATE_VENUE_MUTATION);

  const venues: Venue[] =
    data?.venues?.edges?.map((edge: VenueEdge) => edge.node) ?? [];

  const filtered = venues.filter(
    (v) =>
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.address.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSelect = (venue: Venue) => {
    onSelect(venue.id, venue.name);
    setVisible(false);
    setSearch('');
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const result = await createVenue({
        variables: {
          input: {
            name: newName.trim(),
            address: newAddress.trim() || null,
            companyId,
          },
        },
        refetchQueries: [{ query: VENUES_QUERY, variables: { companyId, first: 100 } }],
      });
      const created = result.data?.createVenue;
      if (created) {
        onSelect(created.id, created.name);
      }
      setShowCreate(false);
      setNewName('');
      setNewAddress('');
      setVisible(false);
    } catch {
      // Error handled silently for demo
    }
  };

  return (
    <>
      <Pressable
        style={[styles.selector, selectedVenueId ? styles.selectorSelected : null]}
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={t('venuePicker.selectVenue')}
        accessibilityHint={t('venuePicker.opensVenueList')}
      >
        <Text
          style={[styles.selectorText, !selectedVenueId && styles.selectorPlaceholder]}
          numberOfLines={1}
        >
          {selectedVenueName || t('venuePicker.placeholder')}
        </Text>
        <Text style={styles.chevron}>▼</Text>
      </Pressable>

      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('venuePicker.title')}</Text>
            <Pressable
              onPress={() => setVisible(false)}
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
            >
              <Text style={styles.closeBtn}>{t('common.cancel')}</Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder={t('venuePicker.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            accessibilityLabel={t('venuePicker.searchVenues')}
          />

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#6366f1" />
            </View>
          ) : (
            <FlatList<Venue>
              data={filtered}
              keyExtractor={(item: Venue) => item.id}
              renderItem={({ item }: { item: Venue }) => (
                <Pressable
                  style={[
                    styles.venueItem,
                    item.id === selectedVenueId && styles.venueItemSelected,
                  ]}
                  onPress={() => handleSelect(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${item.address}`}
                >
                  <Text style={styles.venueName}>{item.name}</Text>
                  <Text style={styles.venueAddress} numberOfLines={1}>
                    {item.address}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={styles.center}>
                  <Text style={styles.emptyText}>{t('common.noResults')}</Text>
                </View>
              }
              contentContainerStyle={styles.listContent}
            />
          )}

          {/* Create new venue section */}
          {!showCreate ? (
            <Pressable
              style={styles.createNewBtn}
              onPress={() => setShowCreate(true)}
              accessibilityRole="button"
              accessibilityLabel={t('venuePicker.createNew')}
            >
              <Text style={styles.createNewBtnText}>+ {t('venuePicker.createNew')}</Text>
            </Pressable>
          ) : (
            <View style={styles.createForm}>
              <Text style={styles.createFormTitle}>{t('venuePicker.createNew')}</Text>
              <TextInput
                style={styles.createInput}
                placeholder={t('venuePicker.venueName')}
                value={newName}
                onChangeText={setNewName}
                accessibilityLabel={t('venuePicker.venueName')}
              />
              <TextInput
                style={styles.createInput}
                placeholder={t('venuePicker.venueAddress')}
                value={newAddress}
                onChangeText={setNewAddress}
                accessibilityLabel={t('venuePicker.venueAddress')}
              />
              <View style={styles.createActions}>
                <Pressable
                  style={styles.createCancelBtn}
                  onPress={() => {
                    setShowCreate(false);
                    setNewName('');
                    setNewAddress('');
                  }}
                  accessibilityRole="button"
                >
                  <Text style={styles.createCancelText}>{t('common.cancel')}</Text>
                </Pressable>
                <Pressable
                  style={[styles.createSaveBtn, creating && styles.btnDisabled]}
                  onPress={handleCreate}
                  disabled={creating || !newName.trim()}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.save')}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.createSaveText}>{t('common.save')}</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  selector: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorSelected: { borderColor: '#6366f1' },
  selectorText: { fontSize: 15, color: '#111827', flex: 1 },
  selectorPlaceholder: { color: '#9ca3af' },
  chevron: { fontSize: 10, color: '#6b7280', marginLeft: 8 },
  modal: { flex: 1, backgroundColor: '#f9fafb', paddingTop: 16 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  closeBtn: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  searchInput: {
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  listContent: { paddingHorizontal: 20, paddingBottom: 16 },
  venueItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  venueItemSelected: { borderColor: '#6366f1', backgroundColor: '#6366f108' },
  venueName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  venueAddress: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  emptyText: { color: '#9ca3af', fontSize: 15 },
  createNewBtn: {
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#6366f110',
    alignItems: 'center',
  },
  createNewBtnText: { color: '#6366f1', fontWeight: '700', fontSize: 15 },
  createForm: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  createFormTitle: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 12 },
  createInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#f9fafb',
    marginBottom: 8,
  },
  createActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
  createCancelBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  createCancelText: { color: '#6b7280', fontWeight: '600', fontSize: 14 },
  createSaveBtn: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createSaveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnDisabled: { opacity: 0.6 },
});
