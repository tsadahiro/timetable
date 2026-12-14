import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from "@mui/material";

type Teacher = {
  id: number;
  fname?: string | null;
  gname?: string | null;
};

type TeacherJugyo = {
  id: number;
  year: number;
  plan_id?: number | null;
  teacher_id: number | null;
  term_id?: number | null;
  wday_id?: number | null;
  period?: number | null;
  kaisuu?: number | null;
  kamokus?: { name?: string | null; department_id?: number | null } | null;
  terms?: { name?: string | null } | null;
  wdays?: { name?: string | null } | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  teacher: Teacher | null;
  year: number;
  planId: number | null;
  jugyos: TeacherJugyo[];
  departmentName?: Record<number, string>;
};

const weekdays = ["月", "火", "水", "木", "金"];
const periods = [1, 2, 3, 4, 5];
const termNames = ["第1", "第2", "第3", "第4"];

// Timetable_dragdrop_click_add_anywhere.tsx にある現在の「通年」表示条件に合わせる。
// 第2タームにも通年科目を表示する仕様に変えるときは、ここも変更する。
const appearsInTerm = (jugyoTerm: string | null | undefined, term: string) =>
  jugyoTerm === term || (jugyoTerm === "通年" && term !== "第2");

export default function TeacherScheduleDialog({
  open,
  onClose,
  teacher,
  year,
  planId,
  jugyos,
  departmentName = {},
}: Props) {
  const [tab, setTab] = useState(0);

  // 呼び出し側が全Planの授業を渡しても混ざらないようにする。
  const teacherJugyos =
    planId == null || teacher == null
      ? []
      : jugyos.filter(
          (j) =>
            j.year === year &&
            j.plan_id === planId &&
            j.teacher_id === teacher.id
        );

  const undecidedJugyos = teacherJugyos.filter(
    (j) => !j.terms?.name || !j.wdays?.name || j.period == null
  );

  const heading = teacher
    ? `${teacher.fname ?? ""} ${teacher.gname ?? ""} の担当授業（${year}年度）`
    : "担当授業";


  console.log("TeacherScheduleDialog", {
    teacher,
    year,
    planId,
    receivedCount: jugyos?.length,
    firstJugyo: jugyos?.[0],
    filteredCount: teacherJugyos.length,
  });

  console.table(
    jugyos.map((j: any) => ({
      id: j.id,
      year: j.year,
      plan_id: j.plan_id,
      teacher_id: j.teacher_id,
      course: j.kamokus?.name,
    }))
  );
  
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={tab === 0 ? "md" : "lg"}
    >
      <DialogTitle>{heading}</DialogTitle>
      <Box sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}>
        <Tabs value={tab} onChange={(_, newTab: number) => setTab(newTab)}>
          <Tab label="担当授業一覧" />
          <Tab label="時間割表" />
        </Tabs>
      </Box>

      <DialogContent dividers>
        {planId == null ? (
          <Typography color="text.secondary">
            Planが選択されていません。Planを選んでから開いてください。
          </Typography>
        ) : teacherJugyos.length === 0 ? (
          <Typography>該当授業なし</Typography>
        ) : tab === 0 ? (
          <>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>学科</TableCell>
                  <TableCell>科目</TableCell>
                  <TableCell>ターム</TableCell>
                  <TableCell>曜日</TableCell>
                  <TableCell>時限</TableCell>
                  <TableCell align="right">回数</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {teacherJugyos.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell>
                      {j.kamokus?.department_id != null
                        ? departmentName[j.kamokus.department_id] ?? ""
                        : ""}
                      {j.id}
                    </TableCell>
                    <TableCell>{j.kamokus?.name ?? ""}</TableCell>
                    <TableCell>{j.terms?.name ?? "未定"}</TableCell>
                    <TableCell>{j.wdays?.name ?? "未定"}</TableCell>
                    <TableCell>{j.period ?? "未定"}</TableCell>
                    <TableCell align="right">{j.kaisuu ?? "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Typography sx={{ mt: 2, textAlign: "right" }}>
              合計回数：
              <strong>
                {teacherJugyos.reduce((sum, j) => sum + (j.kaisuu ?? 0), 0)}
              </strong>
            </Typography>
          </>
        ) : (
          <Box>
            {termNames.map((termName) => (
              <Box key={termName} sx={{ mb: 3 }}>
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>
                  {termName}ターム
                </Typography>
                <Box sx={{ overflowX: "auto" }}>
                  <Table
                    size="small"
                    sx={{
                      minWidth: 720,
                      tableLayout: "fixed",
                      borderCollapse: "collapse",
                      "& td, & th": {
                        border: "1px solid",
                        borderColor: "divider",
                        verticalAlign: "top",
                      },
                    }}
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell align="center" sx={{ width: 100 }}>
                          曜日＼時限
                        </TableCell>
                        {periods.map((p) => (
                          <TableCell key={p} align="center">
                            {p}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {weekdays.map((day) => (
                        <TableRow key={day}>
                          <TableCell
                            align="center"
                            sx={{ fontWeight: "bold", bgcolor: "action.hover" }}
                          >
                            {day}
                          </TableCell>
                          {periods.map((period) => {
                            const classes = teacherJugyos.filter(
                              (j) =>
                                appearsInTerm(j.terms?.name, termName) &&
                                j.wdays?.name === day &&
                                Number(j.period) === period
                            );
                            return (
                              <TableCell key={period} sx={{ p: 0.5 }}>
                                {classes.map((j) => (
                                  <Paper
                                    key={j.id}
                                    variant="outlined"
                                    sx={{ p: 0.75, mb: 0.5, overflowWrap: "anywhere" }}
                                  >
                                    <Typography variant="caption" fontWeight="bold" display="block">
                                      {j.kamokus?.name ?? "科目未設定"}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" display="block">
                                      {j.kamokus?.department_id != null
                                        ? departmentName[j.kamokus.department_id] ?? ""
                                        : ""}
                                    </Typography>
                                  </Paper>
                                ))}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </Box>
            ))}

            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>
              ターム・曜日・時限未定の授業
            </Typography>
            {undecidedJugyos.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                ありません
              </Typography>
            ) : (
              undecidedJugyos.map((j) => (
                <Typography variant="body2" key={j.id} sx={{ mb: 0.5 }}>
                  {j.kamokus?.name ?? "科目未設定"}（{j.terms?.name ?? "ターム未定"}、
                  {j.wdays?.name ?? "曜日未定"}、{j.period ?? "時限未定"}）
                </Typography>
              ))
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>閉じる</Button>
      </DialogActions>
    </Dialog>
  );
}
