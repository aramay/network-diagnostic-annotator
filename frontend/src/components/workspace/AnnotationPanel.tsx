import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  History,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  DiagnosticAnnotation,
  DiagnosticAnnotationCreate,
  EvidenceSource,
  RootCauseCategory,
} from "@/lib/api";
import {
  EVIDENCE_SOURCE_LABELS,
  EVIDENCE_SOURCE_OPTIONS,
  ROOT_CAUSE_LABELS,
  ROOT_CAUSE_OPTIONS,
  formatUtcTimestamp,
} from "@/lib/labels";

interface EvidenceDraft {
  id: number;
  source: EvidenceSource;
  detail: string;
}

interface HypothesisDraft {
  id: number;
  text: string;
}

interface AnnotationPanelProps {
  ticketId: string | null;
  annotations: DiagnosticAnnotation[];
  isLoadingContext: boolean;
  onSubmitAnnotation: (payload: DiagnosticAnnotationCreate) => Promise<void>;
}

const SELECT_CLASSES =
  "border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

export function AnnotationPanel({
  ticketId,
  annotations,
  isLoadingContext,
  onSubmitAnnotation,
}: AnnotationPanelProps) {
  const [rootCauseCategory, setRootCauseCategory] =
    useState<RootCauseCategory>("rpki_invalid_or_hijack");
  const [evidenceDrafts, setEvidenceDrafts] = useState<EvidenceDraft[]>([
    { id: 1, source: "routing", detail: "" },
  ]);
  const [hypothesisDrafts, setHypothesisDrafts] = useState<HypothesisDraft[]>([
    { id: 1, text: "" },
  ]);
  const [reasoning, setReasoning] = useState("");
  const [author, setAuthor] = useState("");
  const [nextRowId, setNextRowId] = useState(2);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setRootCauseCategory("rpki_invalid_or_hijack");
    setEvidenceDrafts([{ id: 1, source: "routing", detail: "" }]);
    setHypothesisDrafts([{ id: 1, text: "" }]);
    setReasoning("");
    setAuthor("");
    setNextRowId(2);
    setFormError(null);
    setSuccessMessage(null);
  }, [ticketId]);

  const handleAddEvidence = () => {
    setEvidenceDrafts((prev) => [...prev, { id: nextRowId, source: "telemetry", detail: "" }]);
    setNextRowId((id) => id + 1);
  };

  const handleRemoveEvidence = (rowId: number) => {
    setEvidenceDrafts((prev) => prev.filter((row) => row.id !== rowId));
  };

  const handleUpdateEvidence = (
    rowId: number,
    patch: Partial<Pick<EvidenceDraft, "source" | "detail">>,
  ) => {
    setEvidenceDrafts((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row)),
    );
  };

  const handleAddHypothesis = () => {
    setHypothesisDrafts((prev) => [...prev, { id: nextRowId, text: "" }]);
    setNextRowId((id) => id + 1);
  };

  const handleRemoveHypothesis = (rowId: number) => {
    setHypothesisDrafts((prev) => prev.filter((row) => row.id !== rowId));
  };

  const handleUpdateHypothesis = (rowId: number, text: string) => {
    setHypothesisDrafts((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, text } : row)),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    if (!ticketId) {
      setFormError("Select an incident before submitting an annotation.");
      return;
    }

    const trimmedReasoning = reasoning.trim();
    if (trimmedReasoning.length === 0) {
      setFormError("Diagnostic reasoning is required before saving an annotation.");
      return;
    }

    const evidenceReferences = evidenceDrafts
      .map((row) => ({
        source: row.source,
        detail: row.detail.trim(),
      }))
      .filter((row) => row.detail.length > 0);

    const ruledOutHypotheses = hypothesisDrafts
      .map((row) => row.text.trim())
      .filter((text) => text.length > 0);

    const trimmedAuthor = author.trim();
    const payload: DiagnosticAnnotationCreate = {
      root_cause_category: rootCauseCategory,
      evidence_references: evidenceReferences,
      ruled_out_hypotheses: ruledOutHypotheses,
      reasoning: trimmedReasoning,
      ...(trimmedAuthor.length > 0 ? { author: trimmedAuthor } : {}),
    };

    setIsSubmitting(true);
    try {
      await onSubmitAnnotation(payload);
      setEvidenceDrafts([{ id: nextRowId, source: "routing", detail: "" }]);
      setHypothesisDrafts([{ id: nextRowId + 1, text: "" }]);
      setNextRowId((id) => id + 2);
      setReasoning("");
      setSuccessMessage("Annotation saved and appended to incident history.");
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Unexpected error while saving diagnostic annotation.";
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDisabled = !ticketId || isLoadingContext || isSubmitting;

  return (
    <section aria-label="Diagnostic Annotation Panel" className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>Diagnostic Annotation</span>
          </CardTitle>
          <CardDescription>
            {ticketId
              ? `Record structured root-cause reasoning for ${ticketId}`
              : "Select an incident to author a diagnostic annotation"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="root-cause-category">Root Cause Category</Label>
              <select
                id="root-cause-category"
                value={rootCauseCategory}
                onChange={(event) =>
                  setRootCauseCategory(event.target.value as RootCauseCategory)
                }
                disabled={isDisabled}
                className={SELECT_CLASSES}
              >
                {ROOT_CAUSE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Supporting Evidence</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={handleAddEvidence}
                  disabled={isDisabled}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>Add Evidence</span>
                </Button>
              </div>

              <div className="space-y-2">
                {evidenceDrafts.map((row, index) => (
                  <div key={row.id} className="flex items-start gap-1.5">
                    <select
                      aria-label={`Evidence source ${index + 1}`}
                      value={row.source}
                      onChange={(event) =>
                        handleUpdateEvidence(row.id, {
                          source: event.target.value as EvidenceSource,
                        })
                      }
                      disabled={isDisabled}
                      className={`${SELECT_CLASSES} w-32 shrink-0`}
                    >
                      {EVIDENCE_SOURCE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <Input
                      aria-label={`Evidence detail ${index + 1}`}
                      placeholder="e.g., RPKI invalid for unexpected origin ASN"
                      value={row.detail}
                      onChange={(event) =>
                        handleUpdateEvidence(row.id, { detail: event.target.value })
                      }
                      disabled={isDisabled}
                    />
                    {evidenceDrafts.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 text-muted-foreground"
                        aria-label={`Remove evidence ${index + 1}`}
                        onClick={() => handleRemoveEvidence(row.id)}
                        disabled={isDisabled}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Ruled-Out Hypotheses</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={handleAddHypothesis}
                  disabled={isDisabled}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>Add Hypothesis</span>
                </Button>
              </div>

              <div className="space-y-2">
                {hypothesisDrafts.map((row, index) => (
                  <div key={row.id} className="flex items-center gap-1.5">
                    <Input
                      aria-label={`Ruled-out hypothesis ${index + 1}`}
                      placeholder="e.g., Local device config unchanged during window"
                      value={row.text}
                      onChange={(event) => handleUpdateHypothesis(row.id, event.target.value)}
                      disabled={isDisabled}
                    />
                    {hypothesisDrafts.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 text-muted-foreground"
                        aria-label={`Remove hypothesis ${index + 1}`}
                        onClick={() => handleRemoveHypothesis(row.id)}
                        disabled={isDisabled}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="diagnostic-reasoning">Diagnostic Reasoning</Label>
              <Textarea
                id="diagnostic-reasoning"
                placeholder="Synthesize cross-layer evidence explaining the root cause and why alternative hypotheses were ruled out..."
                value={reasoning}
                onChange={(event) => {
                  setReasoning(event.target.value);
                  if (formError) {
                    setFormError(null);
                  }
                }}
                disabled={isDisabled}
                aria-invalid={formError !== null && reasoning.trim().length === 0}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="annotation-author">Author (optional)</Label>
              <Input
                id="annotation-author"
                placeholder="network-engineer"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                disabled={isDisabled}
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="size-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 className="size-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isDisabled}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Saving Annotation...</span>
                </>
              ) : (
                <span>Save Annotation</span>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>Annotation History</span>
            </CardTitle>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {annotations.length}
            </Badge>
          </div>
          <CardDescription>
            Append-only revision log persisted for this incident
          </CardDescription>
        </CardHeader>

        <CardContent>
          {annotations.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
              No annotations recorded yet for this incident.
            </p>
          ) : (
            <ol className="space-y-3">
              {annotations.map((annotation) => (
                <li
                  key={annotation.annotation_id}
                  className="rounded-lg border bg-muted/20 p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      Revision #{annotation.revision}
                    </span>
                    <Badge variant="outline" className="text-[11px]">
                      {ROOT_CAUSE_LABELS[annotation.root_cause_category]}
                    </Badge>
                  </div>

                  <p className="text-sm leading-relaxed text-foreground">
                    {annotation.reasoning}
                  </p>

                  {annotation.evidence_references.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Evidence
                      </p>
                      <ul className="space-y-1">
                        {annotation.evidence_references.map((ref, idx) => (
                          <li
                            key={`${annotation.annotation_id}-ev-${idx}`}
                            className="flex items-start gap-1.5 text-xs"
                          >
                            <Badge variant="secondary" className="text-[10px] shrink-0">
                              {EVIDENCE_SOURCE_LABELS[ref.source]}
                            </Badge>
                            <span className="text-foreground/90">{ref.detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {annotation.ruled_out_hypotheses.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Ruled Out
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-xs text-muted-foreground">
                        {annotation.ruled_out_hypotheses.map((hypothesis, idx) => (
                          <li key={`${annotation.annotation_id}-hyp-${idx}`}>{hypothesis}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-[11px] text-muted-foreground">
                    <span>By {annotation.author}</span>
                    <span className="font-mono">{formatUtcTimestamp(annotation.created_at)}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
