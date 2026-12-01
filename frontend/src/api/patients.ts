import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, request } from "./client";
import type { ListParams, Note, Patient, PatientInput, PatientPage, Summary } from "./types";

const keys = {
  list: (p: ListParams) => ["patients", "list", p] as const,
  patient: (id: number) => ["patients", id] as const,
  notes: (id: number) => ["patients", id, "notes"] as const,
  summary: (id: number) => ["patients", id, "summary"] as const,
};

const noRetryOn4xx = (count: number, err: unknown) =>
  !(err instanceof ApiError && err.status < 500) && count < 2;

export function usePatients(p: ListParams) {
  const qs = new URLSearchParams({
    page: String(p.page),
    page_size: String(p.pageSize),
    sort_by: p.sortBy,
    order: p.order,
  });
  if (p.search.trim()) qs.set("search", p.search.trim());
  if (p.status) qs.set("status", p.status);
  return useQuery({
    queryKey: keys.list(p),
    queryFn: () => request<PatientPage>(`/patients?${qs}`),
    placeholderData: keepPreviousData, // keep the old rows visible while typing/paging
    retry: noRetryOn4xx,
  });
}

export function usePatient(id: number) {
  return useQuery({
    queryKey: keys.patient(id),
    queryFn: () => request<Patient>(`/patients/${id}`),
    retry: noRetryOn4xx,
  });
}

export function useSavePatient(id?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PatientInput) =>
      id
        ? request<Patient>(`/patients/${id}`, { method: "PUT", body: JSON.stringify(input) })
        : request<Patient>("/patients", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patients"] }),
  });
}

export function useDeletePatient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<void>(`/patients/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patients"] }),
  });
}

export function useNotes(id: number) {
  return useQuery({
    queryKey: keys.notes(id),
    queryFn: () => request<Note[]>(`/patients/${id}/notes`),
  });
}

export function useAddNote(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) =>
      request<Note>(`/patients/${id}/notes`, { method: "POST", body: JSON.stringify({ text }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.notes(id) });
      qc.invalidateQueries({ queryKey: keys.summary(id) });
    },
  });
}

export function useDeleteNote(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: number) =>
      request<void>(`/patients/${id}/notes/${noteId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.notes(id) });
      qc.invalidateQueries({ queryKey: keys.summary(id) });
    },
  });
}

export function useSummary(id: number, enabled: boolean) {
  return useQuery({
    queryKey: keys.summary(id),
    queryFn: () => request<Summary>(`/patients/${id}/summary`),
    enabled,
  });
}
