export function formatFirestoreError(err, fallbackMessage = 'Operation failed.') {
  const code = err?.code || '';
  if (code === 'permission-denied') {
    return 'Permission denied while accessing Firestore.';
  }
  if (code === 'unavailable') {
    return 'You appear to be offline. Changes will sync when reconnected.';
  }
  if (code === 'failed-precondition') {
    return 'Missing Firestore index for this query. Deploy firestore.indexes.json or check emulator logs.';
  }
  return err?.message || fallbackMessage;
}
