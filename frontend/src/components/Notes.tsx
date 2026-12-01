import { useState, type FormEvent } from "react";
import { useAddNote, useDeleteNote, useNotes } from "../api/patients";
import { fmtDateTime } from "../utils";
import ErrorMessage from "./ErrorMessage";

export default function Notes({ patientId }: { patientId: number }) {
  const notes = useNotes(patientId);
  const add = useAddNote(patientId);
  const del = useDeleteNote(patientId);
  const [text, setText] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    add.mutate(text.trim(), { onSuccess: () => setText("") });
  };

  return (
    <section>
      <form onSubmit={submit} className="note-form">
        <label htmlFor="note-text" className="sr-only">
          New note
        </label>
        <textarea
          id="note-text"
          rows={3}
          maxLength={5000}
          placeholder="Add a clinical note…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn primary" disabled={add.isPending || !text.trim()}>
          {add.isPending ? "Saving…" : "Add note"}
        </button>
      </form>
      {add.error && <ErrorMessage error={add.error} />}
      {del.error && <ErrorMessage error={del.error} />}

      {notes.error ? (
        <ErrorMessage error={notes.error} onRetry={() => notes.refetch()} />
      ) : notes.isPending ? (
        <p className="muted">Loading notes…</p>
      ) : notes.data.length === 0 ? (
        <p className="muted">No notes yet.</p>
      ) : (
        <ul className="notes">
          {notes.data.map((n) => (
            <li key={n.id} className="card note">
              <div className="note-head">
                <time className="muted" dateTime={n.timestamp}>
                  {fmtDateTime(n.timestamp)}
                </time>
                <button
                  className="btn small danger"
                  disabled={del.isPending && del.variables === n.id}
                  onClick={() => window.confirm("Delete this note?") && del.mutate(n.id)}
                >
                  Delete
                </button>
              </div>
              <p>{n.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
