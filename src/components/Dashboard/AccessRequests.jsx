import { useState } from "react";
import {
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  Tooltip,
} from "@mui/material";
import { MdContentCopy } from "react-icons/md";
import dayjs from "dayjs";
import { toast } from "sonner";
import { useUserProfileQuery } from "../../Redux/api/userApi";
import {
  accessRequestErrorMessage,
  useGetAccessRequestBlocksQuery,
  useGetAccessRequestsQuery,
  useGetPendingAccessRequestCountQuery,
  useUnblockAccessRequestEmailMutation,
} from "../../Redux/api/accessRequestApi";
import ApproveAccessRequestModal from "../Modals/ApproveAccessRequestModal";
import RejectAccessRequestModal from "../Modals/RejectAccessRequestModal";

const headCell = { fontWeight: 600, textAlign: "center" };
const cell = { textAlign: "center" };
const formatDate = (value) => (value ? dayjs(value).format("DD MMM YYYY, HH:mm") : "—");

const STATUS_CHIP = {
  pending: { label: "Pending", color: "warning" },
  processing: { label: "Approving…", color: "info" },
  approved: { label: "Approved", color: "success" },
  rejected: { label: "Rejected", color: "error" },
  cancelled: { label: "Closed", color: "default" },
  expired: { label: "Expired", color: "default" },
};

const CLOSED_REASON_TEXT = {
  accountCreated: "An account with this email was created separately.",
  accountExists: "An account with this email already existed.",
  companyDeleted: "Company no longer exists.",
  blocked: "Email blocked.",
};

const StatusChip = ({ status }) => {
  const chip = STATUS_CHIP[status] || { label: status, color: "default" };
  return <Chip size="small" label={chip.label} color={chip.color} />;
};

const actionSx = (bg, hover) => ({
  bgcolor: bg,
  color: "#fff",
  textTransform: "none",
  padding: "4px 10px",
  minWidth: 0,
  whiteSpace: "nowrap",
  "&:hover": { bgcolor: hover },
});

function LoadingOrError({ isLoading, isError, refetch }) {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-16">
        <CircularProgress />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="flex flex-col items-center py-16 gap-2 text-red-500">
        <p>There was an error while loading access requests.</p>
        <Button onClick={refetch} sx={{ textTransform: "none" }}>
          Try again
        </Button>
      </div>
    );
  }
  return null;
}

function EmptyRow({ colSpan, text }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} sx={{ textAlign: "center", py: 6, color: "#6b7280" }}>
        {text}
      </TableCell>
    </TableRow>
  );
}

function usePaging() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  return {
    page,
    rowsPerPage,
    setPage,
    pagination: (total) => (
      <TablePagination
        component="div"
        count={total || 0}
        page={page}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[5, 10, 25]}
        onPageChange={(_, p) => setPage(p)}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
      />
    ),
  };
}

