import { useEffect, useMemo, useState } from "react";
import {
  Box, Paper, Stack, Typography, TextField, InputAdornment, MenuItem,
  Table, TableHead, TableRow, TableCell, TableBody, Chip, CircularProgress,
  IconButton, Tooltip, Button
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { useParams, Link as RouterLink } from "react-router-dom";
import { doc, updateDoc} from "firebase/firestore";
import { db } from "../../firebaseConfig";
import AdminRegistrationsPanel from "../tournamentRegistration/adminRegistrationsPanel";
import type { Registration } from "../../models/registration";
import { asDate } from "../../utils/dateUtils";
import { listenRegistrations } from "../../services/registrations.service";


export default function TournamentEntrants() {
  const { id } = useParams(); // tournament id
  const [rows, setRows] = useState<Registration[]>([]);
  const [qText, setQText] = useState("");
  const [status, setStatus] = useState<"ALL" | Registration["status"]>("ALL");
  const [refreshKey, setRefreshKey] = useState(0); // force resubscribe if needed

  useEffect(() => {
    if (!id) return;
    return listenRegistrations(id, setRows);
  }, [id, refreshKey]);

  const filtered = useMemo(() => {
    const q = qText.trim().toLowerCase();
    return (rows || [])
      .filter((r) => status === "ALL" || r.status === status)
      .filter(
        (r) =>
          !q ||
          r.email.toLowerCase().includes(q) ||
          (r.name || "").toLowerCase().includes(q)
      );
  }, [rows, qText, status]);

  const totals = useMemo(() => {
    const paid = filtered.filter((r) => r.status === "paid").reduce((s, r) => s + (Number(r.total) || 0), 0);
    const pending = filtered.filter((r) => r.status === "pending").reduce((s, r) => s + (Number(r.total) || 0), 0);
    return { count: filtered.length, paid, pending };
  }, [filtered]);

  async function setRegStatus(regId: string, next: Registration["status"]) {
    if (!id) return;
    await updateDoc(doc(db, "tournaments", id, "registrations", regId), { status: next });
  }

  if (!id) return <Box sx={{ p: 3 }}>No tournament id.</Box>;

  return (
    <Box>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={800}>Entrants</Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            select size="small" label="Status" value={status}
            onChange={(e) => setStatus(e.target.value as any)} sx={{ minWidth: 160 }}
          >
            <MenuItem value="ALL">All</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="paid">Paid</MenuItem>
            <MenuItem value="comped">Comped</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
          </TextField>

          <TextField
            size="small" placeholder="Search email or name" value={qText}
            onChange={(e) => setQText(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
            sx={{ minWidth: 260 }}
          />

          <Tooltip title="Resubscribe">
            <IconButton onClick={() => setRefreshKey((k) => k + 1)}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Paper variant="outlined">
        {!rows ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            <CircularProgress />
            <Typography sx={{ mt: 1 }}>Loading registrations…</Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ p: 1.5, display: "flex", gap: 2, flexWrap: "wrap" }}>
              <AdminRegistrationsPanel tournamentId={id} />
              <Chip label={`Entrants: ${totals.count}`} />
              <Chip color="success" label={`Paid $${totals.paid.toFixed(2)}`} />
              <Chip color="warning" label={`Pending $${totals.pending.toFixed(2)}`} />
            </Box>

            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Registered</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Events</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id} hover>
                    <TableCell>{asDate(r.createdAt)}</TableCell>
                    <TableCell>{r.name || "-"}</TableCell>
                    <TableCell>{r.email}</TableCell>
                    <TableCell>
                      {(r.events || []).map((e) => e.name).join(", ")}
                    </TableCell>
                    <TableCell align="right">${Number(r.total || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={
                          r.status === "paid" ? "success" :
                          r.status === "pending" ? "warning" :
                          r.status === "comped" ? "info" : "default"
                        }
                        label={r.status}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {/* Quick status toggles (optional) */}
                        {r.status !== "paid" && (
                          <Button size="small" onClick={() => setRegStatus(r.id, "paid")}>Mark Paid</Button>
                        )}
                        {r.status !== "pending" && (
                          <Button size="small" onClick={() => setRegStatus(r.id, "pending")}>Mark Pending</Button>
                        )}
                        <Tooltip title="Open registration doc (for debugging)">
                          <IconButton
                            size="small"
                            component={RouterLink}
                            to={`/tournaments/${id}/registrations/${r.id}`}
                          >
                            <OpenInNewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}

                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <Box sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>
                        No entrants match your filters.
                      </Box>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </>
        )}
      </Paper>
    </Box>
  );
}
