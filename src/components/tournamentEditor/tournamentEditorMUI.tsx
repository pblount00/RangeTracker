import { useRef } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Stack,
  TextField,
  Typography,
  Alert,
  Chip,
  MenuItem,
  IconButton,
} from "@mui/material";
import Grid2 from "@mui/material/Grid";
import UploadIcon from "@mui/icons-material/Upload";
import ClearIcon from "@mui/icons-material/Clear";
import GroupIcon from "@mui/icons-material/Group";
import { Link as RouterLink } from "react-router-dom";

import { useTournamentEditor } from "../../hooks/useTournamentEditor";
import { CategoriesTable } from "./CategoriesTable";
import { EventsTable } from "./EventsTable";

type TournamentEditorProps = {
  initial?: Partial<Tournament>;
  onSaved?: (id: string) => void;
  docId?: string;
};

// If you don't already export Tournament from models here, import it:
import type { Tournament } from "../../models/tournament";

export default function TournamentEditorMUI({
  initial,
  onSaved,
  docId,
}: TournamentEditorProps) {
  const {
    form,
    setField,
    autoTotal,
    saving,
    error,
    headerPreview,
    setHeaderFile,
    clearHeaderImage,
    setEvent,
    addEvent,
    removeEvent,
    setCategory,
    addCategory,
    removeCategory,
    handleSave,
  } = useTournamentEditor({ initial, onSaved, docId });

  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleHeaderClick = () => fileRef.current?.click();

  const handleHeaderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setHeaderFile(f);
  };

  const handleClearHeader = () => {
    clearHeaderImage();
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <Stack spacing={2}>
      <Card>
        <CardHeader
          title="Tournament Editor"
          subheader="Create and publish a tournament"
        />
        <CardContent>
          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2, whiteSpace: "pre-wrap" }}
            >
              {error}
            </Alert>
          )}

          {/* Header Image */}
          <Grid2 container spacing={2} alignItems="center">
            <Grid2 size={{ xs: 12, md: 8 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Button
                  variant="outlined"
                  startIcon={<UploadIcon />}
                  onClick={handleHeaderClick}
                >
                  {headerPreview ? "Change header" : "Upload header image"}
                </Button>
                {headerPreview && (
                  <IconButton onClick={handleClearHeader}>
                    <ClearIcon />
                  </IconButton>
                )}
                <input
                  ref={fileRef}
                  hidden
                  type="file"
                  accept="image/*"
                  onChange={handleHeaderChange}
                />
                {headerPreview && <Chip label="Preview below" />}
              </Stack>
            </Grid2>
            {headerPreview && (
              <Grid2 size={{ xs: 12, md: 4 }}>
                <Box
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    p: 1,
                    borderRadius: 2,
                  }}
                >
                  {/* eslint-disable-next-line jsx-a11y/img-redundant-alt */}
                  <img
                    src={headerPreview}
                    alt="header preview"
                    style={{
                      width: "100%",
                      height: 120,
                      objectFit: "cover",
                      borderRadius: 8,
                    }}
                  />
                </Box>
              </Grid2>
            )}
          </Grid2>

          <Divider sx={{ my: 2 }} />

          {/* Basics */}
          <Grid2 container spacing={2}>
            <Grid2 size={{ xs: 12}}>
              <TextField
                label="Title"
                fullWidth
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                required
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                select
                label="Sanctioning"
                fullWidth
                value={form.sanctioningBody ?? ""}
                onChange={(e) =>
                  setField(
                    "sanctioningBody",
                    e.target.value as Tournament["sanctioningBody"]
                  )
                }
              >
                <MenuItem value="NSCA">NSCA</MenuItem>
                <MenuItem value="ATA">ATA</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
                <MenuItem value="">None</MenuItem>
              </TextField>
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                select
                label="Status"
                fullWidth
                value={form.status ?? "Upcoming"}
                onChange={(e) =>
                  setField("status", e.target.value as Tournament["status"])
                }
              >
                <MenuItem value="Upcoming">Upcoming</MenuItem>
                <MenuItem value="Open">Open</MenuItem>
                <MenuItem value="Closed">Closed</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
              </TextField>
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                type="date"
                label="Start date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.dateStart}
                onChange={(e) => setField("dateStart", e.target.value)}
                required
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                type="date"
                label="End date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.dateEnd}
                onChange={(e) => setField("dateEnd", e.target.value)}
                required
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                type="number"
                label="Total Targets (auto if blank)"
                fullWidth
                placeholder={String(autoTotal)}
                value={form.totalTargets ?? ""}
                onChange={(e) =>
                  setField(
                    "totalTargets",
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
              />
            </Grid2>
          </Grid2>

          <Divider sx={{ my: 2 }} />

          {/* Registration Details */}
          <Typography variant="h6" sx={{ mb: 1 }}>
            Registration Details
          </Typography>
          <Grid2 container spacing={2}>
            <Grid2 size={{ xs: 12, md: 4 }}>
              <TextField
                type="date"
                label="Registration ends"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.registrationEnds ?? ""}
                onChange={(e) =>
                  setField("registrationEnds", e.target.value)
                }
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 4 }}>
              <TextField
                type="date"
                label="Refund deadline"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.refundDeadline ?? ""}
                onChange={(e) =>
                  setField("refundDeadline", e.target.value)
                }
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 4 }}>
              <TextField
                type="email"
                label="Questions email"
                fullWidth
                value={form.questionsEmail ?? ""}
                onChange={(e) =>
                  setField("questionsEmail", e.target.value)
                }
              />
            </Grid2>
          </Grid2>

          <Divider sx={{ my: 2 }} />

          {/* Tournament Details */}
          <Typography variant="h6" sx={{ mb: 1 }}>
            Tournament Details
          </Typography>
          <Grid2 container spacing={2}>
            <Grid2 size={{ xs: 12, md: 4 }}>
              <TextField
                label="Club name"
                fullWidth
                value={form.clubName ?? ""}
                onChange={(e) => setField("clubName", e.target.value)}
                required
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                label="Phone"
                fullWidth
                value={form.phone ?? ""}
                onChange={(e) => setField("phone", e.target.value)}
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 5 }}>
              <TextField
                label="Club website"
                fullWidth
                type="url"
                placeholder="https://"
                value={form.website ?? ""}
                onChange={(e) => setField("website", e.target.value)}
              />
            </Grid2>
            <Grid2 size={{ xs: 12 }}>
              <TextField
                label="Address / PO Box"
                fullWidth
                value={form.address1 ?? ""}
                onChange={(e) => setField("address1", e.target.value)}
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 4 }}>
              <TextField
                label="City"
                fullWidth
                value={form.city ?? ""}
                onChange={(e) => setField("city", e.target.value)}
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 2 }}>
              <TextField
                label="State"
                fullWidth
                value={form.state ?? ""}
                onChange={(e) => setField("state", e.target.value)}
              />
            </Grid2>
            <Grid2 size={{ xs: 12, md: 3 }}>
              <TextField
                label="Zip"
                fullWidth
                value={form.zip ?? ""}
                onChange={(e) => setField("zip", e.target.value)}
              />
            </Grid2>
          </Grid2>

          <Divider sx={{ my: 2 }} />

          {/* Categories */}
          <CategoriesTable
            categories={form.categories ?? []}
            onAddCategory={addCategory}
            onRemoveCategory={removeCategory}
            onChangeCategory={setCategory}
          />

          <Divider sx={{ my: 2 }} />

          {/* Events */}
          <EventsTable
            events={form.events}
            autoTotal={autoTotal}
            totalTargets={form.totalTargets}
            onAddEvent={addEvent}
            onRemoveEvent={removeEvent}
            onChangeEvent={setEvent}
          />

          <Divider sx={{ my: 2 }} />

          {docId && (
            <Button
              component={RouterLink}
              to={`/tournaments/${docId}/entrants`}
              variant="outlined"
              startIcon={<GroupIcon />}
              sx={{ mb: 2 }}
            >
              Entrants
            </Button>
          )}

          <Stack direction="row" justifyContent="flex-end" spacing={1}>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save Tournament"}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
