"use client";

import { useMemo, useState } from "react";
import { GROUPS, ASSIGNMENTS, Group } from "@/lib/data";

type Rating = "up" | "down";
type RatingEntry = { rating: Rating | null; comment: string };
type RatingsMap = Record<string, RatingEntry>; // key = `${rateeName}|${assignmentId}`

const keyOf = (ratee: string, assignmentId: string) => `${ratee}|${assignmentId}`;

type Step =
  | { kind: "group" }
  | { kind: "name" }
  | { kind: "rate"; teammateIndex: number }
  | { kind: "review" }
  | { kind: "done" };

export default function PeerEvalForm() {
  const [groupId, setGroupId] = useState<string>("");
  const [raterName, setRaterName] = useState<string>("");
  const [ratings, setRatings] = useState<RatingsMap>({});
  const [step, setStep] = useState<Step>({ kind: "group" });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const group: Group | undefined = useMemo(
    () => GROUPS.find((g) => g.id === groupId),
    [groupId]
  );
  const teammates = useMemo(
    () => (group ? group.members.filter((m) => m !== raterName) : []),
    [group, raterName]
  );

  function setRating(ratee: string, assignmentId: string, rating: Rating) {
    setRatings((prev) => {
      const k = keyOf(ratee, assignmentId);
      const existing = prev[k] ?? { rating: null, comment: "" };
      return { ...prev, [k]: { ...existing, rating } };
    });
  }

  function setComment(ratee: string, assignmentId: string, comment: string) {
    setRatings((prev) => {
      const k = keyOf(ratee, assignmentId);
      const existing = prev[k] ?? { rating: null, comment: "" };
      return { ...prev, [k]: { ...existing, comment } };
    });
  }

  function teammateComplete(name: string): boolean {
    return ASSIGNMENTS.every((a) => {
      const e = ratings[keyOf(name, a.id)];
      if (!e || !e.rating) return false;
      if (e.rating === "down" && e.comment.trim().length < 5) return false;
      return true;
    });
  }

  function allComplete(): boolean {
    return teammates.every(teammateComplete);
  }

  async function submit() {
    setServerError(null);
    setSubmitting(true);
    try {
      const payload = {
        groupId,
        raterName,
        ratings: teammates.flatMap((t) =>
          ASSIGNMENTS.map((a) => {
            const e = ratings[keyOf(t, a.id)];
            return {
              rateeName: t,
              assignmentId: a.id,
              rating: e!.rating!,
              comment: e?.comment?.trim() || undefined,
            };
          })
        ),
      };
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setServerError(`Submission failed (${res.status}): ${j.error ?? "unknown"}`);
        setSubmitting(false);
        return;
      }
      setStep({ kind: "done" });
    } catch (err) {
      setServerError(`Network error: ${String(err)}`);
    } finally {
      setSubmitting(false);
    }
  }

  // Total steps for progress: group (1) + name (1) + teammates + review.
  const totalRateSteps = teammates.length;
  const stepIndex =
    step.kind === "group"
      ? 0
      : step.kind === "name"
      ? 1
      : step.kind === "rate"
      ? 2 + step.teammateIndex
      : step.kind === "review"
      ? 2 + totalRateSteps
      : 2 + totalRateSteps + 1;
  const totalSteps = 2 + totalRateSteps + 1; // group + name + teammates + review

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Peer Evaluation</h1>
        <p className="mt-1 text-sm text-slate-600">
          Confidential rating of teammates' contributions to the four group assignments.
          Responses are visible only to the instructors.
        </p>
        {step.kind !== "done" && (
          <div className="mt-4 h-2 w-full rounded-full bg-slate-200">
            <div
              className="h-2 rounded-full bg-blue-600 transition-all"
              style={{
                width: `${Math.min(100, (stepIndex / Math.max(1, totalSteps - 1)) * 100)}%`,
              }}
            />
          </div>
        )}
      </header>

      <main className="rounded-xl bg-white p-6 shadow">
        {step.kind === "group" && (
          <StepGroup
            value={groupId}
            onChange={setGroupId}
            onNext={() => setStep({ kind: "name" })}
          />
        )}

        {step.kind === "name" && group && (
          <StepName
            group={group}
            value={raterName}
            onChange={setRaterName}
            onBack={() => {
              setRaterName("");
              setStep({ kind: "group" });
            }}
            onNext={() => {
              // Reset ratings when (re)entering rating phase to keep state consistent.
              if (Object.keys(ratings).length === 0) setRatings({});
              setStep({ kind: "rate", teammateIndex: 0 });
            }}
          />
        )}

        {step.kind === "rate" && group && (
          <StepRate
            teammate={teammates[step.teammateIndex]}
            teammateIndex={step.teammateIndex}
            teammateCount={teammates.length}
            ratings={ratings}
            onSetRating={setRating}
            onSetComment={setComment}
            onBack={() => {
              if (step.teammateIndex === 0) setStep({ kind: "name" });
              else setStep({ kind: "rate", teammateIndex: step.teammateIndex - 1 });
            }}
            onNext={() => {
              if (step.teammateIndex + 1 < teammates.length) {
                setStep({ kind: "rate", teammateIndex: step.teammateIndex + 1 });
              } else {
                setStep({ kind: "review" });
              }
            }}
          />
        )}

        {step.kind === "review" && group && (
          <StepReview
            group={group}
            raterName={raterName}
            teammates={teammates}
            ratings={ratings}
            onBack={() =>
              setStep({ kind: "rate", teammateIndex: teammates.length - 1 })
            }
            onSubmit={submit}
            submitting={submitting}
            serverError={serverError}
            allComplete={allComplete()}
          />
        )}

        {step.kind === "done" && (
          <div className="text-center">
            <h2 className="text-xl font-semibold text-slate-900">Submission received</h2>
            <p className="mt-2 text-sm text-slate-600">
              Thank you. Your responses are confidential and visible only to the instructors.
              You can close this tab, or submit another response below.
            </p>
            <button
              onClick={() => {
                setGroupId("");
                setRaterName("");
                setRatings({});
                setServerError(null);
                setStep({ kind: "group" });
              }}
              className="mt-5 rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Submit another response
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

function StepGroup({
  value,
  onChange,
  onNext,
}: {
  value: string;
  onChange: (v: string) => void;
  onNext: () => void;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900">Which group are you in?</h2>
      <div className="mt-4 grid gap-3">
        {GROUPS.map((g) => (
          <label
            key={g.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
              value === g.id
                ? "border-blue-600 bg-blue-50"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <input
              type="radio"
              name="group"
              className="mt-1 h-4 w-4 accent-blue-600"
              checked={value === g.id}
              onChange={() => onChange(g.id)}
            />
            <div>
              <div className="font-medium text-slate-900">{g.name}</div>
              <div className="text-sm text-slate-500">
                {g.members.length} members: {g.members.join(", ")}
              </div>
            </div>
          </label>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <button
          disabled={!value}
          onClick={onNext}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

function StepName({
  group,
  value,
  onChange,
  onBack,
  onNext,
}: {
  group: Group;
  value: string;
  onChange: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900">
        Which member of {group.name} are you?
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        You will not be asked to rate yourself.
      </p>
      <div className="mt-4 grid gap-3">
        {group.members.map((m) => (
          <label
            key={m}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition ${
              value === m
                ? "border-blue-600 bg-blue-50"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <input
              type="radio"
              name="me"
              className="h-4 w-4 accent-blue-600"
              checked={value === m}
              onChange={() => onChange(m)}
            />
            <span className="font-medium text-slate-900">{m}</span>
          </label>
        ))}
      </div>
      <div className="mt-6 flex justify-between">
        <button
          onClick={onBack}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          Back
        </button>
        <button
          disabled={!value}
          onClick={onNext}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

function StepRate({
  teammate,
  teammateIndex,
  teammateCount,
  ratings,
  onSetRating,
  onSetComment,
  onBack,
  onNext,
}: {
  teammate: string;
  teammateIndex: number;
  teammateCount: number;
  ratings: RatingsMap;
  onSetRating: (ratee: string, assignmentId: string, rating: Rating) => void;
  onSetComment: (ratee: string, assignmentId: string, comment: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const allFilled = ASSIGNMENTS.every((a) => {
    const e = ratings[keyOf(teammate, a.id)];
    if (!e || !e.rating) return false;
    if (e.rating === "down" && e.comment.trim().length < 5) return false;
    return true;
  });

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-slate-900">
          Rate {teammate}
        </h2>
        <span className="text-xs text-slate-500">
          Teammate {teammateIndex + 1} of {teammateCount}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Thumbs up means {teammate} fulfilled the responsibilities they committed to in the
        Canvas work plan. Thumbs down means they did not. A 1 to 3 sentence explanation is
        required for any thumbs down.
      </p>

      <div className="mt-5 space-y-5">
        {ASSIGNMENTS.map((a) => {
          const k = keyOf(teammate, a.id);
          const entry = ratings[k] ?? { rating: null, comment: "" };
          return (
            <div key={a.id} className="rounded-lg border border-slate-200 p-4">
              <div className="font-medium text-slate-900">{a.label}</div>
              <div className="mt-3 flex gap-3">
                <ThumbButton
                  active={entry.rating === "up"}
                  variant="up"
                  onClick={() => onSetRating(teammate, a.id, "up")}
                />
                <ThumbButton
                  active={entry.rating === "down"}
                  variant="down"
                  onClick={() => onSetRating(teammate, a.id, "down")}
                />
              </div>
              {entry.rating === "down" && (
                <div className="mt-3">
                  <label className="text-sm font-medium text-slate-700">
                    Why thumbs down? (1 to 3 sentences, required)
                  </label>
                  <textarea
                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    rows={3}
                    value={entry.comment}
                    onChange={(e) => onSetComment(teammate, a.id, e.target.value)}
                    placeholder="For example: missed deadlines, failed to deliver agreed material, lack of responsiveness."
                  />
                  {entry.comment.trim().length > 0 && entry.comment.trim().length < 5 && (
                    <p className="mt-1 text-xs text-red-600">
                      Please provide a slightly longer explanation.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-between">
        <button
          onClick={onBack}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          Back
        </button>
        <button
          disabled={!allFilled}
          onClick={onNext}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {teammateIndex + 1 < teammateCount ? "Next teammate" : "Review"}
        </button>
      </div>
    </div>
  );
}

function ThumbButton({
  active,
  variant,
  onClick,
}: {
  active: boolean;
  variant: "up" | "down";
  onClick: () => void;
}) {
  const isUp = variant === "up";
  const base =
    "flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-3 font-medium transition";
  const styles = active
    ? isUp
      ? "border-emerald-600 bg-emerald-50 text-emerald-700"
      : "border-rose-600 bg-rose-50 text-rose-700"
    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50";
  return (
    <button type="button" onClick={onClick} className={`${base} ${styles}`}>
      <span className="text-xl" aria-hidden>
        {isUp ? "\u{1F44D}" : "\u{1F44E}"}
      </span>
      <span>{isUp ? "Thumbs up" : "Thumbs down"}</span>
    </button>
  );
}

function StepReview({
  group,
  raterName,
  teammates,
  ratings,
  onBack,
  onSubmit,
  submitting,
  serverError,
  allComplete,
}: {
  group: Group;
  raterName: string;
  teammates: string[];
  ratings: RatingsMap;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  serverError: string | null;
  allComplete: boolean;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-900">Review your responses</h2>
      <p className="mt-1 text-sm text-slate-500">
        {group.name} - submitting as <span className="font-medium">{raterName}</span>.
        Once you submit, you cannot edit your responses.
      </p>

      <div className="mt-5 space-y-4">
        {teammates.map((t) => (
          <div key={t} className="rounded-lg border border-slate-200 p-4">
            <div className="font-medium text-slate-900">{t}</div>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {ASSIGNMENTS.map((a) => {
                const e = ratings[keyOf(t, a.id)];
                if (!e || !e.rating) {
                  return (
                    <li key={a.id} className="text-amber-700">
                      {a.label}: not rated
                    </li>
                  );
                }
                return (
                  <li key={a.id}>
                    <span className="text-slate-500">{a.label}:</span>{" "}
                    {e.rating === "up" ? (
                      <span className="text-emerald-700">Thumbs up</span>
                    ) : (
                      <>
                        <span className="text-rose-700">Thumbs down</span>{" "}
                        <span className="text-slate-600">- "{e.comment.trim()}"</span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {serverError && (
        <div className="mt-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="mt-6 flex justify-between">
        <button
          onClick={onBack}
          disabled={submitting}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Back
        </button>
        <button
          disabled={!allComplete || submitting}
          onClick={onSubmit}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit"}
        </button>
      </div>
    </div>
  );
}
