import { useOutletContext } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import Grid2 from "@mui/material/Grid";
import { formatDate } from "../../utils/dateUtils";
import type { Tournament } from "../../models/tournament";
import { useEffect, useState } from "react";
import { getAuth } from "firebase/auth";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { query, collection, where, getDocs } from "firebase/firestore";
import { db } from "../../firebaseConfig";
import RegisterDialog from "../tournamentRegistration/registerDialog";

type Ctx = { t: Tournament; id: string };

export default function OverviewPane() {
  const { t, id } = useOutletContext<Ctx>();
  const [open, setOpen] = useState(false);

  const auth = getAuth();
  const [isRegistered, setIsRegistered] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const u = auth.currentUser;
      if (!u) return;

      const qRef = query(
        collection(db, "tournaments", id, "registrations"),
        where("userId", "==", u.uid)
      );
      const snap = await getDocs(qRef);
      setIsRegistered(!snap.empty);
    })();
  }, [id, auth]);

  return (
    <>
      {/* Registration + Tournament details */}
      <Grid2 container spacing={2}>
        <Grid2 size={{ xs: 12, md: 6 }}>
          <Section title="REGISTRATION DETAILS">
            <Stack spacing={1}>
              {isRegistered ? (
                <Chip
                  color="success"
                  icon={<CheckCircleOutlineIcon />}
                  label="You're registered"
                  sx={{ alignSelf: "flex-start" }}
                />
              ) : (
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => setOpen(true)}
                >
                  Register
                </Button>
              )}
              {t.registrationEnds && (
                <Row
                  label="Registration ends"
                  value={formatDate(t.registrationEnds)}
                />
              )}
              {t.refundDeadline && (
                <Row
                  label="Refund deadline"
                  value={formatDate(t.refundDeadline)}
                />
              )}
              {t.questionsEmail && (
                <Row
                  label="Questions"
                  value={t.questionsEmail}
                  link={`mailto:${t.questionsEmail}`}
                />
              )}
            </Stack>
          </Section>
        </Grid2>

        <Grid2 size={{ xs: 12, md: 6 }}>
          <Section title="TOURNAMENT DETAILS">
            <Stack spacing={0.5}>
              {t.address1 && <Row label="Address" value={t.address1} />}
              <Row
                label="City/State/Zip"
                value={[t.city, t.state, t.zip]
                  .filter(Boolean)
                  .join(", ")}
              />
              {t.phone && (
                <Row label="Phone" value={t.phone} link={`tel:${t.phone}`} />
              )}
              {t.website && (
                <Row label="Website" value={t.website} link={t.website} />
              )}
            </Stack>
          </Section>
        </Grid2>
      </Grid2>

      <Divider sx={{ my: 2 }} />

      <Section title="EVENTS">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Event</TableCell>
              <TableCell width={120}>Targets</TableCell>
              <TableCell width={140}>Regular Price</TableCell>
              <TableCell width={120} />
            </TableRow>
          </TableHead>
          <TableBody>
            {t.events?.map((e) => (
              <TableRow key={e.id}>
                <TableCell>{e.name}</TableCell>
                <TableCell>{e.targets}</TableCell>
                <TableCell>${Number(e.price).toFixed(2)}</TableCell>
                <TableCell align="right">
                  {e.squadsUrl && (
                    <Button
                      size="small"
                      variant="outlined"
                      component="a"
                      href={e.squadsUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Squads
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      {(t.lat && t.lng) || t.address1 || t.city || t.zip ? (
        <Box sx={{ mt: 2 }}>
          <Section title="MAP">
            <Box
              sx={{
                position: "relative",
                pt: "56.25%",
                borderRadius: 1,
                overflow: "hidden",
              }}
            >
              <iframe
                title="map"
                src={
                  t.lat && t.lng
                    ? `https://www.google.com/maps?q=${t.lat},${t.lng}&z=12&output=embed`
                    : `https://www.google.com/maps?q=${encodeURIComponent(
                        [t.address1, t.city, t.state, t.zip]
                          .filter(Boolean)
                          .join(", ")
                      )}&z=12&output=embed`
                }
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  border: 0,
                }}
                loading="lazy"
              />
            </Box>
          </Section>
        </Box>
      ) : null}

      <RegisterDialog
        open={open}
        onClose={() => setOpen(false)}
        tournamentId={id}
        events={(t.events || []).map((e) => ({
          eventId: e.id,
          name: e.name,
          price: e.price,
          targets: e.targets,
        }))}
        onRegistered={() => setIsRegistered(true)}
      />
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography
        variant="subtitle1"
        fontWeight={800}
        sx={{ mb: 1 }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function Row({
  label,
  value,
  link,
}: {
  label: string;
  value?: string;
  link?: string;
}) {
  if (!value) return null;

  const content = link ? (
    <a href={link} target="_blank" rel="noreferrer">
      {value}
    </a>
  ) : (
    value
  );

  return (
    <Stack direction="row" spacing={1}>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ minWidth: 160 }}
      >
        {label}
      </Typography>
      <Typography variant="body2">{content}</Typography>
    </Stack>
  );
}
