// src/components/TantoTable.tsx

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  Alert,
  Checkbox,
  FormControlLabel,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";

import JugyoEditDialog from "./JugyoEditDialog";
import StandardCountEditor from "./StandardCountEditor";
import { defaultStandard, useStandardClassCounts } from "./useStandardClassCounts";
import TeacherScheduleDialog from "./TeacherScheduleDialog";

// TeacherScheduleDialog に渡すデータの最小限の型。
type Teacher = {
  id: number;
  fname?: string | null;
  gname?: string | null;
};

type Jugyo = {
  id: number;
  year: number;
  plan_id: number | null;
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
  year: number;
  kamokus: any[];
  jugyos: any[];
  previousJugyos: any[];
  teachers: any[];
  departments: any[];
  terms: any[];
  wdays: any[];
  selectedDepartmentId: number | null;
  selectedPlanId: number | null;

  onSaveJugyo: (
    jugyo: any,
    deleted?: boolean
  ) => Promise<void>;
};

// 同じ科目のクラスを「ターム → 担当者 → 曜日 → 時限」の順に並べる。
// 担当者のいない授業は同一タームの末尾へ置く。
const jugyoSort = (
  a: any,
  b: any,
  teacherMap: Map<any, any>
) => {
  const termA = a.term_id == null ? 9999 : Number(a.term_id);
  const termB = b.term_id == null ? 9999 : Number(b.term_id);
  if (termA !== termB) return termA - termB;

  const nameOf = (j: any): string | null => {
    if (j.teacher_id == null) return null;
    const t = teacherMap.get(Number(j.teacher_id));
    if (!t) return null;
    return `${t.fname ?? ""} ${t.gname ?? ""}`.trim() || null;
  };

  const nameA = nameOf(a);
  const nameB = nameOf(b);
  if (nameA == null && nameB != null) return 1;
  if (nameA != null && nameB == null) return -1;
  if (nameA != null && nameB != null) {
    const result = nameA.localeCompare(nameB, "ja");
    if (result !== 0) return result;
  }

  const wdayA = a.wday_id == null ? 9999 : Number(a.wday_id);
  const wdayB = b.wday_id == null ? 9999 : Number(b.wday_id);
  if (wdayA !== wdayB) return wdayA - wdayB;

  return (a.period == null ? 9999 : Number(a.period)) -
    (b.period == null ? 9999 : Number(b.period));
};

