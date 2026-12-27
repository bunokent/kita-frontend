import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type {
  Expense,
  ExpenseRequest,
  MonthlyIncomeReport,
  OtherIncome,
  OtherIncomeRequest,
  Planting,
  PlantingDetail,
  PlantingRequest,
  PlantingStatus,
  PlantingStatusReport,
  SalesByVegetableReport,
  SchoolYear,
  Signature,
  SignatureRequest,
  SummaryReport,
  Unit,
  Vegetable,
  VegetableSale,
  VegetableSaleRequest,
} from "../types/api";

// Reference data rarely changes; it is refetched after a mutation instead.

export function useVegetables() {
  return useQuery({
    queryKey: ["vegetables"],
    queryFn: async () => (await api.get<Vegetable[]>("/vegetables")).data,
    staleTime: Infinity,
  });
}

export function useUnits() {
  return useQuery({
    queryKey: ["units"],
    queryFn: async () => (await api.get<Unit[]>("/units")).data,
    staleTime: Infinity,
  });
}

// --- School years ---

/** The Settings screen lists years itself; the selector uses the context. */
export function useSchoolYearsQuery() {
  return useQuery({
    queryKey: ["school-years"],
    queryFn: async () => (await api.get<SchoolYear[]>("/school-years")).data,
  });
}

export function useCreateSchoolYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { label: string; beginning_balance: number }) =>
      (await api.post<SchoolYear>("/school-years", body)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["school-years"] }),
  });
}

export function useUpdateSchoolYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, beginningBalance }: { id: number; beginningBalance: number }) =>
      (
        await api.put<SchoolYear>(`/school-years/${id}`, {
          beginning_balance: beginningBalance,
        })
      ).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["school-years"] }),
  });
}

export function useActivateSchoolYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) =>
      (await api.post<SchoolYear>(`/school-years/${id}/activate`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["school-years"] }),
  });
}

export function useCreateVegetable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) =>
      (await api.post<Vegetable>("/vegetables", { name })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vegetables"] }),
  });
}

export function useUpdateVegetable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) =>
      (await api.put<Vegetable>(`/vegetables/${id}`, { name })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vegetables"] }),
  });
}

export function useDeleteVegetable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/vegetables/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vegetables"] }),
  });
}

// --- Transactions ---

export function useSales(schoolYearId: number | null, month: string | null) {
  return useQuery({
    queryKey: ["sales", schoolYearId, month ?? "all"],
    enabled: schoolYearId !== null,
    queryFn: async () => {
      const params: Record<string, string | number> = {
        school_year_id: schoolYearId as number,
      };
      if (month) {
        params.month = month;
      }
      return (await api.get<VegetableSale[]>("/vegetable-sales", { params })).data;
    },
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: VegetableSaleRequest) =>
      (await api.post<VegetableSale>("/vegetable-sales", body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
      qc.invalidateQueries({ queryKey: ["monthly-income"] });
      qc.invalidateQueries({ queryKey: ["sales-by-vegetable"] });
    },
  });
}

export function useUpdateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: VegetableSaleRequest }) =>
      (await api.put<VegetableSale>(`/vegetable-sales/${id}`, body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
      qc.invalidateQueries({ queryKey: ["monthly-income"] });
      qc.invalidateQueries({ queryKey: ["sales-by-vegetable"] });
    },
  });
}

export function useDeleteSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/vegetable-sales/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
      qc.invalidateQueries({ queryKey: ["monthly-income"] });
      qc.invalidateQueries({ queryKey: ["sales-by-vegetable"] });
    },
  });
}

export function useOtherIncomes(schoolYearId: number | null) {
  return useQuery({
    queryKey: ["other-incomes", schoolYearId],
    enabled: schoolYearId !== null,
    queryFn: async () =>
      (
        await api.get<OtherIncome[]>("/other-incomes", {
          params: { school_year_id: schoolYearId as number },
        })
      ).data,
  });
}

