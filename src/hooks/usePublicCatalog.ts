import { useEffect, useState } from 'react';
import { subscribePublishedCollection } from '../services/firestoreService';
import type { ManagedCollection } from '../types/models';

export interface CatalogState<T> {
  liveItems: T[];
  items: T[];
  loading: boolean;
  error: string | null;
  showingSample: boolean;
  useSamplePreview: boolean;
  setUseSamplePreview: (value: boolean) => void;
}

/**
 * Subscribes to live published Firestore records for a public collection.
 * When live Firestore contains 0 published records, callers can transparently
 * display clearly-labeled local sample fixtures without mixing them with live data.
 */
export function usePublicCatalog<T>(
  collectionName: ManagedCollection,
  sampleFixtures: T[],
  maxItems = 24
): CatalogState<T> {
  const [liveItems, setLiveItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useSamplePreview, setUseSamplePreview] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsubscribe = subscribePublishedCollection<T>(
      collectionName,
      maxItems,
      (docs) => {
        setLiveItems(docs);
        setLoading(false);
      },
      (err) => {
        setError(
          err.message.includes('permission')
            ? 'Public catalog read permissions are initializing. Deploy Firestore rules or refresh shortly.'
            : 'Unable to load live records from Firestore right now.'
        );
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [collectionName, maxItems]);

  const showingSample = !loading && liveItems.length === 0 && useSamplePreview;
  const items = liveItems.length > 0 ? liveItems : showingSample ? sampleFixtures : [];

  return {
    liveItems,
    items,
    loading,
    error,
    showingSample,
    useSamplePreview,
    setUseSamplePreview,
  };
}
