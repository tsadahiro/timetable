import EditIcon from "@mui/icons-material/Edit";
import IconButton from "@mui/material/IconButton";
import TeacherEditDialog from "./TeacherEditDialog";
import TeacherScheduleDialog from "./TeacherScheduleDialog";
import { useMemo, useState } from "react";
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { supabase } from "../lib/supabaseClient";

type Teacher = {
  id: number;
  fname: string;
  gname: string;
  fyomi: string;
  gyomi: string;
  joukin: boolean;
  kaisuu2026: number;
  ref_id?: number | null;
  honmuko?: string | null;
  department_id?: number | null;
};

type Jugyo = {
  id: number;
  year: number;
  period: number;
  plan_id?: number | null;
  teacher_id: number | null;
  kaisuu: number;
  wdays: { name: string };
  kamokus: { name: string, level:number, department_id:number };
  terms: { name: string };
};

export default function TeacherManager({
  year,
  selectedDepartmentId,
  jugyos,
  teachers,
  departments,
  fetchMaster,
  selectedPlanId,
}: {
  year: number;
  selectedDepartmentId: number | null;
  teachers: Teacher[];
  jugyos: Jugyo[];
  departments: any[];
  fetchMaster: () => Promise<void>;
  selectedPlanId: number | null;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [teacherJugyos, setTeacherJugyos] = useState<Jugyo[]>([]);
  const [recentYears, setRecentYears] = useState<number | "all">(5);
  //const [teacherDialogTab, setTeacherDialogTab] = useState(0);
  
  const teachersWithKaisuu = useMemo(
    () =>
      teachers.map((t) => ({
        ...t,
        kaisuu2026: jugyos
          .filter((j) => j.teacher_id === t.id && j.year === year)
          .reduce((sum, j) => sum + (j.kaisuu || 0), 0),
      })),
    [teachers, jugyos, year],
  );

  const lastTeachingYearByTeacher = useMemo(() => {
    const result = new Map<number, number>();

    jugyos.forEach((jugyo) => {
      if (jugyo.teacher_id == null || jugyo.year > year) return;

      const previous = result.get(jugyo.teacher_id);
      if (previous == null || jugyo.year > previous) {
        result.set(jugyo.teacher_id, jugyo.year);
      }
    });

    return result;
  }, [jugyos, year]);

  const visibleTeachers = useMemo(
    () =>
      teachersWithKaisuu.filter((teacher) => {
        // 常勤教員は担当年度にかかわらず常に表示する。
        if (teacher.joukin || recentYears === "all") return true;

        const lastYear = lastTeachingYearByTeacher.get(teacher.id);
        if (lastYear == null) return false;

        return lastYear >= year - recentYears + 1;
      }),
    [
      teachersWithKaisuu,
      recentYears,
      lastTeachingYearByTeacher,
      year,
    ],
  );

  const teacherNameById = useMemo(
    () =>
      new Map<number, string>(
	teachers.map((teacher) => [
          teacher.id,
          `${teacher.fname ?? ""} ${teacher.gname ?? ""}`.trim(),
	]),
      ),
    [teachers],
  );

  // 🔹 教員クリック時：担当授業を取得
  const handleOpenTeacher = async (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    const { data, error } = await supabase
      .from("jugyos")
      .select(`
  id,
  year,
  plan_id,
  teacher_id,
  term_id,
  period,
  wday_id,
  kaisuu,
  kamokus (
    id,
    name,
    department_id
  ),
  terms (
    id,
    name
  ),
  wdays (
    id,
    name
  )
      `)    
      //.select("id, year, term_id, terms(name), period, wday_id, kaisuu, wdays(name), kamokus(name, level, department_id)")
      .eq("plan_id", selectedPlanId)
      .eq("teacher_id", teacher.id)
      .eq("year", year)
      .order("term_id", { ascending: true })
      .order("wday_id", { ascending: true })
      .order("period", { ascending: true });

    if (error) console.error(error);
    else
      setTeacherJugyos(
	(data || []).map((j: any) => ({
	  ...j,
	  terms:
        Array.isArray(j.terms) && j.terms.length > 0
						 ? j.terms[0]
						 : j.terms || { name: "" },
	  wdays:
        Array.isArray(j.wdays) && j.wdays.length > 0
						 ? j.wdays[0]
						 : j.wdays || { name: "" },
	  kamokus:
        Array.isArray(j.kamokus) && j.kamokus.length > 0
						     ? j.kamokus[0]
						     : j.kamokus || { name: "" },
	}))
      );
    setOpenDialog(true);
  };


  //const renderTeacherTimetable = () => {
  //  const weekdays = ["月", "火", "水", "木", "金", "土"];
  //  const termNames = ["第1", "第2", "第3", "第4"];
  //
  //  return (
  //    <Box>
  //	{termNames.map((termName) => (
  //        <Box key={termName} sx={{ mb: 4 }}>
  //          <Typography variant="h6" sx={{ mb: 1 }}>
  //            {termName}ターム
  //          </Typography>
  //
  //          <Table
  //            size="small"
  //            sx={{
  //		tableLayout: "fixed",
  //		"& td, & th": {
  //                border: "1px solid",
  //                borderColor: "divider",
  //                verticalAlign: "top",
  //		},
  //            }}
  //          >
  //            <TableHead>
  //		<TableRow>
  //                <TableCell sx={{ width: 55 }}>時限</TableCell>
  //                {weekdays.map((day) => (
  //                  <TableCell key={day} align="center">
  //                    {day}
  //                  </TableCell>
  //                ))}
  //		</TableRow>
  //            </TableHead>
  //
  //            <TableBody>
  //		{[1, 2, 3, 4, 5, 6].map((period) => (
  //                <TableRow key={period}>
  //                  <TableCell align="center">
  //                    {period}
  //                  </TableCell>
  //
  //                  {weekdays.map((day) => {
  //                    const classes = teacherJugyos.filter(
  //			(j: any) =>
  //                        (j.terms?.name === termName ||
  //                         j.terms?.name === "通年") &&
  //				  j.wdays?.name === day &&
  //				  Number(j.period) === period
  //                    );
  //
  //                    return (
  //			<TableCell key={day} sx={{ p: 0.75 }}>
  //                        {classes.map((j: any) => (
  //                          <Paper
  //                            key={j.id}
  //                            variant="outlined"
  //                            sx={{
  //				p: 0.75,
  //				mb: 0.5,
  //				bgcolor: "action.hover",
  //				overflowWrap: "anywhere",
  //                            }}
  //                          >
  //                            <Typography
  //				variant="caption"
  //				sx={{ fontWeight: "bold" }}
  //                            >
  //				{j.kamokus?.name ?? "科目名未設定"}
  //                            </Typography>
  //                            <Typography
  //				variant="caption"
  //				display="block"
  //				color="text.secondary"
  //                            >
  //				{department_name[
  //                                j.kamokus?.department_id
  //				] ?? ""}
  //                            </Typography>
  //                          </Paper>
  //                        ))}
  //			</TableCell>
  //                    );
  //                  })}
  //                </TableRow>
  //		))}
  //            </TableBody>
  //          </Table>
  //        </Box>
  //	))}
  //
  //	<Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
  //        曜日・時限未定の授業
  //	</Typography>
  //
  //	{teacherJugyos.filter(
  //        (j: any) => j.wday_id == null || j.period == null
  //	).length === 0 ? (
  //        <Typography variant="body2" color="text.secondary">
  //          ありません
  //        </Typography>
  //	) : (
  //        teacherJugyos
  //          .filter(
  //            (j: any) => j.wday_id == null || j.period == null
  //          )
  //          .map((j: any) => (
  //            <Typography key={j.id} variant="body2">
  //		{j.kamokus?.name}（{j.terms?.name ?? "ターム未定"}）
  //            </Typography>
  //          ))
  //	)}
  //    </Box>
  //  );
  //};


  const department_name = ["","情","数","デ"];

  const currentPlanJugyos = teacherJugyos.filter(
    (j) =>
      Number(j.plan_id) === Number(selectedPlanId)
  );
  
  return (
    <Box sx={{ p: 3 }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
          mb: 2,
        }}
      >
        <Typography variant="h5">教員一覧</Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <FormControl size="small" sx={{ minWidth: 190 }}>
            <InputLabel id="recent-part-time-years-label">
              非常勤の表示範囲
            </InputLabel>
            <Select
              labelId="recent-part-time-years-label"
              value={recentYears}
              label="非常勤の表示範囲"
              onChange={(event) =>
                setRecentYears(event.target.value as number | "all")
              }
            >
              <MenuItem value={1}>{year}年度のみ</MenuItem>
              <MenuItem value={3}>直近3年度</MenuItem>
              <MenuItem value={5}>直近5年度</MenuItem>
              <MenuItem value={10}>直近10年度</MenuItem>
              <MenuItem value="all">すべて</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="contained"
            onClick={() => {
              setSelectedTeacher({
                fname: "",
                gname: "",
                fyomi: "",
                gyomi: "",
                joukin: true,
                honmuko: "",
                department_id: selectedDepartmentId,
              } as Teacher);
              setEditOpen(true);
            }}
          >
            新規追加
          </Button>
        </Box>
      </Box>

      <Typography variant="caption" color="text.secondary">
        常勤教員は常に表示します。非常勤教員は{year}年度を基準に絞り込みます。
      </Typography>

      {/* 教員一覧テーブル */}
      <Table size="small" sx={{ mt: 1 }}>
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>氏名</TableCell>
            <TableCell>よみ</TableCell>
            <TableCell>常勤</TableCell>
	    <TableCell align="right">{year}</TableCell>
            <TableCell>本務校</TableCell>
            <TableCell>連絡係</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visibleTeachers.map((t) => (
	    <TableRow key={t.id} hover>
	      <TableCell>{t.id}</TableCell>
	      <TableCell
		sx={{ cursor: "pointer" }}
		onClick={() => handleOpenTeacher(t)}
	      >
		{`${t.fname} ${t.gname}`}
	      </TableCell>
	      <TableCell>{`${t.fyomi} ${t.gyomi}`}</TableCell>
	      <TableCell>{t.joukin ? "常勤" : "非常勤"}</TableCell>
	      <TableCell align="right">{t.kaisuu2026 || ""}</TableCell>
	      <TableCell>{t.honmuko || ""}</TableCell>
	      <TableCell>{t.ref_id == null
			? "—"
			: teacherNameById.get(t.ref_id) ?? "不明"}</TableCell>
	      <TableCell align="right">
		<IconButton
		  size="small"
		  onClick={() => {
		    setSelectedTeacher(t);
		    setEditOpen(true);
		  }}
		>
		  <EditIcon fontSize="small" />
		</IconButton>
	      </TableCell>
	    </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* 担当授業ダイアログ */}
      <TeacherScheduleDialog
	open={openDialog}
	onClose={() => setOpenDialog(false)}
	teacher={selectedTeacher}
	year={year}
	planId={selectedPlanId}
	jugyos={currentPlanJugyos}
	departmentName={department_name}
      />
      {/*
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {selectedTeacher
            ? `${selectedTeacher.fname} ${selectedTeacher.gname} の担当授業（${year}年度）`
            : "担当授業"}
        </DialogTitle>
	<DialogContent dividers>
	  {teacherJugyos.length === 0 ? (
	    <Typography>該当授業なし</Typography>
	  ) : (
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
		      <TableCell>{department_name[j.kamokus?.department_id]}{j.id}</TableCell>
		      <TableCell>{j.kamokus?.name}</TableCell>
		      <TableCell>{j.terms?.name}</TableCell>
		      <TableCell>{j.wdays?.name}</TableCell>
		      <TableCell>{j.period}</TableCell>
		      <TableCell align="right">{j.kaisuu ?? "-"}</TableCell>
		    </TableRow>
		  ))}
		</TableBody>
	      </Table>

	      <Typography sx={{ mt: 2, textAlign: "right" }}>
		合計回数：
		<strong>
		  {teacherJugyos.reduce((sum, j) => sum + (j.kaisuu || 0), 0)}
		</strong>
	      </Typography>
	    </>
	  )}
	</DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>閉じる</Button>
        </DialogActions>
      </Dialog>
	*/}
      
      <TeacherEditDialog
	open={editOpen}
	onClose={() => setEditOpen(false)}
	teacher={selectedTeacher}
	departments={departments}
	onSaved={async () => {
	  //fetchTeachers();
	  await fetchMaster();
	  setEditOpen(false);
	}}
      />
    </Box>
  );
}
