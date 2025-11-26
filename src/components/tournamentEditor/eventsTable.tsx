import {
  Button,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import type { TournamentEvent } from "../../models/tournament";

type EventsTableProps = {
  events: TournamentEvent[];
  autoTotal: number;
  totalTargets?: number;
  onAddEvent: () => void;
  onRemoveEvent: (id: string) => void;
  onChangeEvent: (id: string, patch: Partial<TournamentEvent>) => void;
};

export function EventsTable({
  events,
  autoTotal,
  totalTargets,
  onAddEvent,
  onRemoveEvent,
  onChangeEvent,
}: EventsTableProps) {
  return (
    <>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 1 }}
      >
        <Typography variant="h6">Events</Typography>
        <Button
          startIcon={<AddIcon />}
          variant="contained"
          onClick={onAddEvent}
        >
          Add event
        </Button>
      </Stack>

      <Table
        size="small"
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 1,
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell width={120}>Targets</TableCell>
            <TableCell width={140}>Price</TableCell>
            <TableCell>Squads URL</TableCell>
            <TableCell width={64}></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {events.map((e) => (
            <TableRow key={e.id}>
              <TableCell>
                <TextField
                  variant="standard"
                  fullWidth
                  value={e.name}
                  onChange={(ev) =>
                    onChangeEvent(e.id, { name: ev.target.value })
                  }
                />
              </TableCell>
              <TableCell>
                <TextField
                  variant="standard"
                  type="number"
                  fullWidth
                  value={e.targets}
                  onChange={(ev) =>
                    onChangeEvent(e.id, {
                      targets: Number(ev.target.value || 0),
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <TextField
                  variant="standard"
                  type="number"
                  fullWidth
                  inputProps={{ step: "0.01" }}
                  value={e.price}
                  onChange={(ev) =>
                    onChangeEvent(e.id, {
                      price: Number(ev.target.value || 0),
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <TextField
                  variant="standard"
                  fullWidth
                  type="url"
                  placeholder="https://…/squads"
                  value={e.squadsUrl ?? ""}
                  onChange={(ev) =>
                    onChangeEvent(e.id, { squadsUrl: ev.target.value })
                  }
                />
              </TableCell>
              <TableCell align="right">
                <IconButton onClick={() => onRemoveEvent(e.id)}>
                  <DeleteIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Typography variant="body2" sx={{ mt: 1 }}>
        Auto total from events: <b>{autoTotal}</b> targets{" "}
        {totalTargets ? `(overridden by ${totalTargets})` : ""}
      </Typography>
    </>
  );
}