function PendingTab({ onApprove, onReject }) {
  const { page, rowsPerPage, pagination } = usePaging();
  const { data, isLoading, isError, refetch } = useGetAccessRequestsQuery({
    status: "pending",
    page: page + 1,
    limit: rowsPerPage,
  });
  const rows = data?.data || [];

  if (isLoading || isError) return <LoadingOrError {...{ isLoading, isError, refetch }} />;

  return (
    <>
      <TableContainer component={Paper} sx={{ border: "1px solid #e6e6e6" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#C3D8E6" }}>
              <TableCell sx={headCell}>Name</TableCell>
              <TableCell sx={headCell}>Email</TableCell>
              <TableCell sx={headCell}>Phone</TableCell>
              <TableCell sx={headCell}>Designation</TableCell>
              <TableCell sx={headCell}>Message</TableCell>
              <TableCell sx={headCell}>Requested</TableCell>
              <TableCell sx={headCell}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={7} text="No pending access requests." />
            ) : (
              rows.map((r) => (
                <TableRow key={r._id}>
                  <TableCell sx={cell}>{r.name}</TableCell>
                  <TableCell sx={cell}>{r.email}</TableCell>
                  <TableCell sx={cell}>{r.phone}</TableCell>
                  <TableCell sx={cell}>{r.designation || "—"}</TableCell>
                  <TableCell sx={{ ...cell, maxWidth: 220 }}>
                    {r.message ? (
                      <Tooltip title={r.message}>
                        <span className="block truncate">{r.message}</span>
                      </Tooltip>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell sx={cell}>{formatDate(r.submittedAt)}</TableCell>
                  <TableCell sx={cell}>
                    {r.status === "processing" ? (
                      <StatusChip status="processing" />
                    ) : (
                      <div className="flex gap-2 justify-center">
                        <Button sx={actionSx("#3F80AE", "#70a4c7")} onClick={() => onApprove(r)}>
                          Approve
                        </Button>
                        <Button sx={actionSx("#6b7280", "#4b5563")} onClick={() => onReject(r, "reject")}>
                          Reject
                        </Button>
                        <Button sx={actionSx("#C0392B", "#a93226")} onClick={() => onReject(r, "rejectBlock")}>
                          Reject & block
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination(data?.meta?.total)}
    </>
  );
}

function HistoryTab({ onBlock }) {
  const { page, rowsPerPage, pagination } = usePaging();
  const { data, isLoading, isError, refetch } = useGetAccessRequestsQuery({
    status: "history",
    page: page + 1,
    limit: rowsPerPage,
  });
  const rows = data?.data || [];

  if (isLoading || isError) return <LoadingOrError {...{ isLoading, isError, refetch }} />;

  return (
    <>
      <TableContainer component={Paper} sx={{ border: "1px solid #e6e6e6" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#C3D8E6" }}>
              <TableCell sx={headCell}>Name</TableCell>
              <TableCell sx={headCell}>Email</TableCell>
              <TableCell sx={headCell}>Status</TableCell>
              <TableCell sx={headCell}>Details</TableCell>
              <TableCell sx={headCell}>Requested</TableCell>
              <TableCell sx={headCell}>Decided</TableCell>
              <TableCell sx={headCell}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={7} text="No past access requests yet." />
            ) : (
              rows.map((r) => {
                const details =
                  r.rejectionReason ||
                  CLOSED_REASON_TEXT[r.closedReason] ||
                  (r.status === "approved" && r.createdUser
                    ? `Account created for ${r.createdUser.name || r.email}`
                    : r.status === "expired"
                    ? "No response within 30 days."
                    : "—");
                return (
                  <TableRow key={r._id}>
                    <TableCell sx={cell}>{r.name}</TableCell>
                    <TableCell sx={cell}>{r.email}</TableCell>
                    <TableCell sx={cell}>
                      <StatusChip status={r.status} />
                    </TableCell>
                    <TableCell sx={{ ...cell, maxWidth: 260 }}>
                      <Tooltip title={details}>
                        <span className="block truncate">{details}</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell sx={cell}>{formatDate(r.submittedAt)}</TableCell>
                    <TableCell sx={cell}>{formatDate(r.decidedAt || r.updatedAt)}</TableCell>
                    <TableCell sx={cell}>
                      {r.status !== "approved" && r.closedReason !== "blocked" ? (
                        <Button sx={actionSx("#C0392B", "#a93226")} onClick={() => onBlock(r)}>
                          Block email
                        </Button>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination(data?.meta?.total)}
    </>
  );
}

function BlockedTab() {
  const { page, rowsPerPage, pagination } = usePaging();
  const { data, isLoading, isError, refetch } = useGetAccessRequestBlocksQuery({
    page: page + 1,
    limit: rowsPerPage,
  });
  const [unblock, { isLoading: unblocking }] = useUnblockAccessRequestEmailMutation();
  const [pendingId, setPendingId] = useState(null);
  const rows = data?.data || [];

  const handleUnblock = async (block) => {
    if (!window.confirm(`Unblock ${block.email}? They will be able to send access requests again.`)) return;
    setPendingId(block._id);
    try {
      await unblock(block._id).unwrap();
      toast.success(`${block.email} unblocked.`);
    } catch (error) {
      toast.error(accessRequestErrorMessage(error, "Failed to unblock."));
    } finally {
      setPendingId(null);
    }
  };

  if (isLoading || isError) return <LoadingOrError {...{ isLoading, isError, refetch }} />;

  return (
    <>
      <TableContainer component={Paper} sx={{ border: "1px solid #e6e6e6" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#C3D8E6" }}>
              <TableCell sx={headCell}>Email</TableCell>
              <TableCell sx={headCell}>Reason</TableCell>
              <TableCell sx={headCell}>Blocked on</TableCell>
              <TableCell sx={headCell}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={4} text="No blocked emails." />
            ) : (
              rows.map((b) => (
                <TableRow key={b._id}>
                  <TableCell sx={cell}>{b.email}</TableCell>
                  <TableCell sx={{ ...cell, maxWidth: 320 }}>
                    {b.reason ? (
                      <Tooltip title={b.reason}>
                        <span className="block truncate">{b.reason}</span>
                      </Tooltip>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell sx={cell}>{formatDate(b.createdAt)}</TableCell>
                  <TableCell sx={cell}>
                    <Button
                      sx={actionSx("#3F80AE", "#70a4c7")}
                      disabled={unblocking && pendingId === b._id}
                      onClick={() => handleUnblock(b)}
                    >
                      Unblock
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination(data?.meta?.total)}
    </>
  );
}

export default function AccessRequests() {
  const [tab, setTab] = useState(0);
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null); // { request, mode }
  const { data: profile } = useUserProfileQuery();
  const { data: countData } = useGetPendingAccessRequestCountQuery();
  const companyEmail = profile?.data?.email;
  const pendingCount = countData?.data?.count || 0;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(companyEmail);
      toast.success("Email copied.");
    } catch {
      toast.error("Couldn't copy. Please copy it manually.");
    }
  };

  return (
    <div className="px-10 py-8 bg-[#efefef] min-h-[92vh] rounded-lg">
      <div className="flex flex-col gap-1 mb-4">
        <p className="text-lg font-medium">Access Requests</p>
        <p className="text-sm text-gray-600">
          People can ask you for an employee account from the AlphaTrack app. Approve to create
          their account, reject, or block emails that keep requesting.
        </p>
      </div>

      {companyEmail && (
        <div className="flex items-center gap-2 bg-white border border-[#C3D8E6] rounded-md px-4 py-3 mb-5 text-sm">
          <span>
            New employees request access by entering your sign-in email:{" "}
            <span className="font-semibold">{companyEmail}</span>
          </span>
          <Tooltip title="Copy email">
            <IconButton size="small" onClick={copyEmail}>
              <MdContentCopy />
            </IconButton>
          </Tooltip>
        </div>
      )}

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 2, "& .MuiTab-root": { textTransform: "none", fontWeight: 500 } }}
      >
        <Tab label={pendingCount ? `Pending (${pendingCount})` : "Pending"} />
        <Tab label="History" />
        <Tab label="Blocked" />
      </Tabs>

      {tab === 0 && (
        <PendingTab
          onApprove={(r) => setApproving(r)}
          onReject={(r, mode) => setRejecting({ request: r, mode })}
        />
      )}
      {tab === 1 && <HistoryTab onBlock={(r) => setRejecting({ request: r, mode: "block" })} />}
      {tab === 2 && <BlockedTab />}

      <ApproveAccessRequestModal
        request={approving}
        open={!!approving}
        onClose={() => setApproving(null)}
      />
      <RejectAccessRequestModal
        request={rejecting?.request}
        mode={rejecting?.mode}
        open={!!rejecting}
        onClose={() => setRejecting(null)}
      />
    </div>
  );
}
