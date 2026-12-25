import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ClipboardCheck,
  Eye,
  FileText,
  Search,
} from "lucide-react";
import { LoanStatusBadge } from "../../personal/components/LoanPageHeader";
import { formatLoanCurrency } from "../../personal/utils/loanFormatting";
import personalLoanApplicationService, {
  type ApplicationListFilters,
} from "../services/personalLoanApplicationService";
import { notifyError, notifySuccess } from "../../../../services/notifications";
import type {
  GroupLoanApplication,
  LoanApplication,
  LoanApplicationActivity,
  LoanApplicationListItem,
  LoanApplicationStatus,
  LoanDisbursementProof,
  PersonalLoanApplication,
  PersonalLoanApplicationSummary,
} from "../types";
import "./loan-applications.css";

type ViewKey = "personal" | "group";

const views: Array<{ key: ViewKey; label: string }> = [
  { key: "personal", label: "Personal Loan Applications" },
  { key: "group", label: "Group Loan Applications" },
];

type Props = {
  activeView: string;
  onEditApplication: (application: LoanApplication) => void;
  onViewChange: (view: string) => void;
};

type ProofLoadState = {
  applicationId: string;
  loading: boolean;
  proof: LoanDisbursementProof | null;
  error: string | null;
};

function applicationName(application: LoanApplicationListItem) {
  return application.applicantName;
}

function matchesView(application: LoanApplicationListItem, view: ViewKey) {
  if (view === "personal") return application.loanType === "Personal";
  return application.loanType === "Group";
}

function createActivity(
  action: string,
  note?: string,
): LoanApplicationActivity {
  return {
    action,
    actor: "Current user (demo)",
    date: new Date().toISOString(),
    note,
  };
}

function getPenaltyPeriodLabel(
  frequency: PersonalLoanApplication["repayment"]["frequency"],
  customIntervalDays?: number,
) {
  if (frequency === "Custom") return `${customIntervalDays ?? 1}-day period`;
  return {
    Daily: "day",
    Weekly: "week",
    Fortnightly: "fortnight",
    Monthly: "month",
  }[frequency];
}

function loadDisbursementProof(
  applicationId: string,
  requestId: number,
  requestIdRef: MutableRefObject<number>,
  setProofState: (state: ProofLoadState) => void,
) {
  setProofState({
    applicationId,
    loading: true,
    proof: null,
    error: null,
  });
  void personalLoanApplicationService
    .getDisbursementProof(applicationId)
    .then((proof) => {
      if (requestIdRef.current === requestId) {
        setProofState({
          applicationId,
          loading: false,
          proof,
          error: null,
        });
      }
    })
    .catch((error) => {
      if (requestIdRef.current === requestId) {
        setProofState({
          applicationId,
          loading: false,
          proof: null,
          error:
            error instanceof Error
              ? error.message
              : "Could not load the disbursement proof.",
        });
      }
    });
}

