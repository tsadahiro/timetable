import { useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Button,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import JugyoEditDialog from "./JugyoEditDialog";
import TeacherScheduleDialog from "./TeacherScheduleDialog";


type JugyoManagerProps = {
  year: number,
  jugyos: any;
  //fetchJugyos: any;
  onSaveJugyo: any;
  teachers: any[];
  kamokus: any[];
  terms: any[];
  wdays: any[];
  departments: any[];
  //forbiddens: any[];
  selectedDepartmentId: number | null;
  selectedPlanId: number | null;
};

type Teacher = {
  id: number;
  fname: string;
  gname: string;
};

type Jugyo = {
  id?: number;
  year: number;
  plan_id?: number | null;
  term_id: number;
  department_id: number | null;
  teacher_id: number | null;
  kamoku_id: number | null;
  wday_id: number;
  period: number;
  excercise?: boolean;
  exception?: boolean;
  notes?: string;
  comment?: string;
  kaisuu?: number;
  selectedPlanId?: number;

  teachers?: {
    id: number;
    fname?: string;
    gname?: string;
  } | null;

  kamokus?: {
    id: number;
    name?: string;
    level?: number;
  } | null;

  terms?: {
    id?: number;
    name?: string;
  } | null;

  wdays?: {
    id?: number;
    name?: string;
  } | null;
};

export default function JugyoManager({year,
				      jugyos,
				      //fetchJugyos,
				      onSaveJugyo,
				      teachers,
				      kamokus,
				      terms,
				      wdays,
				      departments,
				      selectedDepartmentId,
				      selectedPlanId,}: JugyoManagerProps) {
  const [open, setOpen] = useState(false);
  const [selectedJugyo, setSelectedJugyo] = useState<Jugyo | null>(null);
  const [openDialog, setOpenDialog] = useState(false); // for the dialog showing teachers' details
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [teacherJugyos, setTeacherJugyos] = useState<Jugyo[]>([]);
  const [isNew, setIsNew] = useState(false);
  const department_name = ["","情","数","デ"];

  const departmentLabel = (departmentId: number | null | undefined) => {
    if (departmentId == null) return "未指定";

    const dept = departments.find((d: any) => d.id === departmentId);

    return dept?.abbr ?? dept?.name ?? `ID:${departmentId}`;
  };
  
  const handleEdit = (jugyo: Jugyo) => {
    setSelectedJugyo({
      id: jugyo.id,
      year: jugyo.year,
      term_id: jugyo.term_id,
      department_id: jugyo.department_id,
      teacher_id: jugyo.teachers?.id ?? null,   // ← ネストから取る
      kamoku_id: jugyo.kamokus?.id ?? null,     // ← ネストから取る
      wday_id: jugyo.wday_id,
      period: jugyo.period,
      kaisuu: jugyo.kaisuu,
      excercise: jugyo.excercise,
      exception: jugyo.exception,
      notes: jugyo.notes,
      comment: jugyo.comment,
    });
    setIsNew(false);
    setOpen(true);
  };

  const handleNew = () => {
    setSelectedJugyo({
      year: year? year: new Date().getFullYear(),
      department_id: selectedDepartmentId?? null,
      term_id: terms[0]?.id ?? 1,  // ← ソート済みの先頭
      teacher_id: null,
      kamoku_id: 0,
      wday_id: wdays[0]?.id ?? 1,
      period: 1,
      excercise: false,
      exception: false,
    });
    setIsNew(true);
    setOpen(true);
  };

  // 🔹 教員クリック時：担当授業を取得
  const handleOpenTeacher = (teacher: any) => {
    setSelectedTeacher(teacher);

    const data = (jugyos ?? [])
      .filter((j: any) =>
	j.id != null &&
	Number(j.year) === Number(year) &&
			Number(j.plan_id) === Number(selectedPlanId) &&
			Number(j.teacher_id ?? j.teachers?.id) === Number(teacher.id)
      )
      .map((j: any) => ({
	...j,
	teacher_id: j.teacher_id ?? j.teachers?.id,
	terms: Array.isArray(j.terms) ? j.terms[0] : j.terms,
	wdays: Array.isArray(j.wdays) ? j.wdays[0] : j.wdays,
	kamokus: Array.isArray(j.kamokus) ? j.kamokus[0] : j.kamokus,
      }))
      .sort((a: any, b: any) =>
	(a.term_id ?? 999) - (b.term_id ?? 999) ||
			      (a.wday_id ?? 999) - (b.wday_id ?? 999) ||
			      (a.period ?? 999) - (b.period ?? 999)
      );

    setTeacherJugyos(data);
    setOpenDialog(true);
  };
  
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
        <Typography variant="h5">授業一覧</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleNew}
        >
          新規作成
        </Button>
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>年度</TableCell>
            <TableCell>学科</TableCell>
            <TableCell>学期</TableCell>
            <TableCell>教員</TableCell>
            <TableCell>科目</TableCell>
            <TableCell>演習</TableCell>
            <TableCell>曜日</TableCell>
            <TableCell>時限</TableCell>
            <TableCell>例外</TableCell>
            <TableCell align="right">操作</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {jugyos.map((j: Jugyo) => (
            <TableRow key={j.id} hover>
              <TableCell>{j.id}</TableCell>
              <TableCell>{j.year}</TableCell>
	      <TableCell>{departmentLabel(j.department_id)}</TableCell>
              <TableCell>{j.terms?.name ?? ""}</TableCell>
              <TableCell
		sx={{ cursor: "pointer" }}
		onClick={() => {
		  if (j.teachers) {
		    handleOpenTeacher(j.teachers);
		  }
		}}
	      >
                {j.teachers
                  ? `${j.teachers.fname} ${j.teachers.gname}`
                  : ""}
              </TableCell>
              <TableCell>{j.kamokus?.name ?? ""}</TableCell>
              <TableCell>{j.excercise ? "演習" : ""}</TableCell>
              <TableCell>{j.wdays?.name ?? ""}</TableCell>
              <TableCell>{j.period}</TableCell>
              <TableCell>{j.exception ? "例外" : ""}</TableCell>
              <TableCell align="right">
                <IconButton size="small" onClick={() => handleEdit(j)}>
                  <EditIcon fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {open && selectedJugyo && (
        <JugyoEditDialog
          open={open}
          onClose={() => {
	    setOpen(false)
	    setSelectedJugyo(null);
	  }}
	  jugyo={selectedJugyo}
	  onSaved={onSaveJugyo}
	  isNew={isNew}
	  teachers={teachers}
	  kamokus={kamokus}
	  terms={terms}
	  wdays={wdays}
	  departments={departments}
	  selectedDepartmentId={selectedDepartmentId}
        />
      )}

      <TeacherScheduleDialog
	open={openDialog}
	onClose={() => setOpenDialog(false)}
	teacher={selectedTeacher}
	year={year}
	planId={selectedPlanId}
	jugyos={teacherJugyos.filter(
	  (j): j is Jugyo & { id: number; plan_id: number | null } =>
	    j.id != null && j.plan_id !== undefined
	)}
	departmentName={department_name}
      />
      
    </Box>
  );
}
