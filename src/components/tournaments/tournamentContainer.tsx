import { useEffect, useState } from 'react';
import { Outlet, NavLink, useParams, Link as RouterLink } from 'react-router-dom';
import {
  Box, Paper, Stack, Typography, Chip, Divider, List,
  ListItemButton, ListItemText, IconButton,
  Skeleton
} from '@mui/material';
import Grid2 from '@mui/material/Grid';
import EditIcon from '@mui/icons-material/Edit';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { formatDateRange } from '../../utils/dateUtils';
import type { Tournament } from '../../models/tournament';


export const SchedulePane = () => <Typography>Schedule</Typography>;

export default function TournamentContainer() {
  const { id } = useParams();
  const [t, setT] = useState<Tournament | null>(null);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const snap = await getDoc(doc(db, 'tournaments', id));
      if (snap.exists()) setT(snap.data() as Tournament);
    })();
  }, [id]);

  if (!t) return <DetailsSkeleton />;

  const dateBadge = formatDateRange(t.dateStart, t.dateEnd);
  const location = [t.city, t.state].filter(Boolean).join(', ');

  const NavItem = ({ to, label, end=false }: {to:string; label:string; end?:boolean}) => (
    <NavLink to={to} end={end} style={{ textDecoration: 'none' }}>
      {({ isActive }) => (
        <ListItemButton selected={isActive} sx={{ '&.Mui-selected': { bgcolor: 'action.selected' } }}>
          <ListItemText primary={label} />
        </ListItemButton>
      )}
    </NavLink>
  );

  return (
    <Grid2 container spacing={2}>
      {/* Left rail */}
      <Grid2 size={{ xs: 12, md: 3, lg: 2 }}>
        <Paper
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
            borderRadius: 2,
          }}
        >
          <List component="nav" disablePadding>
            <NavItem to="." label="Tournament Overview" end />
            <NavItem to="squads" label="Squads" />
            <NavItem to="schedule" label="Schedule" />
            <NavItem to="standings" label="Standings" />
            <NavItem to="score" label="My Score" />
          </List>
        </Paper>
      </Grid2>

      {/* Main */}
      <Grid2 size={{ xs: 12, md: 9, lg: 10 }}>
        <Paper
          sx={{
            p: 2,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
            borderRadius: 2,
          }}
        >

          {/* Header (always visible) */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'flex-start' }}
            rowGap={1}
          >
            <Box>
              <Typography variant="h5" fontWeight={800}>{t.title}</Typography>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5, flexWrap: 'wrap' }} useFlexGap>
                <Typography variant="subtitle2" color="text.secondary">{t.clubName || ''}</Typography>
                {location && <Typography variant="subtitle2" color="text.secondary">/ {location}</Typography>}
              </Stack>
            </Box>

            {/* chips + edit */}
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
              sx={{ mt: { xs: 1, sm: 0 } }}
            >
              {t.sanctioningBody && <Chip size="small" label={t.sanctioningBody} />}
              {t.status && <Chip size="small" color="primary" label={t.status} />}

              {/* date chip with ellipsis on tiny screens */}
              <Chip
                size="small"
                variant="outlined"
                label={dateBadge}
                sx={{
                  maxWidth: { xs: '100%', sm: 'unset' },
                  '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' }
                }}
              />

              <IconButton
                component={RouterLink}
                to={`/tournaments/${id}/edit`}
                aria-label="edit"
                sx={{ ml: 'auto' }} // keeps it at the end when wrapping
              >
                <EditIcon />
              </IconButton>
            </Stack>
          </Stack>

          <Divider sx={{ my: 2 }} />

          {/* Swappable content */}
          <Outlet context={{ t, id }} />
        </Paper>
      </Grid2>
    </Grid2>
  );
}

// ------------ Shared bits ------------
function DetailsSkeleton() {
  return (
    <Grid2 container spacing={2}>
      <Grid2 size={{ xs: 12, md: 3, lg: 2 }}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Skeleton height={40} />
          <Skeleton height={40} />
          <Skeleton height={40} />
        </Paper>
      </Grid2>
      <Grid2 size={{ xs: 12, md: 9, lg: 10 }}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Skeleton variant="text" height={40} width={400} />
          <Skeleton height={20} width={260} />
          <Divider sx={{ my: 2 }} />
          <Skeleton variant="rectangular" height={120} />
          <Divider sx={{ my: 2 }} />
          <Skeleton variant="rectangular" height={200} />
        </Paper>
      </Grid2>
    </Grid2>
  );
}