export default function TantoTable({
  year,
  kamokus,
  jugyos,
  previousJugyos,
  teachers,
  departments,
  terms,
  wdays,
  selectedDepartmentId,
  selectedPlanId,
  onSaveJugyo,
}: Props) {
  const [open, setOpen] = useState(false);
  const [selectedJugyo, setSelectedJugyo] = useState<any>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const department_name = ["","情","数","デ"];
  const [teacherJugyos, setTeacherJugyos] = useState<Jugyo[]>([]);
  const [isNew, setIsNew] = useState(false);
  const {
    standardOverrides,
    standardLoading,
    standardError,
    setStandardError,
    savingKamokuId,
    updateStandard,
    resetStandard,
  } = useStandardClassCounts(selectedPlanId);
  const [onlyMismatched, setOnlyMismatched] = useState(false);
  // チェック時点の抽出結果を固定する。編集中に一致しても科目は消えない。
  const [filteredKamokuIds, setFilteredKamokuIds] = useState<Set<number> | null>(null);
  const [openDialog, setOpenDialog] = useState(false); // for the dialog showing teachers' details

  /*
   * 一覧検索用 Map。
   * render 中の Array.find() の繰り返しを避ける。
   */
  const teacherMap = useMemo(
    () => new Map(teachers.map((t) => [Number(t.id), t])),
    [teachers]
  );

  const departmentMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  );

  const termMap = useMemo(
    () => new Map(terms.map((t) => [t.id, t])),
    [terms]
  );

  const wdayMap = useMemo(
    () => new Map(wdays.map((w) => [w.id, w])),
    [wdays]
  );

  /*
   * 開講候補科目
   *
   * 旧学科（数学・情報科学）
   *   introduced >= 2017
   *   level > year - 2027
   *
   * 新学科（データサイエンス）
   *   level <= year - 2027
   */
  const candidateKamokus = useMemo(
    () =>
      kamokus
        .filter((k) => {
          if (
            selectedDepartmentId !== null &&
            selectedDepartmentId !== k.department_id
          ) {
            return false;
          }

          if (k.old) {
            return false;
          }

          if (k.department_id === 1 || k.department_id === 2) {
            return (
              k.introduced >= 2017 &&
              k.level > year - 2027
            );
          }

          if (k.department_id === 3) {
            return k.level <= year - 2027;
          }

          return false;
        })
        .slice()
	.sort((a, b) => {
	  // 学科
	  const depA = a.department_id ?? 999;
	  const depB = b.department_id ?? 999;

	  if (depA !== depB) {
	    return depA - depB;
	  }

	  // 学年
	  const levelA = a.level ?? 999;
	  const levelB = b.level ?? 999;

	  if (levelA !== levelB) {
	    return levelA - levelB;
	  }

	  // 同じ学科・学年なら必修を先に
	  const hisshuA = a.hisshu ? 0 : 1;
	  const hisshuB = b.hisshu ? 0 : 1;

	  if (hisshuA !== hisshuB) {
	    return hisshuA - hisshuB;
	  }

	  // 最後に科目名
	  return (a.name ?? "").localeCompare(
	    b.name ?? "",
	    "ja"
	  );
	}),
    [kamokus, selectedDepartmentId, year]
  );


  
  /*
   * jugyos を科目ごとに一度だけグループ化。
   * 以前は各科目ごとに jugyos 全件を filter + sort していた。
   */
  const jugyosByKamoku = useMemo(() => {
    const map = new Map<number, any[]>();

    for (const j of jugyos) {
      if (j.year !== year) continue;

      const list = map.get(Number(j.kamoku_id));
      if (list) {
        list.push(j);
      } else {
        map.set(Number(j.kamoku_id), [j]);
      }
    }

    for (const list of map.values()) {
      list.sort((a, b) => jugyoSort(a, b, teacherMap));
    }

    return map;
  }, [jugyos, year, teacherMap]);

  // 表示中の候補から、その時点で不一致の科目だけを抽出する。
  const collectMismatchedIds = useCallback((): Set<number> => {
    const ids = new Set<number>();
    for (const k of candidateKamokus) {
      const js = jugyosByKamoku.get(Number(k.id)) ?? [];
      const standard = standardOverrides.get(Number(k.id)) ?? defaultStandard(k.name ?? "");
      const actualLecture = js.filter((j) => !j.excercise).length;
      const actualExercise = js.filter((j) => !!j.excercise).length;
      if (actualLecture !== standard.lecture_count || actualExercise !== standard.exercise_count) {
        ids.add(Number(k.id));
      }
    }
    return ids;
  }, [candidateKamokus, jugyosByKamoku, standardOverrides]);

  const handleMismatchFilter = (checked: boolean) => {
    setOnlyMismatched(checked);
    setFilteredKamokuIds(checked ? collectMismatchedIds() : null);
  };

  // 「再抽出」を押したときにだけ不一致判定をやり直す。
  const handleReextract = () => setFilteredKamokuIds(collectMismatchedIds());

  // Plan、年度、学科を変えた場合は抽出状態を解除する。
  useEffect(() => {
    setOnlyMismatched(false);
    setFilteredKamokuIds(null);
  }, [selectedPlanId, year, selectedDepartmentId]);

  /*
   * 前年度も同様に一度だけグループ化。
   */
  const previousJugyosByKamoku = useMemo(() => {
    const map = new Map<number, any[]>();

    for (const j of previousJugyos) {
      const list = map.get(Number(j.kamoku_id));
      if (list) {
        list.push(j);
      } else {
        map.set(Number(j.kamoku_id), [j]);
      }
    }

    for (const list of map.values()) {
      list.sort((a, b) => jugyoSort(a, b, teacherMap));
    }

    return map;
  }, [previousJugyos, teacherMap]);

  const departmentName = useCallback(
    (departmentId: number | null) => {
      const d = departmentMap.get(departmentId);
      return d?.abbr ?? d?.name ?? "未定";
    },
    [departmentMap]
  );

  const teacherName = useCallback(
    (teacherId: number | null) => {
      if (teacherId == null) return "未定";

      const t = teacherMap.get(teacherId);
      if (!t) return "未定";

      const ref =
        t.ref_id != null
          ? teacherMap.get(t.ref_id)
          : undefined;

      const renraku = ref ? `(${ref.fname})` : "";

      return (
        `${t.fname ?? ""} ${t.gname ?? ""} ${renraku}`.trim() ||
        "未定"
      );
    },
    [teacherMap]
  );

  const teacherNameOnly = useCallback(
    (teacherId: number | null) => {
      if (teacherId == null) return "未定";

      const t = teacherMap.get(teacherId);
      if (!t) return "未定";

      return (
        `${t.fname ?? ""} ${t.gname ?? ""}`.trim() ||
        "未定"
      );
    },
    [teacherMap]
  );

  
  const handleOpenTeacher = useCallback((teacher: Teacher) => {
    setSelectedTeacher(teacher);

    const data: Jugyo[] = (jugyos ?? [])
      .filter((j: any) =>
        j.id != null &&
        Number(j.year) === Number(year) &&
        selectedPlanId != null &&
        Number(j.plan_id) === Number(selectedPlanId) &&
        Number(j.teacher_id ?? j.teachers?.id) === Number(teacher.id)
      )
      .map((j: any) => ({
        ...j,
        id: Number(j.id),
        year: Number(j.year),
        plan_id: Number(j.plan_id),
        teacher_id: Number(j.teacher_id ?? j.teachers?.id),
        terms: Array.isArray(j.terms) ? (j.terms[0] ?? null) : (j.terms ?? null),
        wdays: Array.isArray(j.wdays) ? (j.wdays[0] ?? null) : (j.wdays ?? null),
        kamokus: Array.isArray(j.kamokus) ? (j.kamokus[0] ?? null) : (j.kamokus ?? null),
      }))
      .sort((a: Jugyo, b: Jugyo) =>
        (a.term_id ?? 999) - (b.term_id ?? 999) ||
        (a.wday_id ?? 999) - (b.wday_id ?? 999) ||
        (a.period ?? 999) - (b.period ?? 999)
      );

    setTeacherJugyos(data);
    setOpenDialog(true);
  }, [jugyos, year, selectedPlanId]);

  const teacherNameCell = useCallback(
    (teacherId: number | null) => {
      if (teacherId == null) {
        return (
          <TableCell sx={{ color: "red" }}>
            未定
          </TableCell>
        );
      }

      const t = teacherMap.get(teacherId);
      if (!t) {
        return <TableCell>未定</TableCell>;
      }

      const ref =
        t.ref_id != null
          ? teacherMap.get(t.ref_id)
          : undefined;

      const renraku = ref ? `(${ref.fname})` : "";

      return (
        <TableCell
	  sx={{ cursor: "pointer" }}
	     onClick={() => {
	       if (t) {
		 handleOpenTeacher(t);
	       }
	     }}
	>
          {`${t.fname ?? ""} ${t.gname ?? ""} ${renraku}`.trim()}
        </TableCell>
      );
    },
    [teacherMap, handleOpenTeacher]
  );

  const termName = useCallback(
    (j: any) => {
      if (j?.terms?.name) return j.terms.name;
      return termMap.get(j?.term_id)?.name ?? "未定";
    },
    [termMap]
  );

  const wdayName = useCallback(
    (j: any) => {
      if (j?.wdays?.name) return j.wdays.name;
      return wdayMap.get(j?.wday_id)?.name ?? "未定";
    },
    [wdayMap]
  );

  const periodName = useCallback((j: any) => {
    if (j?.period == null) return "未定";
    return `${j.period}限`;
  }, []);

  /*
   * 新規割当
   */
  const handleNew = useCallback(
    (kamoku: any) => {
      setSelectedJugyo({
        year,
        kamoku_id: kamoku.id,
        department_id: kamoku.department_id,
        teacher_id: null,
        term_id: null,
        wday_id: null,
        period: null,
        excercise: false,
        exception: false,
        confirmed: false,
        notes: null,
        comment: null,
        kaisuu: 8,
      });

      setIsNew(true);
      setOpen(true);
    },
    [year]
  );

  const handleEdit = useCallback((jugyo: any) => {
    setSelectedJugyo(jugyo);
    setIsNew(false);
    setOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    setSelectedJugyo(null);
    setIsNew(false);
  }, []);

  const handleSaved = useCallback(
    async (jugyo: any, deleted = false) => {
      await onSaveJugyo(jugyo, deleted);
    },
    [onSaveJugyo]
  );

  const escapeCsv = (value: any) => {
    const s = value == null ? "" : String(value);

    if (
      s.includes(",") ||
      s.includes('"') ||
      s.includes("\n")
    ) {
      return `"${s.replace(/"/g, '""')}"`;
    }

    return s;
  };

  const handleDownloadCsv = () => {
    const rows: any[][] = [
      [
	"学科",
	"学年",
	"科目",
	"必修",
	"担当者",
	"ターム",
	"曜日",
	"時限",
	"演習",
	"状態",
      ],
    ];

    for (const k of candidateKamokus.filter((a)=>!a.hisshu)) {
      const js = jugyosByKamoku.get(Number(k.id)) ?? [];

      /*
       * 担当未割当の科目もCSVに残す
       */
      if (js.length === 0) {
	rows.push([
          departmentName(k.department_id),
          k.level ?? "",
          k.name ?? "",
          k.hisshu ? "必修" : "",
          "未定",
          "",
          "",
          "",
          "",
          "未定",
	]);

	continue;
      }

      for (const j of js) {
	rows.push([
          departmentName(k.department_id),
          k.level ?? "",
          k.name ?? "",
          k.hisshu ? "必修" : "",
          teacherNameOnly(j.teacher_id),
          termName(j),
          wdayName(j),
          j.period == null || j.period === 0
          ? "未定"
          : `${j.period}限`,
          j.excercise ? "演習" : "",
          j.confirmed ? "決定" : "未定",
	]);
      }
    }

    const csv =
      "\uFEFF" +
      rows
	.map((row) =>
          row.map(escapeCsv).join(",")
	)
	.join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    
    const a = document.createElement("a");
    a.href = url;
    a.download = `担当表_${year}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
  };


  return (
    <Box sx={{ p: 2 }}>
      <Box
	sx={{
	  display: "flex",
	  alignItems: "center",
	  justifyContent: "space-between",
	  mb: 2,
	}}
      >
	<Typography variant="h6">
	  {year}年度 担当表
	</Typography>

	<Button
	  variant="outlined"
	  onClick={handleDownloadCsv}
	>
	  CSV出力
	</Button>
      </Box>
      
      {standardError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setStandardError(null)}>
          {standardError}
        </Alert>
      )}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
        <FormControlLabel
          control={<Checkbox checked={onlyMismatched} disabled={standardLoading || selectedPlanId == null}
            onChange={(_, v) => handleMismatchFilter(v)} />}
          label="標準クラス数と登録数が一致しない科目のみ表示"
        />
        {onlyMismatched && (
          <Button size="small" variant="outlined" onClick={handleReextract}>
            再抽出
          </Button>
        )}
      </Box>
      {selectedPlanId == null && (
        <Alert severity="warning" sx={{ mb: 2 }}>Planを選択してください。標準クラス数の編集はできません。</Alert>
      )}
      {standardLoading && <Typography sx={{ mb: 1 }}>標準クラス数を読み込み中...</Typography>}

      {candidateKamokus.filter((k) => !onlyMismatched || filteredKamokuIds?.has(Number(k.id))).map((k) => {
        const js = jugyosByKamoku.get(Number(k.id)) ?? [];
        const previousJs = previousJugyosByKamoku.get(Number(k.id)) ?? [];
        const defaults = defaultStandard(k.name ?? "");
        const standard = standardOverrides.get(Number(k.id)) ?? defaults;
        const isOverride = standardOverrides.has(Number(k.id));
        const actualLecture = js.filter((j) => !j.excercise).length;
        const actualExercise = js.filter((j) => !!j.excercise).length;
        const matched = actualLecture === standard.lecture_count &&
          actualExercise === standard.exercise_count;
        const editingDisabled = selectedPlanId == null || standardLoading ||
          savingKamokuId != null || standardError != null;

        return (
          <Paper
            key={k.id}
            variant="outlined"
            sx={{
              mb: 2,
              overflow: "hidden",
            }}
          >
            {/* 科目見出し */}
            <Box
              sx={{
                px: 2,
                py: 1,
                display: "flex",
                alignItems: "center",
                gap: 2,
                bgcolor: "grey.50",
                borderBottom: "1px solid",
                borderColor: "divider",
              }}
            >
              <Box sx={{ flexGrow: 1 }}>
                <Typography
                  variant="subtitle1"
                  sx={{
                    fontWeight: 600,
                    color: k.hisshu
                      ? "#a03030"
                      : "#3030a0",
                  }}
                >
                  {k.name}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {k.category === "department_specialized"
                    ? departmentName(k.department_id)
                    : ""}
                  {" / "}
                  {k.level != null
                    ? `${k.level}年`
                    : "学年未定"}
                </Typography>

                {previousJs.length > 0 && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 0.3 }}
                  >
                    前年度：
                    {previousJs.map((j, index) => (
                      <span key={j.id}>
                        {index > 0 && " / "}
                        {teacherName(j.teacher_id)}{" "}
                        {termName(j)}{" "}
                        {wdayName(j)}
                        {j.period != null
                          ? `${j.period}限`
                          : ""}
                      </span>
                    ))}
                  </Typography>
                )}
              </Box>

              <StandardCountEditor
                kamokuName={k.name ?? ""}
                standard={standard}
                isOverride={isOverride}
                disabled={editingDisabled}
                onChange={(field, delta) => void updateStandard(k, field, delta)}
                onReset={() => void resetStandard(k)}
              />

              <Box sx={{ minWidth: 130 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  登録：講義{actualLecture}・演習{actualExercise}
                </Typography>
                <Typography variant="caption" sx={{ color: matched ? "success.main" : "error.main", fontWeight: 600 }}>
                  {matched ? "一致" : `差分：講義${actualLecture - standard.lecture_count >= 0 ? "+" : ""}${actualLecture - standard.lecture_count}、演習${actualExercise - standard.exercise_count >= 0 ? "+" : ""}${actualExercise - standard.exercise_count}`}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                  計 {js.length} クラス
                </Typography>
              </Box>

              <Button
                size="small"
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => handleNew(k)}
              >
                新規割当
              </Button>
            </Box>

            {/* 担当一覧 */}
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>担当者</TableCell>
                  <TableCell>学期</TableCell>
                  <TableCell>曜日</TableCell>
                  <TableCell>時限</TableCell>
                  <TableCell>演習</TableCell>
                  <TableCell>状態</TableCell>
                  <TableCell
                    align="right"
                    sx={{ width: 100 }}
                  />
                </TableRow>
              </TableHead>

              <TableBody>
                {js.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      sx={{
                        color: "text.secondary",
                        py: 1.5,
                      }}
                    >
                      まだ担当が割り当てられていません
                    </TableCell>
                  </TableRow>
                ) : (
                  js.map((j) => (
                    <TableRow key={j.id} hover>
                      {teacherNameCell(j.teacher_id)}

                      <TableCell>
                        {termName(j)}
                      </TableCell>

                      <TableCell>
                        {wdayName(j)}
                      </TableCell>

                      <TableCell>
                        {periodName(j)}
                      </TableCell>

                      <TableCell>
                        {j.excercise ? "演習" : ""}
                      </TableCell>

                      <TableCell
                        sx={{
                          color: j.confirmed
                            ? "blue"
                            : "red",
                        }}
                      >
                        {j.confirmed ? "決定" : "未定"}
                      </TableCell>

                      <TableCell align="right">
                        <Button
                          size="small"
                          startIcon={<EditIcon />}
                          onClick={() => handleEdit(j)}
                        >
                          編集
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>
        );
      })}

      {candidateKamokus.length === 0 && (
        <Typography
          color="text.secondary"
          sx={{ p: 2 }}
        >
          開講候補科目がありません
        </Typography>
      )}

      <JugyoEditDialog
        open={open}
        onClose={handleClose}
        jugyo={selectedJugyo}
        onSaved={handleSaved}
        isNew={isNew}
        teachers={teachers}
        /*
         * 担当表から開くダイアログでは、廃止済み科目などを
         * 選択肢に大量表示する必要がないため候補科目だけ渡す。
         * これも Dialog 初期表示の軽量化に効く。
         */
        kamokus={candidateKamokus}
        terms={terms}
        wdays={wdays}
        departments={departments}
        selectedDepartmentId={
          selectedJugyo?.department_id ??
          selectedDepartmentId
        }
      />

      <TeacherScheduleDialog
	open={openDialog}
	onClose={() => setOpenDialog(false)}
	teacher={selectedTeacher}
	year={year}
	planId={selectedPlanId}
	jugyos={teacherJugyos}
	departmentName={department_name}
      />
      
    </Box>
  );
}