export default function LoanApplicationsModule({
  activeView,
  onEditApplication,
  onViewChange,
}: Props) {
  const queryClient = useQueryClient();
  const selectedView =
    views.find((view) => view.label === activeView)?.key ?? "personal";
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<LoanApplication | null>(null);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [workflowPending, setWorkflowPending] = useState(false);
  const [proofState, setProofState] = useState<ProofLoadState | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const [detailLoadError, setDetailLoadError] = useState<string | null>(null);
  const proofRequestId = useRef(0);
  const pageSize = 8;
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const filters: ApplicationListFilters = {
    page,
    limit: pageSize,
    search: debouncedQuery || undefined,
    loanType: selectedView === "personal" ? "Personal" : "Group",
  };
  const applicationsQuery = useQuery({
    queryKey: ["loan-applications", filters],
    queryFn: ({ signal }) =>
      personalLoanApplicationService.list(filters, signal),
  });
  const applications = applicationsQuery.data?.data ?? [];
  const total = applicationsQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageRows = applications.filter((application) =>
    matchesView(application, selectedView),
  );

  async function openApplicationDetails(listItem: LoanApplicationListItem) {
    const requestId = ++proofRequestId.current;
    setSelected(null);
    setWorkflowError(null);
    setDetailLoadError(null);
    setDetailLoadingId(listItem.id);
    setProofState(null);
    try {
      const application =
        listItem.loanType === "Personal"
          ? await personalLoanApplicationService.get(listItem.id)
          : listItem;
      if (proofRequestId.current !== requestId) return;
      setSelected(application);
      if (
        application.loanType === "Personal" &&
        application.status === "Pending Disbursement"
      ) {
        loadDisbursementProof(
          application.id,
          requestId,
          proofRequestId,
          setProofState,
        );
      }
    } catch (error) {
      if (proofRequestId.current === requestId) {
        setDetailLoadError(
          error instanceof Error
            ? error.message
            : "Could not load application details.",
        );
      }
    } finally {
      if (proofRequestId.current === requestId) setDetailLoadingId(null);
    }
  }

  async function changeStatus(
    application: LoanApplication,
    nextStatus: LoanApplicationStatus,
    action: string,
    note?: string,
  ) {
    const now = new Date().toISOString();
    const requestId = proofRequestId.current;
    setWorkflowError(null);
    setWorkflowPending(true);
    try {
      let updated: LoanApplication;
      if (application.loanType === "Personal") {
        if (nextStatus === "Pending Approval") {
          updated = await personalLoanApplicationService.verify(
            application.id,
            "pass",
            note,
          );
        } else if (nextStatus === "Returned for Correction") {
          updated = await personalLoanApplicationService.verify(
            application.id,
            "return",
            note,
          );
        } else if (nextStatus === "Pending Disbursement") {
          updated = await personalLoanApplicationService.decide(
            application.id,
            "accept",
            note,
          );
        } else if (nextStatus === "Rejected") {
          updated = await personalLoanApplicationService.decide(
            application.id,
            "reject",
            note,
          );
        } else {
          throw new Error(
            "This personal loan status transition is not available.",
          );
        }
      } else {
        updated = {
          ...application,
          status: nextStatus,
          verificationStatus:
            nextStatus === "Pending Approval"
              ? "Verified"
              : application.verificationStatus,
          verificationResult:
            nextStatus === "Pending Approval"
              ? "Passed"
              : application.verificationResult,
          currentApprovalLevel:
            nextStatus === "Pending Approval"
              ? "Awaiting assignment"
              : application.currentApprovalLevel,
          activity: [
            ...application.activity,
            { ...createActivity(`${action} (demo)`, note), date: now },
          ],
        };
      }
      setSelected(updated);
      if (
        updated.loanType === "Personal" &&
        updated.status === "Pending Disbursement"
      ) {
        loadDisbursementProof(
          updated.id,
          requestId,
          proofRequestId,
          setProofState,
        );
      }
      notifySuccess(action);
      void queryClient.invalidateQueries({ queryKey: ["loan-applications"] });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update this application.";
      setWorkflowError(message);
      notifyError(message);
    } finally {
      setWorkflowPending(false);
    }
  }

  async function disburseApplication(
    listItem: PersonalLoanApplication | PersonalLoanApplicationSummary,
  ) {
    setWorkflowError(null);
    setWorkflowPending(true);
    try {
      const application =
        "loan" in listItem
          ? listItem
          : await personalLoanApplicationService.get(listItem.id);
      const accountNo = await personalLoanApplicationService.disburse(
        application.id,
      );
      setSelected(null);
      notifySuccess(`Loan disbursed and account ${accountNo} created successfully.`);
      await queryClient.invalidateQueries({ queryKey: ["loan-applications"] });
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Could not approve this loan for disbursement.";
      setWorkflowError(message);
      notifyError(message);
    } finally {
      setWorkflowPending(false);
    }
  }

  async function rejectDisbursement(
    application: PersonalLoanApplication,
    note: string,
  ) {
    setWorkflowError(null);
    setWorkflowPending(true);
    try {
      const updated = await personalLoanApplicationService.rejectDisbursement(
        application.id,
        note,
      );
      setSelected(updated);
      notifySuccess("Disbursement rejected.");
      await queryClient.invalidateQueries({ queryKey: ["loan-applications"] });
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Could not reject this disbursement.";
      setWorkflowError(message);
      notifyError(message);
    } finally {
      setWorkflowPending(false);
    }
  }

  return (
    <div className="loan-applications-module">
      <header className="loan-applications-module__hero">
        <div>
          <span>LOAN OPERATIONS</span>
          <h1>{selectedView === "personal" ? "Personal Loan Applications" : "Group Loan Applications"}</h1>
          <p>Review applications, track their workflow, and take the required action.</p>
        </div>
        <div className="loan-applications-module__metrics" aria-label="Application summary">
          <div><strong>{total}</strong><span>Total records</span></div>
          <div><strong>{pageRows.filter(application => application.status !== "Draft" && application.status !== "Disbursed").length}</strong><span>In workflow</span></div>
          <div><strong>{pageRows.filter(application => application.status === "Pending Verification" || application.status === "Pending Approval" || application.status === "Pending Disbursement").length}</strong><span>Needs action</span></div>
        </div>
      </header>
      {applicationsQuery.error && (
        <div className="loan-application-load-error" role="alert">
          <span>
            {applicationsQuery.error instanceof Error
              ? applicationsQuery.error.message
              : "Could not load loan applications."}
          </span>
          <button
            type="button"
            onClick={() => void applicationsQuery.refetch()}
          >
            Retry
          </button>
        </div>
      )}
      {applicationsQuery.isLoading && (
        <p className="loan-application-loading" role="status">
          Loading loan applications…
        </p>
      )}
      <nav
        className="loan-application-tabs"
        aria-label="Loan application sections"
      >
        {views.map((view) => (
          <button
            type="button"
            className={selectedView === view.key ? "active" : ""}
            key={view.key}
            onClick={() => {
              proofRequestId.current += 1;
              setPage(1);
              setQuery("");
              setSelected(null);
              setProofState(null);
              setDetailLoadingId(null);
              setDetailLoadError(null);
              onViewChange(view.label);
            }}
          >
            {view.label}
          </button>
        ))}
      </nav>
      {detailLoadError && (
        <div className="loan-application-load-error" role="alert">
          <span>Could not load application details: {detailLoadError}</span>
        </div>
      )}

      {!selected && <section className="loan-application-list">
        <header className="loan-application-list__heading">
          <div>
            <h2>{views.find((view) => view.key === selectedView)?.label}</h2>
            <p>
              {selectedView === "personal"
                ? "Saved records from the existing personal loan application form."
                : "Submitted records from the group loan application form for this session."}
            </p>
          </div>
        </header>
        <div className="loan-application-filters">
          <label className="loan-application-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search applicant or member"
            />
          </label>
        </div>
        <div className="loan-application-table-wrap">
          <table className="loan-application-table">
            {selectedView === "personal" ? (
              <PersonalTableHead />
            ) : (
              <GroupTableHead />
            )}
            <tbody>
              {pageRows.map((application) => (
                <ApplicationRow
                  application={application}
                  key={application.id}
                  view={selectedView}
                  onView={() => openApplicationDetails(application)}
                  isLoading={detailLoadingId === application.id}
                />
              ))}
            </tbody>
          </table>
          {!pageRows.length &&
            !applicationsQuery.isLoading &&
            !applicationsQuery.error && (
              <div className="loan-application-empty">
                <ClipboardCheck size={28} />
                <strong>
                  {total
                    ? "No matching applications"
                    : "No applications submitted yet"}
                </strong>
                <span>
                  {total
                    ? "Try adjusting your search or filters."
                    : selectedView === "personal"
                      ? "Submit a personal loan application from New Loan Application to see it here."
                      : "Submit a group loan application to see it here."}
                </span>
              </div>
            )}
        </div>
        <footer className="loan-application-pagination">
          <span>
            Showing {total ? (page - 1) * pageSize + 1 : 0}–
            {Math.min(page * pageSize, total)} of {total}
          </span>
          <div>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>
            <b>
              {page} / {totalPages}
            </b>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </footer>
      </section>}
      {selected && (
        <ApplicationDetails
          application={selected}
          showDisbursementProof={
            selected.loanType === "Personal" &&
            selected.status === "Pending Disbursement"
          }
          proofState={
            proofState?.applicationId === selected.id ? proofState : null
          }
          onClose={() => {
            proofRequestId.current += 1;
            setSelected(null);
            setProofState(null);
            setWorkflowError(null);
          }}
          onStatusChange={changeStatus}
          onDisburse={disburseApplication}
          onRejectDisbursement={rejectDisbursement}
          onEditApplication={onEditApplication}
          workflowError={workflowError}
          workflowPending={workflowPending}
        />
      )}
    </div>
  );

  function PersonalTableHead() {
    return (
      <thead>
        <tr>
          <th>Applicant / Member</th>
          <th>Mobile</th>
          <th>Requested amount</th>
          <th>Status</th>
          <th>View</th>
        </tr>
      </thead>
    );
  }

  function GroupTableHead() {
    return (
      <thead>
        <tr>
          <th>Application ID</th>
          <th>Group name</th>
          <th>Group ID</th>
          <th>Group leader</th>
          <th>Members</th>
          <th>Branch</th>
          <th>Requested amount</th>
          <th>Application date</th>
          <th>Assigned employee</th>
          <th>Status</th>
          <th />
        </tr>
      </thead>
    );
  }
}

