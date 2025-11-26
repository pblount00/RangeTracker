import { Box, Paper, Table, TableHead, TableRow, TableCell, TableBody, Tabs, Tab, Dialog, Tooltip, IconButton } from '@mui/material';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebaseConfig';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ImageIcon from '@mui/icons-material/Image';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CloseIcon from '@mui/icons-material/Close';


type EventEntry = {
  eventId: string;
  eventName: string;
  userId: string;
  userName: string;
  total: number;
  imageUrl?: string;
};
type TEvent = { id: string; name: string };
type TournamentDoc = { events?: TEvent[] };

export default function TournamentStandings() {
  const { id } = useParams();
  const [byEvent, setByEvent] = useState<Record<string, EventEntry[]>>({});
  const [overall, setOverall] = useState<EventEntry[]>([]);
  const [eventNames, setEventNames] = useState<Record<string, string>>({});
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [tab, setTab] = useState('overall');
  const [rotation, setRotation] = useState<number>(0);

  useEffect(() => {
    (async () => {
      if (!id) return;

      // Fetch tournament events for name mapping
      const tSnap = await getDoc(doc(db, 'tournaments', id));
      if (tSnap.exists()) {
        const t = tSnap.data() as TournamentDoc;
        const map: Record<string, string> = {};
        (t.events ?? []).forEach(e => e?.id && (map[e.id] = e.name ?? e.id));
        setEventNames(map);
      }

      // Fetch all scores
      const snap = await getDocs(collection(db, 'tournaments', id, 'scores'));
      const eventMap: Record<string, EventEntry[]> = {};
      const overallArr: EventEntry[] = [];

      for (const docSnap of snap.docs) {
        const data = docSnap.data() as any;
        const userId = docSnap.id;
        const userSnap = await getDoc(doc(db, 'users', userId));
        const userName = userSnap.exists()
          ? `${userSnap.data().firstName ?? ''} ${userSnap.data().lastName ?? ''}`.trim()
          : 'Unknown';

        const events = data.events ?? {};
        let totalAll = 0;

        for (const [eventId, eData] of Object.entries(events)) {
          const event = eData as any;
          const total = event.total ?? 0;
          totalAll += total;
          const entry: EventEntry = {
            eventId,
            eventName: eventNames[eventId] ?? event.name ?? eventId,
            userId,
            userName,
            total,
            imageUrl: event.imageUrl,
          };
          (eventMap[eventId] ??= []).push(entry);
        }

        overallArr.push({
          eventId: 'overall',
          eventName: 'Overall',
          userId,
          userName,
          total: totalAll,
        });
      }

      Object.values(eventMap).forEach(arr => arr.sort((a, b) => b.total - a.total));
      overallArr.sort((a, b) => b.total - a.total);

      setByEvent(eventMap);
      setOverall(overallArr);
    })();
  }, [id]);

  const openImage = async (pathOrUrl?: string) => {
    if (!pathOrUrl) return;
    const url = pathOrUrl.startsWith('http')
      ? pathOrUrl
      : await getDownloadURL(ref(storage, pathOrUrl));
    setViewerUrl(url);
  };

  const rotateLeft = () => setRotation((r) => (r - 90 + 360) % 360);
  const rotateRight = () => setRotation((r) => (r + 90) % 360);
  const resetView = () => { setRotation(0); };

  const renderTable = (entries: EventEntry[]) => (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Rank</TableCell>
          <TableCell>Participant</TableCell>
          <TableCell>Score</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {entries.map((e, i) => (
          <TableRow key={`${e.userId}-${e.eventId}`}>
            <TableCell>{i + 1}</TableCell>
            <TableCell>{e.userName}</TableCell>
            <TableCell>
              {e.total}
              {e.imageUrl && (
                <Tooltip title="View scorecard">
                  <IconButton size="small" onClick={() => openImage(e.imageUrl)}>
                    <ImageIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  // Create tab list dynamically
  const tabItems = [
    { id: 'overall', label: 'Overall' },
    ...Object.keys(byEvent).map((eid) => ({
      id: eid,
      label: eventNames[eid] ?? byEvent[eid]?.[0]?.eventName ?? eid,
    })),
  ];

  return (
    <Box>
      {/* Tabs Header */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 2 }}
      >
        {tabItems.map((t) => (
          <Tab key={t.id} value={t.id} label={t.label} />
        ))}
      </Tabs>

      {/* Active Table */}
      <Paper variant="outlined">
        {tab === 'overall'
          ? renderTable(overall)
          : renderTable(byEvent[tab] ?? [])}
      </Paper>

      {/* Image Dialog */}
        <Dialog
        open={!!viewerUrl}
        onClose={() => setViewerUrl(null)}
        maxWidth="md"
        fullWidth
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderBottom: '1px solid #eee' }}>
          <IconButton size="small" onClick={rotateLeft}><RotateLeftIcon /></IconButton>
          <IconButton size="small" onClick={rotateRight}><RotateRightIcon /></IconButton>
          <IconButton size="small" onClick={resetView}><RestartAltIcon /></IconButton>
          <Box sx={{ flex: 1 }} />
          {viewerUrl && (
            <Tooltip title="Open original in new tab">
              <IconButton size="small" component="a" href={viewerUrl} target="_blank" rel="noreferrer">
                <OpenInNewIcon />
              </IconButton>
            </Tooltip>
          )}
          <IconButton size="small" onClick={() => setViewerUrl(null)}><CloseIcon /></IconButton>
        </Box>

        <Box
          sx={{
            p: 0,
            height: { xs: '70vh', md: '80vh' },
            overflow: 'auto',
            display: 'grid',
            placeItems: 'center',
            bgcolor: '#fafafa',
          }}
        >
          {viewerUrl && (
            <img
              src={viewerUrl}
              alt="scorecard"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                display: 'block',
                transform: `rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                imageOrientation: 'from-image' as any, // EXIF-aware browsers auto-fix orientation
              }}
              onDoubleClick={rotateRight} // quick rotate on double click/tap
            />
          )}
        </Box>
      </Dialog>

    </Box>
  );
}
