import {
  Button,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  TextField,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import type { Category } from "../../models/tournament";

type CategoriesTableProps = {
  categories: Category[];
  onAddCategory: () => void;
  onRemoveCategory: (id: string) => void;
  onChangeCategory: (id: string, patch: Partial<Category>) => void;
};

export function CategoriesTable({
  categories,
  onAddCategory,
  onRemoveCategory,
  onChangeCategory,
}: CategoriesTableProps) {
  return (
    <>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Custom Categories
      </Typography>

      <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
        <Button
          startIcon={<AddIcon />}
          variant="outlined"
          onClick={onAddCategory}
        >
          Add category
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
            <TableCell>Category</TableCell>
            <TableCell width={64}></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {categories.map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                <TextField
                  variant="standard"
                  fullWidth
                  placeholder='e.g. "4yr Male HOA"'
                  value={c.label}
                  onChange={(ev) =>
                    onChangeCategory(c.id, { label: ev.target.value })
                  }
                />
              </TableCell>
              <TableCell align="right">
                <IconButton onClick={() => onRemoveCategory(c.id)}>
                  <DeleteIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
