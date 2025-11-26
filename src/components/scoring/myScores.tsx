import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  TextField,
  Button,
  Stack,
  LinearProgress,
  Alert,
  IconButton,
  Dialog,
  Tooltip,
  Chip,
} from "@mui/material";
import ImageIcon from "@mui/icons-material/Image";
import { useAuthState } from "react-firebase-hooks/auth";
import { getAuth } from "firebase/auth";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import ScorecardCapture from "./scanscorecard";
import { useMyTournamentScores } from "../../hooks/useMyTournamentScores";
import { useSaveScores } from "../../hooks/useSaveScores";
import {
  ScoreImageMap,
  EventReg,
} from "../../models/scoreTypes";

export default function MyScore() {
  const { id: tournamentId } = useParams<{ id: string }>();
  const auth = getAuth();
  const [user] = useAuthState(auth);

  const { events, scores, setScores, loading, error: loadError } =
    useMyTournamentScores(tournamentId, user);

  const [images, setImages] = useState<ScoreImageMap>({});
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);

  const {
    save,
    saving,
    ok,
    error: saveError,
  } = useSaveScores({
    tournamentId,
    user,
    events,
    scores,
    images,
  });

  const error = loadError || saveError || null;

  const handleTotalChange = (eventId: string, value: number, max: number) => {
    const clamped = Math.max(
      0,
      Math.min(Number.isNaN(value) ? 0 : value, max)
    );
    setScores((prev) => ({
      events: {
        ...prev.events,
        [eventId]: {
          ...(prev.events[eventId] ?? { updatedAt: Date.now() }),
          total: clamped,
          updatedAt: Date.now(),
        },
      },
    }));
  };

  const overMax = (ev: EventReg) => {
    const s = scores.events[ev.id];
    if (!s) return false;
    return (s.total ?? 0) > ev.targets;
  };

  const overall = useMemo(
    () =>
      events.reduce(
        (sum, e) => sum + (scores.events[e.id]?.total ?? 0),
        0
      ),
    [events, scores]
  );

  const max = useMemo(
    () => events.reduce((sum, e) => sum + (e.targets || 0), 0),
    [events]
  );

  const content = useMemo(() => {
    if (loading) return <LinearProgress />;

    if (!events.length)
      return (
        <Alert severity="info">
          No registered events found for this tournament.
        </Alert>
      );

    return (
      <Stack spacing={2}>
        {events.map((ev) => {
          const s = scores.events[ev.id] ?? { total: 0 };

          return (
            <Card key={ev.id} variant="outlined">
              <CardHeader
                title={
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Typography variant="h6">{ev.name}</Typography>
                    {s.imageUrl && (
                      <Tooltip title="View scorecard">
                        <IconButton
                          size="small"
                          edge="end"
                          onClick={() => setViewerUrl(s.imageUrl!)}
                        >
                          <ImageIcon fontSize="small" sx={{ color: "#1976d2" }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                }
                action={
                  <TextField
                    size="small"
                    type="number"
                    label={`Total (≤${ev.targets})`}
                    value={s.total ?? 0}
                    inputProps={{ min: 0, max: ev.targets }}
                    onChange={(e) =>
                      handleTotalChange(
                        ev.id,
                        Number(e.target.value || 0),
                        ev.targets
                      )
                    }
                    sx={{ width: 90 }}
                  />
                }
                sx={{ "& .MuiCardHeader-action": { alignSelf: "center" } }}
              />
              <CardContent sx={{ pt: 0 }}>
                {overMax(ev) && (
                  <Alert severity="warning">
                    {ev.name}: total exceeds max targets ({ev.targets}).
                  </Alert>
                )}

                <ScorecardCapture
                  onImageChange={(file) =>
                    setImages((prev) => ({ ...prev, [ev.id]: file }))
                  }
                  onSubmit={(data) => {
                    const total = data.grand_total ?? data.stations.reduce((s, st) => s + (st.total ?? 0), 0);
                    handleTotalChange(ev.id, total, ev.targets);
                  }}
                />
              </CardContent>
            </Card>
          );
        })}

        <Box>
          <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save My Scores"}
          </Button>
          {ok && (
            <Typography sx={{ ml: 2 }} color="success.main">
              {ok}
            </Typography>
          )}
          {error && (
            <Typography sx={{ ml: 2 }} color="error.main">
              {error}
            </Typography>
          )}
        </Box>
      </Stack>
    );
  }, [events, scores, loading, saving, ok, error]);

  return (
    <Box>
      <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          Overall Score
        </Typography>
        <Chip
          label={`${overall} / ${max}`}
          color={overall === max ? "success" : "default"}
        />
      </Box>

      {content}

      <Dialog
        open={!!viewerUrl}
        onClose={() => setViewerUrl(null)}
        maxWidth="md"
        fullWidth
      >
        <Box sx={{ p: 2 }}>
          {viewerUrl && (
            <img
              src={viewerUrl}
              alt="scorecard"
              style={{ width: "100%", display: "block" }}
            />
          )}
        </Box>
      </Dialog>
    </Box>
  );
}
