// src/components/StandardCountEditor.tsx
// TantoTableの科目見出しに置く標準数編集UI。
import { Box, Button, IconButton, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import type { StandardCount } from "./useStandardClassCounts";

type Props = {
  kamokuName: string;
  standard: StandardCount;
  isOverride: boolean;
  disabled: boolean;
  onChange: (field: keyof StandardCount, delta: number) => void;
  onReset: () => void;
};

export default function StandardCountEditor({
  kamokuName, standard, isOverride, disabled, onChange, onReset,
}: Props) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.3, minWidth: 210 }}>
      <Typography variant="caption" color="text.secondary">
        標準クラス数 {isOverride ? "（例外設定）" : "（原則）"}
      </Typography>
      {([ ["講義", "lecture_count"], ["演習", "exercise_count"] ] as const).map(
        ([label, field]) => (
          <Box key={field} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Typography variant="body2" sx={{ width: 34 }}>{label}</Typography>
            <IconButton
              size="small"
              aria-label={`${kamokuName} ${label}標準数を減らす`}
              disabled={disabled || standard[field] === 0}
              onClick={() => onChange(field, -1)}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
            <Typography variant="body2" sx={{ minWidth: 15, textAlign: "center", fontWeight: 600 }}>
              {standard[field]}
            </Typography>
            <IconButton
              size="small"
              aria-label={`${kamokuName} ${label}標準数を増やす`}
              disabled={disabled}
              onClick={() => onChange(field, 1)}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Box>
        )
      )}
      {isOverride && (
        <Button size="small" variant="text" startIcon={<RestartAltIcon />}
          disabled={disabled} onClick={onReset}>
          原則に戻す
        </Button>
      )}
    </Box>
  );
}
