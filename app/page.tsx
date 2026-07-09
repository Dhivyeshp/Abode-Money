"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

interface VerifyResult {
  match: boolean;
  confidence: number;
  reason: string;
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [targetName, setTargetName] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [candidate, setCandidate] = useState("");
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    fetch("/api/target")
      .then((res) => res.json())
      .then((data: { name: string | null }) => setTargetName(data.name))
      .catch(() => undefined);
  }, []);

  async function handleGenerate() {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenerateError(data.error ?? "Failed to generate name");
        return;
      }
      setTargetName(data.name);
      setVerifyResult(null);
      setVerifyError(null);
    } catch {
      setGenerateError("Failed to reach the server");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleVerify() {
    setIsVerifying(true);
    setVerifyError(null);
    setVerifyResult(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyError(
          data.error === "NO_TARGET" ? "No target name has been generated yet." : (data.error ?? "Verification failed")
        );
        return;
      }
      setVerifyResult(data);
    } catch {
      setVerifyError("Failed to reach the server");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1 className={styles.title}>Name Verification</h1>
        <p className={styles.subtitle}>Generate a target name from a prompt, then verify candidates against it.</p>

        <section className={styles.panel}>
          <h2>1. Generate a target name</h2>
          <textarea
            className={styles.textarea}
            rows={3}
            placeholder="e.g. Generate a random Arabic sounding name with an Al and ibn both involved. No longer than 5 words."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button className={styles.button} onClick={handleGenerate} disabled={isGenerating || prompt.trim().length === 0}>
            {isGenerating ? "Generating..." : "Generate"}
          </button>
          {generateError && <p className={styles.error}>{generateError}</p>}
          <p className={styles.targetRow}>
            Current target:{" "}
            <span className={styles.targetName}>{targetName ?? "(none yet)"}</span>
          </p>
        </section>

        <section className={styles.panel}>
          <h2>2. Verify a candidate name</h2>
          <input
            className={styles.input}
            type="text"
            placeholder="Candidate name"
            value={candidate}
            onChange={(e) => setCandidate(e.target.value)}
          />
          <button className={styles.button} onClick={handleVerify} disabled={isVerifying || candidate.trim().length === 0}>
            {isVerifying ? "Verifying..." : "Verify"}
          </button>
          {verifyError && <p className={styles.error}>{verifyError}</p>}
          {verifyResult && (
            <div className={`${styles.result} ${verifyResult.match ? styles.matched : styles.notMatched}`}>
              <span className={styles.resultHeadline}>
                {verifyResult.match ? "Match" : "No match"} · confidence {verifyResult.confidence.toFixed(2)}
              </span>
              <span className={styles.resultDetail}>{verifyResult.reason}</span>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
