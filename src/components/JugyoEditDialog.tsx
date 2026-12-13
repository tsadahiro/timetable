import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,  // 追加
  TextField,
  MenuItem,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Autocomplete,
} from "@mui/material";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";

export default function JugyoEditDialog({
  open,
  onClose,
  jugyo,
  onSaved,
  isNew = false,
  teachers = [],
  kamokus = [],
  terms = [],
  wdays = [],
  departments = [],
  selectedDepartmentId = null,
}: {
  open: boolean;
  onClose: () => void;
  jugyo: any;
  onSaved: (
    jugyo: any | null,
    deleted?: boolean
  ) => void | Promise<void>;
  //onSaved: (jugyo: any | null, deleted?: boolean) => void; // 👈 削除対応
  isNew?: boolean;
  teachers: any[];
  kamokus: any[];
  terms: any[];
  wdays: any[];
  departments?: any[];
  selectedDepartmentId?: number | null;
}) {
  const [current, setCurrent] = useState<any>(jugyo || {});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  
  useEffect(() => {
    setCurrent({
      ...(jugyo || {}),
      department_id:
      jugyo?.department_id ??
      selectedDepartmentId ??
      null,
    });
  }, [jugyo, selectedDepartmentId]);

  const handleDelete = async () => {
    if (!current.id) return;
    const ok = window.confirm("この授業を削除してもよろしいですか？");
    if (!ok) return;

    const { error } = await supabase.from("jugyos").delete().eq("id", current.id);
    if (error) {
      alert("削除に失敗しました。");
      console.error(error);
    } else {
      await onSaved(null, true); // 👈 親に削除完了を通知
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{isNew ? "新規授業の作成" : "授業を編集"}</DialogTitle>
      <DialogContent>
        <TextField
          margin="dense"
          label="年度"
          type="number"
          fullWidth
          value={current.year ?? ""}
          onChange={(e) =>
            setCurrent({ ...current, year: Number(e.target.value) })
          }
        />

        <TextField
          select
          margin="dense"
          label="学期"
          fullWidth
          value={current.term_id ?? ""}
          onChange={(e) =>
            setCurrent({ ...current, term_id: Number(e.target.value) })
          }
        >
          {terms.map((tm) => (
            <MenuItem key={tm.id} value={tm.id}>
              {tm.name + "(" + tm.year + ")"}
            </MenuItem>
          ))}
        </TextField>

	<TextField
	  select
	  margin="dense"
	  label="対象学科"
	  fullWidth
	  value={current.department_id ?? ""}
	  onChange={(e) =>
	    setCurrent({
	      ...current,
	      department_id: e.target.value === "" ? null : Number(e.target.value),
	    })
	  }
	>
	  <MenuItem value="">
	    未指定
	  </MenuItem>
	  
	  {departments.map((d) => (
	    <MenuItem key={d.id} value={d.id}>
	      {d.abbr ?? d.name}
	    </MenuItem>
	  ))}
	</TextField>

	<Autocomplete
	  options={teachers}
	  value={
	  teachers.find(
	    (t) => t.id === current.teacher_id
	  ) ?? null
	  }
	  onChange={(_, newValue) =>
	    setCurrent({
	      ...current,
	      teacher_id: newValue?.id ?? null,
	    })
	  }
	  getOptionLabel={(t) =>
	    `${t.fname ?? ""} ${t.gname ?? ""}`.trim()
	  }
	  
	  filterOptions={(options, state) => {
	    const q = state.inputValue.toLowerCase();

	    return options.filter((t) => {
	      const text = [
		t.fname,
		t.gname,
		t.fyomi,
		t.gyomi,
	      ]
		.filter(Boolean)
		.join(" ")
		.toLowerCase();

	      return text.includes(q);
	    });
	  }}
	  
	  isOptionEqualToValue={(option, value) =>
	    option.id === value.id
	  }
	  renderInput={(params) => (
	    <TextField
	      {...params}
	      label="担当教員"
	      fullWidth
	    />
	  )}
	/>
	<Autocomplete
	  options={kamokus}
	  value={
	  kamokus.find(
	    (k: any) => k.id === current.kamoku_id
	  ) ?? null
	  }
	  onChange={(_, newValue) => {
	    setCurrent({
	      ...current,
	      kamoku_id: newValue?.id ?? null,
	      // 科目が決まれば学科も自動で合わせるなら
	      department_id:
			 newValue?.department_id ??
			 current.department_id,
	    });
	  }}
	  getOptionLabel={(k: any) =>
	    k.name ?? ""
	  }
	  isOptionEqualToValue={(option, value) =>
	    option.id === value.id
	  }
	  renderInput={(params) => (
	    <TextField
	      {...params}
	      label="科目"
	      fullWidth
	    />
	  )}
	/>

	<TextField
	  select
	  margin="dense"
	  label="曜日"
	  fullWidth
	  value={current.wday_id ?? ""}
	  onChange={(e) =>
	    setCurrent({
	      ...current,
	      wday_id:
          e.target.value === ""
          ? null
          : Number(e.target.value),
	    })
	  }
	>
	  <MenuItem value="">
	    未定
	  </MenuItem>

	  {wdays.map((w) => (
	    <MenuItem key={w.id} value={w.id}>
	      {w.name}
	    </MenuItem>
	  ))}
	</TextField>	

        <TextField
	  select
          margin="dense"
          label="時限"
          type="number"
          fullWidth
          value={current.period ?? ""}
          onChange={(e) =>
	    setCurrent({
	      ...current,
	      period: e.target.value === ""
		    ? null
		    : Number(e.target.value),
	    })
          }
    >
	  <MenuItem value="">
	    未定
	  </MenuItem>
	  <MenuItem value={1}>
	    1
	  </MenuItem>
	  <MenuItem value={2}>
	    2
	  </MenuItem>
	  <MenuItem value={3}>
	    3
	  </MenuItem>
	  <MenuItem value={4}>
	    4
	  </MenuItem>
	  <MenuItem value={5}>
	    5
	  </MenuItem>
	  <MenuItem value={6}>
	    6
	  </MenuItem>
	  
	</TextField>

	
	<TextField
	  margin="dense"
	  label="回数"
	  type="number"
	  fullWidth
	  value={current.kaisuu ?? "8"}
	  onChange={(e) =>
	    setCurrent({ ...current, kaisuu: Number(e.target.value) })
	  }
	/>

	<TextField
	  margin="dense"
	  label="コメント"
	  fullWidth
	  multiline
	  minRows={3}
	  value={current.comment ?? ""}
	  onChange={(e) =>
	    setCurrent({
	      ...current,
	      comment: e.target.value,
	    })
	  }
	/>

	<FormGroup row sx={{ mt: 1 }}>
	  <FormControlLabel
	    control={
	      <Checkbox
		checked={current.excercise ?? false}
		onChange={(e) =>
		  setCurrent({
		    ...current,
		    excercise: e.target.checked,
		  })
		}
	      />
	    }
	    label="この時限は演習枠"
	  />

	  <FormControlLabel
	    control={
	      <Checkbox
		checked={current.exception ?? false}
		onChange={(e) =>
		  setCurrent({
		    ...current,
		    exception: e.target.checked,
		  })
		}
	      />
	    }
	    label="例外"
	  />

	  <FormControlLabel
	    control={
	      <Checkbox
		checked={current.confirmed ?? false}
		onChange={(e) =>
		  setCurrent({
		    ...current,
		    confirmed: e.target.checked,
		  })
		}
	      />
	    }
	    label="決定"
	  />
	</FormGroup>	

	{current.exception && (
	  <TextField
	    label="例外理由"
	    value={current.notes ?? ""}
	    onChange={(e) =>
	      setCurrent({
		...current,
		notes: e.target.value,
	      })
	    }
	    multiline
	    minRows={2}
	    fullWidth
	    margin="normal"
	  />
	)}
	{saveError && (
	  <Alert severity="error" sx={{ mt: 2 }}>
	    保存できませんでした：{saveError}
	  </Alert>
	)}	
      </DialogContent>

      
      <DialogActions>
        {!isNew && (
          <Button color="error" onClick={handleDelete}>
            削除
          </Button>
        )}
        <Button onClick={onClose}>キャンセル</Button>
	<Button
	  variant="contained"
	  disabled={saving}
	  onClick={async () => {
	    if (saving) return;

	    setSaving(true);
	    setSaveError(null);

	    try {
	      await onSaved(current);
	      onClose();
	    } catch (error: unknown) {
	      console.error("JugyoEditDialog save failed:", error);

	      const message =
		error instanceof Error
		? error.message
		: error &&
		typeof error === "object" &&
		"message" in error
		? String(error.message)
		: "保存できませんでした。";

	      setSaveError(message);
	    } finally {
	      setSaving(false);
	    }
	  }}
	>
	  {saving ? "保存中..." : isNew ? "作成" : "保存"}
	</Button>

	{/*
	<Button
	  variant="contained"
	  onClick={async () => {
	    try {
	      await onSaved(current);
	      onClose();
	    } catch (error: unknown) {
	      const message =
		error &&
		typeof error === "object" &&
		"message" in error
		? String(error.message)
		: "授業の保存に失敗しました。";
	      alert(`保存できませんでした。\n${message}`);
	    }
	  }}
	>
	  {isNew ? "作成" : "保存"}
	</Button>
	  */}
	
      </DialogActions>
    </Dialog>
  );
}
