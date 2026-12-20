// src/components/useStandardClassCounts.ts
// 標準クラス数の取得・保存・Realtime同期だけを扱う。
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export type StandardCount = {
  lecture_count: number;
  exercise_count: number;
};

// 例外レコードがない科目の標準クラス数。
export const defaultStandard = (name: string): StandardCount => ({
  lecture_count: 1,
  exercise_count: /[（(]演習付[）)]/.test(name) ? 1 : 0,
});

export function useStandardClassCounts(selectedPlanId: number | null) {
  const [standardOverrides, setStandardOverrides] = useState<Map<number, StandardCount>>(new Map());
  const [standardLoading, setStandardLoading] = useState(false);
  const [standardError, setStandardError] = useState<string | null>(null);
  const [savingKamokuId, setSavingKamokuId] = useState<number | null>(null);
  const savingRef = useRef(false);

  // 現在選択中のPlanに属する例外設定だけを読み込む。
  useEffect(() => {
    let cancelled = false;
    setStandardOverrides(new Map());
    setStandardError(null);
    if (selectedPlanId == null) {
      setStandardLoading(false);
      return;
    }
    setStandardLoading(true);
    const load = async () => {
      const { data, error } = await supabase
        .from("standard_class_counts")
        .select("kamoku_id, lecture_count, exercise_count")
        .eq("plan_id", selectedPlanId);
      if (cancelled) return;
      if (error) {
        setStandardError(`標準クラス数を読み込めません: ${error.message}`);
      } else {
        setStandardOverrides(new Map(
          (data ?? []).map((r: any) => [Number(r.kamoku_id), {
            lecture_count: Number(r.lecture_count),
            exercise_count: Number(r.exercise_count),
          }])
        ));
      }
      setStandardLoading(false);
    };
    void load();

    // 他の利用者による標準クラス数の変更も画面に反映する。
    // 再取得時にはRLSで閲覧可能な、現在のPlanの行だけを読む。
    const channel = supabase
      .channel(`standard-class-counts-${selectedPlanId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "standard_class_counts",
        },
        () => { void load(); }
      )
      .subscribe((status) => {
        console.log(`[standard_class_counts] Realtime: ${status} (plan ${selectedPlanId})`);
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [selectedPlanId]);

  const updateStandard = async (k: any, field: keyof StandardCount, delta: number) => {
    if (selectedPlanId == null || standardLoading || standardError || savingRef.current) return;
    const defaults = defaultStandard(k.name ?? "");
    const current = standardOverrides.get(Number(k.id)) ?? defaults;
    const next: StandardCount = {
      ...current,
      [field]: Math.max(0, current[field] + delta),
    };
    if (next[field] === current[field]) return;

    savingRef.current = true;
    setSavingKamokuId(Number(k.id));
    setStandardError(null);
    try {
      const matchesDefault = next.lecture_count === defaults.lecture_count &&
        next.exercise_count === defaults.exercise_count;
      const result = matchesDefault
        ? await supabase.from("standard_class_counts")
            .delete().eq("plan_id", selectedPlanId).eq("kamoku_id", k.id)
        : await supabase.from("standard_class_counts")
            .upsert({
              plan_id: selectedPlanId,
              kamoku_id: k.id,
              lecture_count: next.lecture_count,
              exercise_count: next.exercise_count,
            }, { onConflict: "plan_id,kamoku_id" });
      if (result.error) throw result.error;
      setStandardOverrides((old) => {
        const updated = new Map(old);
        if (matchesDefault) updated.delete(Number(k.id));
        else updated.set(Number(k.id), next);
        return updated;
      });
    } catch (e: any) {
      setStandardError(`「${k.name}」の保存に失敗しました: ${e?.message ?? String(e)}`);
    } finally {
      savingRef.current = false;
      setSavingKamokuId(null);
    }
  };

  const resetStandard = async (k: any) => {
    if (selectedPlanId == null || standardLoading || standardError || savingRef.current) return;
    savingRef.current = true;
    setSavingKamokuId(Number(k.id));
    try {
      const { error } = await supabase.from("standard_class_counts")
        .delete().eq("plan_id", selectedPlanId).eq("kamoku_id", k.id);
      if (error) throw error;
      setStandardOverrides((old) => {
        const updated = new Map(old);
        updated.delete(Number(k.id));
        return updated;
      });
    } catch (e: any) {
      setStandardError(`「${k.name}」の標準設定を戻せません: ${e?.message ?? String(e)}`);
    } finally {
      savingRef.current = false;
      setSavingKamokuId(null);
    }
  };

  return {
    standardOverrides,
    standardLoading,
    standardError,
    setStandardError,
    savingKamokuId,
    updateStandard,
    resetStandard,
  };
}
