"use client";
import DeletionApprovals from "@/components/assessment/deletion-approvals";
import AssignProfessionals from "@/components/assessment/assign-professionals";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { adminApi, type DeletionRequest } from "@/api/admin";

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<DeletionRequest[]>([]),
    [message, setMessage] = useState("");
  async function load() {
    try {
      setRows(await adminApi.list());
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load requests.");
    }
  }
  useEffect(() => {
    if (user) void load();
  }, [user]);
  if (loading) return <main className="wrap">Loading…</main>;
  if (!user)
    return (
      <main className="wrap">
        <Link href="/admin/login">Admin login</Link>
      </main>
    );
  return (
    <main className="wrap">
      <div className="toolbar">
        <div>
          <div className="eyebrow">
            {user.role === "admin" ? "Admin platform" : "My requests"}
          </div>
          <h1>Deletion approvals</h1>
          <p>
            Files and projects remain available until an admin approves their
            removal.
          </p>
        </div>
        <Link className="btn outline" href="/">
          Projects &amp; uploads
        </Link>
        {}
      </div>
      {user?.role === "admin" && <AssignProfessionals />}
      {user.role === "admin" && <DeletionApprovals onReviewed={load} />}
      {message && <p role="status">{message}</p>}
      <button className="btn ghost" onClick={() => void load()}>
        Refresh requests
      </button>
      {(user.role === "admin" ? rows.filter(r=>r.status!=="pending") : rows).length ? (
        (user.role === "admin" ? rows.filter(r=>r.status!=="pending") : rows).map((r) => (
          <section className="card" key={r.id} style={{ marginTop: 16 }}>
            <div className="toolbar">
              <div>
                <h2>{r.target_name}</h2>
                <p>
                  {r.project_name} · {r.target_kind} · {r.status}
                </p>
                <p>
                  Requested by {r.requester_name} ({r.requester_email})
                </p>
                <p>{new Date(r.requested_at).toLocaleString()}</p>
                {r.reason && <p>{r.reason}</p>}
                {r.review_note && <p>Review: {r.review_note}</p>}
              </div>

            </div>
          </section>
        ))
      ) : (
        <p>{user.role === "admin" ? "No previously reviewed requests." : "No deletion requests."}</p>
      )}
    </main>
  );
}
