import { useEffect, useMemo, useState } from 'react';
import {
  Box, Tabs, Tab, Stack, TextField, MenuItem, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Tooltip,
  CircularProgress, Typography, InputAdornment, Button
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import EditIcon from '@mui/icons-material/Edit';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Link as RouterLink } from 'react-router-dom';
import { db } from '../../firebaseConfig';
import { formatDateRange } from '../../utils/dateUtils';

export type Row = {
  id: string;
  title: string;
  dateStart: string; // ISO yyyy-mm-dd
  dateEnd: string;   // ISO
  state?: string;
  entrants?: number; 
  sanctioningBody?: 'NSCA' | 'ATA' | 'Other' | '';
  clubName?: string;
  events?: Array<{ name: string; targets: number; price: number; squadsUrl?: string }>
  website?: string;
};

type TabKey = 'upcoming' | 'ongoing' | 'completed';

function statusFor(dStart?: string, dEnd?: string, now = new Date()) : TabKey {
  if (!dStart || !dEnd) return 'upcoming';
  const s = new Date(dStart + 'T00:00:00');
  const e = new Date(dEnd + 'T23:59:59');
  if (now < s) return 'upcoming';
  if (now > e) return 'completed';
  return 'ongoing';
}

export default function TournamentsList() {
  const [tab, setTab] = useState<TabKey>('upcoming');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [qText, setQText] = useState('');

  useEffect(() => {
    (async () => {
      const qy = query(collection(db, 'tournaments'), orderBy('dateStart'));
      const snap = await getDocs(qy);
      const list: Row[] = snap.docs.map(d => ({...(d.data() as Omit<Row, 'id'>),  id: d.id }));
      setRows(list);
    })();
  }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    const qLower = qText.trim().toLowerCase();
    return (rows || [])
      .filter(r => statusFor(r.dateStart, r.dateEnd, now) === tab)
      .filter(r => stateFilter === 'ALL' || (r.state || '').toUpperCase() === stateFilter)
      .filter(r => typeFilter === 'ALL' || (r.sanctioningBody || '') === typeFilter)
      .filter(r => !qLower || `${r.title} ${r.clubName || ''}`.toLowerCase().includes(qLower));
  }, [rows, tab, stateFilter, typeFilter, qText]);

  const uniqueStates = useMemo(() => {
    return Array.from(new Set((rows || []).map(r => (r.state || '').toUpperCase()).filter(Boolean))).sort();
  }, [rows]);

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }} justifyContent="space-between" sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab value="upcoming" label={`Upcoming (${(rows||[]).filter(r=>statusFor(r.dateStart,r.dateEnd)==='upcoming').length})`} />
          <Tab value="ongoing" label={`Ongoing (${(rows||[]).filter(r=>statusFor(r.dateStart,r.dateEnd)==='ongoing').length})`} />
          <Tab value="completed" label={`Completed (${(rows||[]).filter(r=>statusFor(r.dateStart,r.dateEnd)==='completed').length})`} />
        </Tabs>

        <Stack direction="row" spacing={1} sx={{ width: { xs: '100%', md: 'auto' } }}>
          <TextField
            size="small"
            select
            label="All Regions/States"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="ALL">All Regions/States</MenuItem>
            {uniqueStates.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>

          <TextField
            size="small"
            select
            label="All Types"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="ALL">All Types</MenuItem>
            <MenuItem value="NSCA">NSCA</MenuItem>
            <MenuItem value="ATA">ATA</MenuItem>
            <MenuItem value="Other">Other</MenuItem>
          </TextField>

          <TextField
            size="small"
            placeholder="Search Tournaments"
            value={qText}
            onChange={(e) => setQText(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
            sx={{ minWidth: 260 }}
          />

          <Button component={RouterLink} to="/tournaments/new" variant="contained">New Tournament</Button>
        </Stack>
      </Stack>

      <Paper variant="outlined">
        {!rows ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <CircularProgress />
            <Typography sx={{ mt: 1 }}>Loading tournaments…</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>State</TableCell>
                  <TableCell align="right">Entrants</TableCell>
                  <TableCell>Tournament Name</TableCell>
                  <TableCell>Club</TableCell>
                  <TableCell width={140} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id} hover>
                    <TableCell>
                      {formatDateRange(r.dateStart, r.dateEnd)}
                    </TableCell>
                    <TableCell>{(r.state || '').toUpperCase()}</TableCell>
                    <TableCell align="right">{r.entrants ?? 0}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        {r.sanctioningBody ? <Chip size="small" label={r.sanctioningBody} /> : null}
                        <Typography variant="body2" fontWeight={600}>{r.title}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{r.clubName || '-'}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Tooltip title="Details">
                          <IconButton component={RouterLink} to={`/tournaments/${r.id}`} size="small"><OpenInNewIcon fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton component={RouterLink} to={`/tournaments/${r.id}/edit`} size="small"><EditIcon fontSize="small" /></IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>No tournaments match your filters.</Box>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}

