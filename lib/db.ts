import { sql } from "@vercel/postgres";

// Idempotent schema creation. Called from /api/init-db once after deploy, and
// re-running it is safe. Existing tables are altered in place when needed.
export async function ensureSchema() {
  await sql`
    CREATE TABLE IF NOT EXISTS submissions (
      id            SERIAL PRIMARY KEY,
      group_id      VARCHAR(8)  NOT NULL,
      rater_name    VARCHAR(255) NOT NULL,
      submitted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  // Drop the old UNIQUE constraint if it exists (older deployments had one).
  // Multiple submissions per (group, rater) are now allowed.
  await sql`
    ALTER TABLE submissions
    DROP CONSTRAINT IF EXISTS submissions_group_id_rater_name_key
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS ratings (
      id              SERIAL PRIMARY KEY,
      submission_id   INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
      ratee_name      VARCHAR(255) NOT NULL,
      assignment_id   VARCHAR(32)  NOT NULL,
      rating          VARCHAR(8)   NOT NULL CHECK (rating IN ('up','down')),
      comment         TEXT
    );
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS ratings_submission_id_idx ON ratings(submission_id);
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS submissions_group_rater_idx
    ON submissions(group_id, rater_name)
  `;
}

export type SubmissionRow = {
  id: number;
  group_id: string;
  rater_name: string;
  submitted_at: string;
};

export type RatingRow = {
  id: number;
  submission_id: number;
  ratee_name: string;
  assignment_id: string;
  rating: "up" | "down";
  comment: string | null;
};

export { sql };
