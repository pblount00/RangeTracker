import { Box } from '@mui/material';
import TournamentEditorMUI from './tournamentEditorMUI';

export default function CreateTournament() {
  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', p: 2 }}>
      <TournamentEditorMUI onSaved={(id) => console.log('Saved tournament id:', id)} />
    </Box>
  );
}