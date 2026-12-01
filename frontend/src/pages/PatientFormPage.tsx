import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { ApiError } from "../api/client";
import { usePatient, useSavePatient } from "../api/patients";
import { BLOOD_TYPES, STATUSES, type Patient, type PatientInput } from "../api/types";
import ErrorMessage from "../components/ErrorMessage";
import NotFound from "./NotFound";

const today = () => new Date().toISOString().slice(0, 10);

const schema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(100),
  last_name: z.string().trim().min(1, "Last name is required").max(100),
  date_of_birth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((v) => v <= today(), "Date of birth cannot be in the future"),
  email: z.string().trim().email("Enter a valid email").or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+()\-.\s]{7,32}$/, "Enter a valid phone number")
    .or(z.literal("")),
  address: z.string().trim().max(255),
  blood_type: z.string(),
  allergies: z.string(),
  conditions: z.string(),
  status: z.enum(["active", "inactive", "critical"]),
  last_visit: z
    .string()
    .refine((v) => v === "" || v <= today(), "Last visit cannot be in the future"),
});
type FormValues = z.infer<typeof schema>;

const toList = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const empty: FormValues = {
  first_name: "",
  last_name: "",
  date_of_birth: "",
  email: "",
  phone: "",
  address: "",
  blood_type: "",
  allergies: "",
  conditions: "",
  status: "active",
  last_visit: "",
};
const fromPatient = (p: Patient): FormValues => ({
  first_name: p.first_name,
  last_name: p.last_name,
  date_of_birth: p.date_of_birth,
  email: p.email ?? "",
  phone: p.phone ?? "",
  address: p.address ?? "",
  blood_type: p.blood_type ?? "",
  allergies: p.allergies.join(", "),
  conditions: p.conditions.join(", "),
  status: p.status,
  last_visit: p.last_visit ?? "",
});
const toInput = (v: FormValues): PatientInput => ({
  ...v,
  email: v.email || null,
  phone: v.phone || null,
  address: v.address || null,
  blood_type: v.blood_type || null,
  last_visit: v.last_visit || null,
  allergies: toList(v.allergies),
  conditions: toList(v.conditions),
});

export default function PatientFormPage() {
  const idParam = useParams().id;
  const id = idParam ? Number(idParam) : undefined;
  const navigate = useNavigate();
  const existing = usePatient(id ?? 0);
  const save = useSavePatient(id);
  const [serverMsg, setServerMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: empty,
  });

  useEffect(() => {
    if (existing.data && id) reset(fromPatient(existing.data));
  }, [existing.data, id, reset]);

  if (id !== undefined) {
    if (
      !Number.isInteger(id) ||
      (existing.error instanceof ApiError && existing.error.status === 404)
    )
      return <NotFound />;
    if (existing.error)
      return <ErrorMessage error={existing.error} onRetry={() => existing.refetch()} />;
    if (existing.isPending) return <p className="muted">Loading patient…</p>;
  }

  const onSubmit = (values: FormValues) => {
    setServerMsg(null);
    save.mutate(toInput(values), {
      onSuccess: (p) => navigate(`/patients/${p.id}`),
      onError: (err) => {
        if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
          for (const [field, message] of Object.entries(err.fieldErrors)) {
            if (field in empty) setError(field as keyof FormValues, { message });
          }
        }
        setServerMsg(err.message);
      },
    });
  };

  const field = (name: keyof FormValues, label: string, input: React.ReactNode) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {input}
      {errors[name] && (
        <span className="field-error" role="alert">
          {errors[name]?.message}
        </span>
      )}
    </div>
  );

  return (
    <>
      <h1>{id ? "Edit patient" : "New patient"}</h1>
      {serverMsg && (
        <div className="alert" role="alert">
          {serverMsg}
        </div>
      )}
      <form className="card form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <fieldset>
          <legend>Personal information</legend>
          <div className="grid">
            {field(
              "first_name",
              "First name *",
              <input id="first_name" {...register("first_name")} />,
            )}
            {field("last_name", "Last name *", <input id="last_name" {...register("last_name")} />)}
            {field(
              "date_of_birth",
              "Date of birth *",
              <input id="date_of_birth" type="date" max={today()} {...register("date_of_birth")} />,
            )}
            {field("email", "Email", <input id="email" type="email" {...register("email")} />)}
            {field("phone", "Phone", <input id="phone" type="tel" {...register("phone")} />)}
            {field("address", "Address", <input id="address" {...register("address")} />)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Medical information</legend>
          <div className="grid">
            {field(
              "blood_type",
              "Blood type",
              <select id="blood_type" {...register("blood_type")}>
                <option value="">Unknown</option>
                {BLOOD_TYPES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>,
            )}
            {field(
              "status",
              "Status",
              <select id="status" {...register("status")}>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>,
            )}
            {field(
              "last_visit",
              "Last visit",
              <input id="last_visit" type="date" max={today()} {...register("last_visit")} />,
            )}
            {field(
              "allergies",
              "Allergies (comma-separated)",
              <input id="allergies" {...register("allergies")} />,
            )}
            {field(
              "conditions",
              "Conditions (comma-separated)",
              <input id="conditions" {...register("conditions")} />,
            )}
          </div>
        </fieldset>
        <div className="actions">
          <button type="button" className="btn" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="btn primary" disabled={save.isPending || (!!id && !isDirty)}>
            {save.isPending ? "Saving…" : id ? "Save changes" : "Create patient"}
          </button>
        </div>
      </form>
    </>
  );
}