export function useCreateOtherIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: OtherIncomeRequest) =>
      (await api.post<OtherIncome>("/other-incomes", body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["other-incomes"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useUpdateOtherIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: OtherIncomeRequest }) =>
      (await api.put<OtherIncome>(`/other-incomes/${id}`, body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["other-incomes"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useDeleteOtherIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/other-incomes/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["other-incomes"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useExpenses(schoolYearId: number | null) {
  return useQuery({
    queryKey: ["expenses", schoolYearId],
    enabled: schoolYearId !== null,
    queryFn: async () =>
      (
        await api.get<Expense[]>("/expenses", {
          params: { school_year_id: schoolYearId as number },
        })
      ).data,
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: ExpenseRequest) =>
      (await api.post<Expense>("/expenses", body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useUpdateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: ExpenseRequest }) =>
      (await api.put<Expense>(`/expenses/${id}`, body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/expenses/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

// --- Plantings ---

export function usePlantings(schoolYearId: number | null, status: PlantingStatus | null) {
  return useQuery({
    queryKey: ["plantings", schoolYearId, status ?? "all"],
    enabled: schoolYearId !== null,
    queryFn: async () => {
      const params: Record<string, string | number> = {
        school_year_id: schoolYearId as number,
      };
      if (status) {
        params.status = status;
      }
      return (await api.get<Planting[]>("/plantings", { params })).data;
    },
  });
}

export function useCreatePlanting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: PlantingRequest) =>
      (await api.post<Planting>("/plantings", body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plantings"] });
      qc.invalidateQueries({ queryKey: ["planting-status"] });
    },
  });
}

export function useUpdatePlanting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: PlantingRequest }) =>
      (await api.put<Planting>(`/plantings/${id}`, body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plantings"] });
      qc.invalidateQueries({ queryKey: ["planting-status"] });
    },
  });
}

export interface MoveQuantitiesInput {
  id: number;
  from: PlantingStatus;
  moves: { status: PlantingStatus; quantity: number }[];
  notes?: string | null;
}

/** Moves quantities between statuses (e.g. 10 planted → 5 growing + 5 failed). */
export function useMovePlantingQuantities() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, from, moves, notes }: MoveQuantitiesInput) =>
      (
        await api.post<Planting>(`/plantings/${id}/move`, {
          from,
          moves,
          notes: notes ?? null,
        })
      ).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plantings"] });
      qc.invalidateQueries({ queryKey: ["planting-status"] });
      qc.invalidateQueries({ queryKey: ["planting-detail"] });
    },
  });
}

export function useDeletePlanting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/plantings/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["plantings"] });
      qc.invalidateQueries({ queryKey: ["planting-status"] });
    },
  });
}

export function usePlantingDetail(plantingId: number | null) {
  return useQuery({
    queryKey: ["planting-detail", plantingId],
    enabled: plantingId !== null,
    queryFn: async () =>
      (await api.get<PlantingDetail>(`/plantings/${plantingId}/detail`)).data,
  });
}

// --- Signatures ---

export function useSignatures() {
  return useQuery({
    queryKey: ["signatures"],
    queryFn: async () => (await api.get<Signature[]>("/signatures")).data,
  });
}

export function useCreateSignature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: SignatureRequest) =>
      (await api.post<Signature>("/signatures", body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["signatures"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useUpdateSignature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: SignatureRequest }) =>
      (await api.put<Signature>(`/signatures/${id}`, body)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["signatures"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

export function useDeleteSignature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/signatures/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["signatures"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

// --- Reports ---

export function useSummary(schoolYearId: number | null) {
  return useQuery({
    queryKey: ["summary", schoolYearId],
    enabled: schoolYearId !== null,
    queryFn: async () =>
      (await api.get<SummaryReport>(`/reports/${schoolYearId}/summary`)).data,
  });
}

export function useMonthlyIncome(schoolYearId: number | null) {
  return useQuery({
    queryKey: ["monthly-income", schoolYearId],
    enabled: schoolYearId !== null,
    queryFn: async () =>
      (await api.get<MonthlyIncomeReport>(`/reports/${schoolYearId}/monthly-income`))
        .data,
  });
}

export function useSalesByVegetable(schoolYearId: number | null) {
  return useQuery({
    queryKey: ["sales-by-vegetable", schoolYearId],
    enabled: schoolYearId !== null,
    queryFn: async () =>
      (
        await api.get<SalesByVegetableReport>(
          `/reports/${schoolYearId}/sales-by-vegetable`,
        )
      ).data,
  });
}

export function usePlantingStatus(schoolYearId: number | null, includeClosed: boolean) {
  return useQuery({
    queryKey: ["planting-status", schoolYearId, includeClosed],
    enabled: schoolYearId !== null,
    queryFn: async () =>
      (
        await api.get<PlantingStatusReport>(
          `/reports/${schoolYearId}/planting-status`,
          { params: { include_closed: includeClosed } },
        )
      ).data,
  });
}
