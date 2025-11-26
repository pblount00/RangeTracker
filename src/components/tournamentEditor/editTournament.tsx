import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, CircularProgress, Alert } from '@mui/material';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import type { Tournament } from '../../models/tournament';
import TournamentEditorMUI from './tournamentEditorMUI';

export default function EditTournament() {
  const { id } = useParams();
  const [initial, setInitial] = useState<Partial<Tournament> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (!id) return;
        const snap = await getDoc(doc(db, 'tournaments', id));
        if (!snap.exists()) { setError('Tournament not found'); return; }
        setInitial(snap.data() as Tournament);
      } catch (e: any) {
        setError(e.message ?? 'Failed to load');
      }
    })();
  }, [id]);

  if (!id) return <Alert severity="error">No tournament id in route.</Alert>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!initial) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', p: 2 }}>
      <TournamentEditorMUI docId={id} initial={initial} onSaved={() => console.log('Updated', id)} />
    </Box>
  );
}