function ApplicationRow({
  application,
  view,
  onView,
  isLoading,
}: {
  application: LoanApplicationListItem;
  view: ViewKey;
  onView: () => void;
  isLoading: boolean;
}) {
  const viewButton = (
    <button
      type="button"
      className="loan-application-view"
      disabled={isLoading}
      onClick={onView}
    >
      <Eye size={14} />
      {isLoading ? " Loading…" : " View"}
    </button>
  );
  if (view === "personal" && application.loanType === "Personal") {
    return (
      <tr>
        <td>
          <strong>{application.applicantName}</strong>
          <small className="loan-application-member-id">{application.memberId}</small>
        </td>
        <td>{application.mobileNumber}</td>
        <td>{formatLoanCurrency(application.requestedAmount)}</td>
        <td>
          <LoanStatusBadge status={application.status} />
        </td>
        <td>{viewButton}</td>
      </tr>
    );
  }
  if (view === "group" && application.loanType === "Group") {
    return (
      <tr>
        <td>
          <strong>{application.id}</strong>
        </td>
        <td>{application.group.name}</td>
        <td>{application.group.id}</td>
        <td>{application.group.leaderName}</td>
        <td>{application.group.memberCount}</td>
        <td>{application.branch}</td>
        <td>{formatLoanCurrency(application.requestedAmount)}</td>
        <td>{application.applicationDate}</td>
        <td>{application.assignedEmployee}</td>
        <td>
          <LoanStatusBadge status={application.status} />
        </td>
        <td>{viewButton}</td>
      </tr>
    );
  }
  return null;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="loan-detail-section" data-section-title={title}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function DetailGrid({ values }: { values: Array<[string, string | number]> }) {
  return (
    <dl className="loan-detail-grid">
      {values.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function ApplicationDetails({
  application,
  showDisbursementProof,
  proofState,
  onClose,
  onStatusChange,
  onDisburse,
  onRejectDisbursement,
  onEditApplication,
  workflowError,
  workflowPending,
}: {
  application: LoanApplication;
  showDisbursementProof: boolean;
  proofState: ProofLoadState | null;
  onClose: () => void;
  onStatusChange: (
    application: LoanApplication,
    status: LoanApplicationStatus,
    action: string,
    note?: string,
  ) => Promise<void>;
  onDisburse: (application: PersonalLoanApplication) => Promise<void>;
  onRejectDisbursement: (
    application: PersonalLoanApplication,
    note: string,
  ) => Promise<void>;
  onEditApplication: (application: LoanApplication) => void;
  workflowError: string | null;
  workflowPending: boolean;
}) {
  const isPersonal = application.loanType === "Personal";
  const canDecidePersonalApplication =
    isPersonal &&
    (application.status === "Pending Verification" ||
      application.status === "Pending Approval");
  const statusDateLabel =
    application.status === "Draft" ? "Created" : "Submitted";
  const [reviewNote, setReviewNote] = useState("");
  const [reviewNoteError, setReviewNoteError] = useState("");

  function changeStatus(
    status: LoanApplicationStatus,
    action: string,
    noteRequired = false,
  ) {
    const note = reviewNote.trim();
    if (noteRequired && !note) {
      setReviewNoteError("Add a note explaining the rejection.");
      return;
    }
    setReviewNoteError("");
    void onStatusChange(application, status, action, note || undefined);
  }

  return (
    <section className="loan-application-detail" aria-label="Loan application details">
        <header className="loan-application-detail__header">
          <div>
            <button className="loan-application-detail__back" type="button" onClick={onClose}>
              <ArrowLeft size={16} /> Back to applications
            </button>
            <span>
              {application.id} · {application.loanType} Loan
            </span>
            <h2>{applicationName(application)}</h2>
            <p>
              <LoanStatusBadge status={application.status} /> · {application.branch} · {statusDateLabel}{" "}
              {application.submittedAt.slice(0, 10)}
            </p>
          </div>
          {canDecidePersonalApplication && (
            <div className="loan-application-detail__decision-actions">
              <button
                type="button"
                className="loan-primary"
                disabled={workflowPending}
                onClick={() =>
                  changeStatus("Pending Disbursement", "Application accepted")
                }
              >
                Accept
              </button>
              <button
                type="button"
                className="loan-secondary"
                disabled={workflowPending}
                onClick={() =>
                  changeStatus("Rejected", "Application rejected", true)
                }
              >
                Reject
              </button>
            </div>
          )}
        </header>
        {canDecidePersonalApplication && (
          <label className="loan-detail-decision-note">
            Rejection note (required when rejecting)
            <textarea
              value={reviewNote}
              onChange={(event) => {
                setReviewNote(event.target.value);
                setReviewNoteError("");
              }}
              maxLength={2000}
            />
            {reviewNoteError && <span role="alert">{reviewNoteError}</span>}
          </label>
        )}
        <div className="loan-application-detail__scroll">
          {isPersonal ? (
            <PersonalDetails application={application} />
          ) : (
            <GroupDetails application={application} />
          )}
          <DetailSection
            title={
              !isPersonal && application.status === "Pending Verification"
                ? "Application review"
                : "Verification details"
            }
          >
            <DetailGrid
              values={[
                ["Verification status", application.verificationStatus],
                ["Verification result", application.verificationResult],
                [
                  "Assigned verification officer",
                  application.verificationOfficer,
                ],
              ]}
            />
            {application.status === "Pending Verification" && !isPersonal && (
              <label className="loan-review-note">
                Review note
                <textarea
                  value={reviewNote}
                  onChange={(event) => {
                    setReviewNote(event.target.value);
                    setReviewNoteError("");
                  }}
                  maxLength={2000}
                />
              </label>
            )}
            {application.status === "Pending Verification" && !isPersonal && (
              <div className="loan-workflow-actions">
                <button
                  type="button"
                  className="loan-primary"
                  disabled={workflowPending}
                  onClick={() =>
                    changeStatus("Pending Approval", "Verification passed")
                  }
                >
                  Mark verified{isPersonal ? "" : " (demo)"}
                </button>
                <button
                  type="button"
                  className="loan-secondary"
                  disabled={workflowPending}
                  onClick={() =>
                    changeStatus(
                      "Returned for Correction",
                      "Verification returned for correction",
                      isPersonal,
                    )
                  }
                >
                  Return for correction{isPersonal ? "" : " (demo)"}
                </button>
              </div>
            )}
            {reviewNoteError &&
              (application.status === "Pending Verification" ||
                application.status === "Pending Approval") && (
                <p className="loan-review-note-error" role="alert">
                  {reviewNoteError}
                </p>
              )}
          </DetailSection>
          <DetailSection title="Assessment details">
            <DetailGrid
              values={[
                ["Assessment", "Not recorded in existing form"],
                ["Assessment result", "Not available"],
                ["Assessment note", "No assessment data has been submitted."],
              ]}
            />
          </DetailSection>
          <DetailSection
            title={
              isPersonal &&
              (application.status === "Pending Disbursement" ||
                application.status === "Disbursed" ||
                application.status === "Disbursement Rejected")
                ? "Loan disbursement"
                : "Application decision"
            }
          >
            <DetailGrid
              values={[
                ["Current status", application.status],
                ["Current approval level", application.currentApprovalLevel],
                ["Assigned approver", application.assignedApprover],
              ]}
            />
            {(application.status === "Pending Approval" ||
              application.status === "Pending Disbursement" ||
              application.status === "Disbursed" ||
              application.status === "Rejected" ||
              application.status === "Disbursement Rejected") && (
              <DetailGrid
                values={[
                  [
                    "Application decision",
                    application.applicationDecision || "—",
                  ],
                  [
                    "Application decision by",
                    application.applicationDecisionByName || "—",
                  ],
                  [
                    "Application decision date",
                    application.applicationDecisionAt?.slice(0, 10) || "—",
                  ],
                  [
                    "Application decision note",
                    application.applicationDecisionNote || "—",
                  ],
                ]}
              />
            )}
            {application.status === "Pending Approval" && !isPersonal && (
              <div className="loan-workflow-actions">
                <button
                  type="button"
                  className="loan-primary"
                  disabled={workflowPending}
                  onClick={() =>
                    changeStatus("Approved", "Application approved")
                  }
                >
                  Approve{isPersonal ? "" : " (demo)"}
                </button>
                <button
                  type="button"
                  className="loan-secondary"
                  disabled={workflowPending}
                  onClick={() =>
                    changeStatus("Rejected", "Application rejected", isPersonal)
                  }
                >
                  Reject{isPersonal ? "" : " (demo)"}
                </button>
              </div>
            )}
            {isPersonal &&
              application.status === "Pending Disbursement" && (
                <>
                  <label className="loan-review-note">
                    Disbursement rejection note (required to reject)
                    <textarea
                      value={reviewNote}
                      onChange={(event) => {
                        setReviewNote(event.target.value);
                        setReviewNoteError("");
                      }}
                      maxLength={2000}
                    />
                  </label>
                  <div className="loan-workflow-actions">
                    <button
                      type="button"
                      className="loan-primary"
                      disabled={workflowPending || !proofState?.proof}
                      title={
                        !proofState?.proof
                          ? "A verified proof image is required before approval."
                          : undefined
                      }
                      onClick={() => void onDisburse(application)}
                    >
                      Approve disbursement
                    </button>
                    <button
                      type="button"
                      className="loan-secondary"
                      disabled={workflowPending}
                      onClick={() => {
                        const note = reviewNote.trim();
                        if (!note) {
                          setReviewNoteError(
                            "Add a note explaining the rejection.",
                          );
                          return;
                        }
                        setReviewNoteError("");
                        void onRejectDisbursement(application, note);
                      }}
                    >
                      Reject disbursement
                    </button>
                  </div>
                  {reviewNoteError && (
                    <p className="loan-review-note-error" role="alert">
                      {reviewNoteError}
                    </p>
                  )}
                </>
              )}
            {isPersonal && application.status === "Returned for Correction" && (
              <div className="loan-workflow-actions">
                <button
                  type="button"
                  className="loan-primary"
                  onClick={() => onEditApplication(application)}
                >
                  Edit and resubmit
                </button>
              </div>
            )}
            {!isPersonal && application.status === "Draft" && (
              <div className="loan-workflow-actions">
                <button
                  type="button"
                  className="loan-primary"
                  onClick={() => onEditApplication(application)}
                >
                  Edit draft
                </button>
              </div>
            )}
            {isPersonal &&
              (application.status === "Disbursed" ||
                application.status === "Disbursement Rejected") && (
                <DetailGrid
                  values={[
                    [
                      "Disbursement decision",
                      application.disbursementDecision || "—",
                    ],
                    [
                      "Decision by",
                      application.disbursementDecisionByName || "—",
                    ],
                    [
                      "Decision date",
                      application.disbursementDecisionAt?.slice(0, 10) || "—",
                    ],
                    [
                      "Decision note",
                      application.disbursementDecisionNote || "—",
                    ],
                  ]}
                />
              )}
            {showDisbursementProof && (
              <DetailSection title="Proof of loan delivery">
                {proofState?.loading ? (
                  <p className="loan-detail-empty" role="status">
                    Loading proof image…
                  </p>
                ) : proofState?.error ? (
                  <p className="loan-account-modal-error" role="alert">
                    {proofState.error}
                  </p>
                ) : proofState?.proof ? (
                  <div className="loan-disbursement-proof">
                    <a
                      href={proofState.proof.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img
                        src={proofState.proof.downloadUrl}
                        alt={`Loan delivery proof for ${application.applicantName}`}
                      />
                    </a>
                    <p>
                      <strong>{proofState.proof.fileName}</strong>
                    </p>
                    <span>
                      Uploaded by {proofState.proof.uploadedByName} ·{" "}
                      {new Date(proofState.proof.uploadedAt).toLocaleString()}
                    </span>
                  </div>
                ) : (
                  <p className="loan-detail-empty">
                    {application.disbursementProofStatus === "Pending Upload"
                      ? "The agent has started an upload. The image is not verified yet."
                      : "The agent has not uploaded a delivery proof image yet."}
                  </p>
                )}
              </DetailSection>
            )}
            {workflowPending && (
              <p className="loan-detail-empty" role="status">
                Saving workflow update…
              </p>
            )}
            {workflowError && (
              <p className="loan-account-modal-error" role="alert">
                {workflowError}
              </p>
            )}
          </DetailSection>
          <DetailSection title="Internal notes">
            {application.internalNotes.length ? (
              application.internalNotes.map((note, index) => (
                <p className="loan-detail-note" key={`${note}-${index}`}>
                  {note}
                </p>
              ))
            ) : (
              <p className="loan-detail-empty">No internal notes recorded.</p>
            )}
          </DetailSection>
          <DetailSection title="Activity timeline">
            <ol className="loan-application-timeline">
              {application.activity.map((activity, index) => (
                <li key={`${activity.action}-${index}`}>
                  <i />
                  <div>
                    <strong>{activity.action}</strong>
                    <span>
                      {activity.actor} ·{" "}
                      {new Date(activity.date).toLocaleString()}
                    </span>
                    {activity.note && <p>{activity.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </DetailSection>
        </div>
    </section>
  );
}

function PersonalDetails({
  application,
}: {
  application: PersonalLoanApplication;
}) {
  return (
    <>
      <DetailSection title="Applicant / member information">
        <DetailGrid
          values={[
            ["Member name", application.applicantName],
            ["Member ID", application.memberId],
            ["Mobile number", application.mobileNumber],
          ]}
        />
      </DetailSection>
      <DetailSection title="Loan details">
        <DetailGrid
          values={[
            ["Product", application.loan.product],
            ["Purpose", application.purpose],
            [
              "Requested amount",
              formatLoanCurrency(application.requestedAmount),
            ],
            [
              "Loan duration",
              `${application.loan.duration} ${application.loan.durationUnit.toLowerCase()}`,
            ],
          ]}
        />
      </DetailSection>
      <DetailSection title="Interest, charges & assessment inputs">
        <DetailGrid
          values={[
            ["Interest method", application.interest.method],
            ["Annual interest rate", `${application.interest.annualRate}%`],
            [
              "Processing fee",
              formatLoanCurrency(application.interest.processingFee),
            ],
            [
              "Insurance charge",
              formatLoanCurrency(application.interest.insuranceCharge),
            ],
            [
              "Other charges",
              formatLoanCurrency(application.interest.otherCharges),
            ],
            [
              "Penalty configuration",
              application.interest.penaltyAmount > 0
                ? `${formatLoanCurrency(application.interest.penaltyAmount)} per overdue ${getPenaltyPeriodLabel(application.repayment.frequency, application.repayment.customIntervalDays)}, after ${application.repayment.gracePeriod} grace`
                : "No penalty",
            ],
            [
              "Estimated interest",
              formatLoanCurrency(application.interest.estimatedInterest),
            ],
            [
              "Estimated repayment",
              formatLoanCurrency(application.interest.estimatedTotalRepayment),
            ],
            [
              "Estimated instalment",
              formatLoanCurrency(application.interest.estimatedInstalment),
            ],
          ]}
        />
      </DetailSection>
      <DetailSection title="Repayment configuration">
        <DetailGrid
          values={[
            ["Frequency", application.repayment.frequency],
            ["First repayment date", application.repayment.firstRepaymentDate],
            [
              "Number of instalments",
              application.repayment.numberOfInstalments,
            ],
            ["Grace period", application.repayment.gracePeriod],
            [
              "Non-working day adjustment",
              application.repayment.nonWorkingDayAdjustment,
            ],
            ["Instalment rounding", application.repayment.roundingMethod],
          ]}
        />
      </DetailSection>
      <DetailSection title="Guarantor information">
        <DetailGrid
          values={[
            ["Name", application.guarantor.name],
            ["Relationship", application.guarantor.relationship],
            ["Mobile number", application.guarantor.mobileNumber],
            ["Address", application.guarantor.address],
            [
              "Identity verification",
              application.guarantor.identityVerificationStatus,
            ],
          ]}
        />
      </DetailSection>
      <DocumentsSection documents={application.documents} />
      <DetailSection title="Personal and financial information">
        <p className="loan-detail-empty">
          The submitted form contains member profile and loan information only;
          additional financial assessment data is not collected by the current
          form.
        </p>
      </DetailSection>
    </>
  );
}

function GroupDetails({ application }: { application: GroupLoanApplication }) {
  return (
    <>
      <DetailSection title="Group information">
        <DetailGrid
          values={[
            ["Group name", application.group.name],
            ["Group leader", application.group.leaderName],
            ["Number of members", application.group.memberCount],
            ["Mobile number", application.mobileNumber],
          ]}
        />
      </DetailSection>
      <DetailSection title="Group loan details">
        <DetailGrid
          values={[
            ["Product", application.loan.product],
            ["Purpose", application.purpose],
            [
              "Requested group amount",
              formatLoanCurrency(application.requestedAmount),
            ],
            [
              "Tenure",
              application.loan.tenure !== undefined &&
              application.loan.tenureType
                ? `${application.loan.tenure} ${application.loan.tenure === 1 ? application.loan.tenureType.slice(0, -1).toLowerCase() : application.loan.tenureType.toLowerCase()}`
                : `${application.loan.tenureMonths} months`,
            ],
          ]}
        />
      </DetailSection>
      <DetailSection title="Pricing & repayment configuration">
        <DetailGrid
          values={[
            ["Interest method", application.terms.interestMethod],
            ["Annual interest rate", `${application.terms.annualRate}%`],
            ["Repayment frequency", application.terms.frequency],
            [
              "Processing fee",
              formatLoanCurrency(application.terms.processingFee),
            ],
            [
              "Insurance charge",
              formatLoanCurrency(application.terms.insuranceCharge),
            ],
            [
              "Penalty configuration",
              application.terms.penaltyAmount > 0
                ? `${formatLoanCurrency(application.terms.penaltyAmount)} per overdue ${application.terms.frequency === "Custom" ? `${application.terms.customIntervalDays ?? 0}-day period` : application.terms.frequency.toLowerCase()}, after ${application.terms.gracePeriodDays} grace days`
                : "No penalty",
            ],
            ["Grace period", `${application.terms.gracePeriodDays} days`],
            ["First repayment date", application.terms.firstRepaymentDate],
            [
              "Estimated interest",
              formatLoanCurrency(application.terms.estimatedInterest),
            ],
            [
              "Estimated total repayment",
              formatLoanCurrency(application.terms.estimatedTotalRepayment),
            ],
            [
              "Estimated instalment",
              formatLoanCurrency(application.terms.estimatedInstalment),
            ],
            [
              "Indicative per-member principal",
              formatLoanCurrency(application.terms.perMemberPrincipal),
            ],
            [
              "Indicative per-member instalment",
              formatLoanCurrency(application.terms.perMemberInstalment),
            ],
            ["Number of instalments", application.terms.numberOfInstalments],
          ]}
        />
      </DetailSection>
      <DetailSection title="Amount per member">
        <div className="loan-detail-members">
          {application.terms.memberAllocations.map((allocation) => {
            const member = application.group.members.find(
              (item) => item.id === allocation.memberId,
            );
            return (
              <article key={allocation.memberId}>
                <strong>{member?.name ?? allocation.memberId}</strong>
                <span>{allocation.memberId}</span>
                <b>Requested {formatLoanCurrency(allocation.amount)}</b>
              </article>
            );
          })}
        </div>
      </DetailSection>
      <DetailSection title="Member documents">
        {application.memberDocuments.length ? (
          <div className="loan-detail-members">
            {application.memberDocuments.map((document, index) => (
              <article
                key={`${document.memberId}-${document.fileReference}-${index}`}
              >
                <strong>{document.name}</strong>
                <span>
                  {document.memberName} · {document.memberId}
                </span>
                <b>Linked from member profile</b>
              </article>
            ))}
          </div>
        ) : (
          <p className="loan-detail-empty">
            No uploaded documents were found in the selected member profiles.
          </p>
        )}
      </DetailSection>
      <DocumentsSection documents={application.documents} />
      <DetailSection title="Personal and financial information">
        <p className="loan-detail-empty">
          The submitted group form captures group membership and loan terms;
          additional financial assessment data is not collected by the current
          form.
        </p>
      </DetailSection>
    </>
  );
}

function DocumentsSection({
  documents,
}: {
  documents: LoanApplication["documents"];
}) {
  return (
    <DetailSection title="Uploaded documents">
      {documents.length ? (
        <div className="loan-detail-documents">
          {documents.map((document, index) => (
            <article key={`${document.category}-${document.name}-${index}`}>
              <FileText size={16} />
              <span>
                <strong>{document.name}</strong>
                <small>
                  {document.category
                    ? `${document.category.replaceAll("_", " ")} · `
                    : ""}
                  {document.type || "File"} · {Math.ceil(document.size / 1024)}{" "}
                  KB
                </small>
              </span>
            </article>
          ))}
        </div>
      ) : (
        <p className="loan-detail-empty">
          No documents were attached to this submission. The frontend does not
          upload documents to a server.
        </p>
      )}
    </DetailSection>
  );
}
