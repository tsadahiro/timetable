import { useEffect, useState} from "react";
import { supabase } from "./lib/supabaseClient";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import {Tabs, Tab, Box, TextField} from "@mui/material";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
//import Timetable from "./components/Timetable_dragdrop"
import Timetable from "./components/Timetable_dragdrop_click_add_anywhere"
import JugyoManager from "./components/JugyoManager"
import LoginPage from "./pages/LoginPage";
import ProtectedRoute from "./pages/ProtectedRoute";
import KamokuManager from "./components/KamokuManager"
import AvailableSlots from "./components/AvailableSlots"
import TeacherManager from "./components/TeacherManager"
import TermsView from "./components/TermsView"
import AcademicCalendarManager  from "./components/AcademicCalendarManager";
import ForbiddenManager  from "./components/ForbiddenManager";
import TantoTable from "./components/TantoTable";
import TehaiTable from "./components/TehaiTable";

type CalendarPeriod = {
  id: number;
  year: number;
  start_date: string;
  end_date: string;
  kind:
    | "closed"
    | "no_classes"
    | "makeup_period"
    | "special";
  description: string | null;
};


export default function App() {
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [kamokus, setKamokus] = useState<any[]>([]);
  const [terms, setTerms] = useState<any[]>([]);
  const [wdays, setWdays] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [forbiddens, setForbiddens] = useState<any[]>([]);
  const [calendarPeriods, setCalendarPeriods] =
    useState<CalendarPeriod[]>([]);  
  const [previousJugyos, setPreviousJugyos] = useState<any[]>([]);
  const [timetablePlans, setTimetablePlans] =
    useState<any[]>([]);
  const [selectedPlanId, setSelectedPlanId] =
    useState<number | null>(null);

  
  const termNames = ["第1","第3","第4","通年","第2"]
  const [tab, setTab] = useState(0);
  const [jugyos, setJugyos] = useState<any[]>([]);

  const fetchTimetablePlans = async (year: number) => {
    const { data, error } = await supabase
      .from("timetable_plans")
      .select("*")
      .eq("year", year)
      .order("id");

    if (error) {
      console.error("timetable_plans fetch error:", error);
      return;
    }

    const plans = data ?? [];

    setTimetablePlans(plans);

    if (plans.length === 0) {
      setSelectedPlanId(null);
      return;
    }

    // まず現在選択中の plan を維持できるなら維持
    const currentExists = plans.some(
      (p) => p.id === selectedPlanId
    );

    if (currentExists) return;

    // 年度に応じた既定 plan
    const preferred =
      year <= 2026
      ? plans.find((p) => p.status === "official")
      : plans.find((p) => p.name === "Plan A");

    setSelectedPlanId(
      preferred?.id ?? plans[0].id
    );
  };

  useEffect(() => {
    fetchTimetablePlans(selectedYear);
  }, [selectedYear]);
  
  const fetchMaster = async () => {
    const [
      { data: t, error: tError },
      { data: k, error: kError },
      { data: tm, error: tmError },
      { data: w, error: wError },
      { data: d, error: dError },
      { data: f, error: fError },
      { data: cp, error: cpError },
    ] = await Promise.all([
      supabase
	.from("teachers")
	.select("id, fname, gname, fyomi, gyomi, joukin, ref_id, honmuko, department_id")
	.order("joukin", { ascending: false })
	.order("fyomi", { ascending: true }),
      
      supabase
	.from("kamokus")
	.select(`
    *,
    departments (
      id,
      name,
      abbr
    )
	`)
	.order("level", { ascending: true })
	.order("id", { ascending: true }),
      
      supabase
	.from("terms")
	.select("id, name, year, start, end, abbr, length")
	.order("year", { ascending: false })
	.order("name", { ascending: true }),

      supabase
	.from("wdays")
	.select("id, name")
	.order("id", { ascending: true }),

      supabase
	.from("departments")
	.select("id, faculty_id, name, abbr")
	.order("faculty_id", { ascending: true })
	.order("id", { ascending: true }),

      supabase
	.from("forbiddens")
	.select(`
        id,
        level,
        hisshu,
        sentaku,
        term_id,
        year,
        wday_id,
        period,
        reason,
        shwaku
	`)
	.order("year", { ascending: false })
	.order("term_id", { ascending: true })
	.order("level", { ascending: true })
	.order("wday_id", { ascending: true })
	.order("period", { ascending: true }),

      supabase
	.from("academic_calendar_periods")
	.select(`id, year, start_date, end_date, kind, description`)
	.order("year", { ascending: true })
	.order("start_date", { ascending: true }),

    ]);

    if (tError) console.error("teachers fetch error:", tError);
    if (kError) console.error("kamokus fetch error:", kError);
    if (tmError) console.error("terms fetch error:", tmError);
    if (wError) console.error("wdays fetch error:", wError);
    if (dError) console.error("departments fetch error:", dError);
    if (fError) console.error("forbiddens fetch error:", fError);
    if (cpError) console.error("academic_calendar fetch error:", cpError);

    setTeachers(t || []);
    setKamokus(k || []);
    setTerms(tm || []);
    setWdays(w || []);
    setDepartments(d || []);
    setForbiddens(f || []);
    setCalendarPeriods(cp || []);
  };
  
  const fetchJugyos = async (
    year = selectedYear,
    planId = selectedPlanId
  ) => {
    if (planId == null) {
      setJugyos([]);
      return;
    }

    const { data, error } = await supabase
      .from("jugyos")
      .select(`
      id,
      year,
      plan_id,
      term_id,
      department_id,
      teacher_id,
      kamoku_id,
      wday_id,
      period,
      excercise,
      exception,
      notes,
      comment,
      kaisuu,
      confirmed,
      teachers (
        id,
        fname,
        gname
      ),
      kamokus (
        id,
        name,
        level,
        hisshu,
        sentakuhi,
        department_id
      ),
      terms (
        id,
        name,
        year
      ),
      wdays (
        id,
        name
      )
    `)
      .eq("year", year)
      .eq("plan_id", planId)
      .order("term_id");
  
    if (error) {
      console.error("jugyos fetch error:", error);
      return;
    }

    const sortedJugyos = (data || []).slice().sort((a: any, b: any) => {
      const levelA = a.kamokus?.level ?? 999;
      const levelB = b.kamokus?.level ?? 999;
      if (levelA !== levelB) {
	return levelA - levelB;
      }
      const ha = !!a.kamokus?.hisshu;
      const hb = !!b.kamokus?.hisshu;
      if (ha !== hb) {
	return ha ? -1 : 1;
      }
      const nameA = a.kamokus?.name ?? "";
      const nameB = b.kamokus?.name ?? "";
      const nameCompare = nameA.localeCompare(nameB, "ja");
      if (nameCompare !== 0) {
	return nameCompare;
      }
      const termA = a.terms?.name ?? "";
      const termB = b.terms?.name ?? "";
      return termA.localeCompare(termB, "ja");
    });

    //await fetchJugyos();
    setJugyos(sortedJugyos);
  };

  const fetchPreviousJugyos = async (year: number) => {
    const previousYear = year - 1;

    // まず前年の plan を取得
    const { data: plans, error: planError } = await supabase
      .from("timetable_plans")
      .select("id, name, status")
      .eq("year", previousYear)
      .order("id");

    if (planError) {
      console.error(
	"previous timetable plans fetch error:",
	planError
      );
      setPreviousJugyos([]);
      return;
    }

    const previousPlans = plans ?? [];

    if (previousPlans.length === 0) {
      setPreviousJugyos([]);
      return;
    }

    // official → Plan A → 最初の plan
    const previousPlan =
      previousPlans.find(
	(p) => p.status === "official"
      ) ??
      previousPlans.find(
	(p) => p.name === "Plan A"
      ) ??
      previousPlans[0];

    const { data, error } = await supabase
      .from("jugyos")
      .select(`
      id,
      year,
      plan_id,
      term_id,
      department_id,
      teacher_id,
      kamoku_id,
      wday_id,
      period,
      teachers (
        id,
        fname,
        gname
      ),
      terms (
        id,
        name,
        year
      ),
      wdays (
        id,
        name
      )
      `)
      .eq("year", previousYear)
      .eq("plan_id", previousPlan.id);

    if (error) {
      console.error(
	"previous jugyos fetch error:",
	error
      );
      setPreviousJugyos([]);
      return;
    }

    setPreviousJugyos(data ?? []);
  };
  
  const handleSaveJugyo = async (jugyo: any, deleted = false) => {
    if (deleted) {
      await fetchJugyos();
      return;
    }

    if (!jugyo) return;

    const cleanData = {
      year: jugyo.year ?? selectedYear,
      plan_id: jugyo.plan_id ?? selectedPlanId,

      term_id: jugyo.term_id,
      department_id:  jugyo.department_id ?? selectedDepartmentId ?? null,

      teacher_id: jugyo.teacher_id,
      kamoku_id: jugyo.kamoku_id,
      wday_id: jugyo.wday_id,
      period: jugyo.period,

      excercise: jugyo.excercise ?? false,
      exception: jugyo.exception ?? false,
      notes: jugyo.notes ?? null,
      comment: jugyo.comment ?? null,
      kaisuu: jugyo.kaisuu ?? null,
      confirmed: jugyo.confirmed ?? false,
    };
    

    if (jugyo.id) {
      const { error } = await supabase
	.from("jugyos")
	.update(cleanData)
	.eq("id", jugyo.id);

      if (error) {
	console.error("update error", error);
	alert("更新に失敗しました: " + error.message);
	return;
      }
    } else {
      const { error } = await supabase
	.from("jugyos")
	.insert(cleanData);

      if (error) {
	console.error("insert error", error);
	alert("保存に失敗しました: " + error.message);
	return;
      }
    }
    await fetchJugyos();
  };
  
  useEffect(() => {
    fetchMaster();
  }, []);

  useEffect(() => {
    if (selectedPlanId != null) {
      fetchJugyos(selectedYear, selectedPlanId);
    }
  }, [selectedYear, selectedPlanId]);
  
  useEffect(() => {
    fetchPreviousJugyos(selectedYear);
  }, [selectedYear]);

  useEffect(() => {
  if (selectedPlanId == null) return;

    const channel = supabase
      .channel(`jugyos-${selectedYear}-${selectedPlanId}`)
      .on(
	"postgres_changes",
	{
          event: "*",
          schema: "public",
          table: "jugyos",
	},
	(payload) => {
          console.log("jugyos changed:", payload);

          fetchJugyos(selectedYear, selectedPlanId);
	}
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedYear, selectedPlanId]);

  
  const availableYears = Array.from(
    new Set(terms.map((term) => Number(term.year)))
  ).sort((a, b) => b - a);

  const visibleTerms = terms.filter(
    (term) => Number(term.year) === selectedYear
  );

  const availables = [];
  for (let level of [1,2,3,4]){
    for (let term of termNames){
      availables.push(
        <AvailableSlots
          key={"aki" + selectedYear + "-" + level + "-" + term}
          year={selectedYear}
          level={level}
          term={term}
        />
      )
    }
  }

  const visibleKamokus =
    selectedDepartmentId !== null
    ? kamokus.filter((k) => k.department_id === selectedDepartmentId)
    : kamokus;

  const visibleJugyos =
    selectedDepartmentId !== null
    ? jugyos.filter((j) => j.department_id === selectedDepartmentId)
    : jugyos;

  const visibleTeachers =
    selectedDepartmentId !== null
    ? teachers.filter((t) => t.department_id === selectedDepartmentId)
    : teachers;

  return (
    <>
    <BrowserRouter>
    <Routes>
    <Route path="/" element={<LoginPage />} />
    <Route
	  path="/timetable"
	  element={
            <ProtectedRoute>
	      <Box sx={{ width: "100%" }}>
		<Box
		  sx={{
		    position: "sticky",
		    top: 0,
		    zIndex: 1100,
		    bgcolor: "background.paper",
		    borderBottom: "1px solid",
		    borderColor: "divider",
		  }}
		>
		<Box sx={{ p: 2, display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
                <FormControl size="small" sx={{ minWidth: 220 }}>
                  <InputLabel>学科</InputLabel>
                  <Select
                    label="学科"
                    value={selectedDepartmentId ?? ""}
                    onChange={(e) => {
                      const value = e.target.value as number | "";
                      setSelectedDepartmentId(
                        value === "" ? null : Number(value)
                      );
                    }}
                  >
                    <MenuItem value="">
                      全学科
                    </MenuItem>

                    {departments.map((d) => (
                      <MenuItem key={d.id} value={d.id}>
                        {d.abbr ?? d.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 140 }}>
                  <InputLabel>年度</InputLabel>
                  <Select
                    label="年度"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                  >
                    {availableYears.map((year) => (
                      <MenuItem key={year} value={year}>
                        {year}年度
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

		<TextField
		  select
		  size="small"
		  label="時間割案"
		  value={selectedPlanId ?? ""}
		  onChange={(e) =>
		    setSelectedPlanId(Number(e.target.value))
		  }
		  sx={{ minWidth: 160 }}
		>
		  {timetablePlans.map((p) => (
		    <MenuItem key={p.id} value={p.id}>
		      {p.name}
		      {p.status === "official" ? "（確定版）" : ""}
		    </MenuItem>
		  ))}
		</TextField>
              </Box>		
		<Tabs
		  value={tab}
		  onChange={(_, newValue) => setTab(newValue)}
		  textColor="primary"
		  indicatorColor="primary"
		  variant="scrollable"
		  scrollButtons="auto"
		  allowScrollButtonsMobile
		  sx={{ px: 1 }}
		>
		  <Tab label="授業" />
		  <Tab label="時間割" />
		  <Tab label="科目" />
		  <Tab label="担当表" />
		  <Tab label="手配表"/>
		  <Tab label="禁則表" />
		  <Tab label="教員" />
		  <Tab label="ターム" />
		  <Tab label="学年暦" />
		  <Tab label="時間帯調整" />
		</Tabs>
		</Box>

		<Box sx={{ mt: 2 }}>
		  {tab === 0 &&
		   <JugyoManager
		     year={selectedYear}
		     jugyos={visibleJugyos}
		     onSaveJugyo={handleSaveJugyo}
		     teachers={teachers}
                     kamokus={kamokus}
                     terms={visibleTerms}
                     wdays={wdays}
                     departments={departments}
                     selectedDepartmentId={selectedDepartmentId}
		     selectedPlanId={selectedPlanId}
		   />
		  }
		  {tab === 1 &&
		   termNames.map((term) => (
		     <Timetable
		     key={"timetable" + selectedYear + "-" + term}
		       jugyos={visibleJugyos}
		       fetchJugyos={() =>  fetchJugyos(selectedYear, selectedPlanId)}
		       year={selectedYear}
		       termName={term}
		       teachers={teachers}
		       kamokus={kamokus}
		       terms={visibleTerms}
		       wdays={wdays}
                       departments={departments}
                       selectedDepartmentId={selectedDepartmentId}
                       selectedPlanId={selectedPlanId}
		     />
		  ))}
		  {tab === 2 && <KamokuManager
				  kamokus={visibleKamokus}
				  fetchMaster={fetchMaster}
				/>
		  }
		  {tab === 3 && (
		    <TantoTable
		      year={selectedYear}
		      selectedPlanId={selectedPlanId}
		      kamokus={kamokus}
		      jugyos={jugyos}
		      previousJugyos={previousJugyos}
		      teachers={teachers}
		      departments={departments}
		      terms={visibleTerms}
		      wdays={wdays}
		      selectedDepartmentId={selectedDepartmentId}
		      onSaveJugyo={handleSaveJugyo}
		    />
		  )}
	    {tab === 4 && (
	      <TehaiTable
		year={selectedYear}
		teachers={teachers.filter(
		  (t) => t.department_id ===  selectedDepartmentId
		)}
		jugyos={jugyos}
		kamokus={kamokus}
		terms={terms}
		wdays={wdays}
	      />
	    )}
	    {tab === 5 && availables}
	    {tab === 6 && <TeacherManager
			    year={selectedYear}
			    selectedDepartmentId={selectedDepartmentId}
			    selectedPlanId={selectedPlanId}
			    teachers={visibleTeachers}
			    jugyos={visibleJugyos}
			    departments={departments}
			    fetchMaster={fetchMaster}
			  />}
	    {tab === 7 &&
	     <TermsView
	       year={selectedYear}
	       terms={terms.filter(
		 (term) => term.year === selectedYear
	       )}
	       calendarPeriods={calendarPeriods}
	       onSaved={fetchMaster}
	     />
	    }
	    {tab === 8 && (
	      <AcademicCalendarManager
		year={selectedYear}
		periods={calendarPeriods.filter(
		  (period) => period.year === selectedYear,
		)}
		terms={terms.filter(
		  (term) => term.year === selectedYear
		)}
		onSaved={fetchMaster}
	      />
	    )}
	    {tab === 9 && (
	      <ForbiddenManager
		year={selectedYear}
		selectedDepartmentId={selectedDepartmentId}
		forbiddens={forbiddens}
		wdays={wdays}
		terms={visibleTerms}
		departments={departments}
		onSaved={fetchMaster}
	      />
	    )}
	    </Box>
	    </Box>
	    {}
            </ProtectedRoute>
	  }
	/>
      </Routes>
    </BrowserRouter>
    </>
  );
}
