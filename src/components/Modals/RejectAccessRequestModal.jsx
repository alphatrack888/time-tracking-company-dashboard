import { useEffect, useState } from "react";
import { Box, Button, CircularProgress, Modal, TextField } from "@mui/material";
import { toast } from "sonner";
import {
  accessRequestErrorMessage,
  useBlockAccessRequestEmailMutation,
  useRejectAccessRequestMutation,
} from "../../Redux/api/accessRequestApi";

const COPY = {
  reject: {
    title: "Reject access request",
    body: "The person is told by email that their request was declined. They can send a new request later.",
    reasonLabel: "Reason (optional, included in the email)",
    confirm: "Reject",
    success: "Request rejected.",
  },
  rejectBlock: {
    title: "Reject and block",
    body: "The request is rejected and this email can no longer send access requests to your company. You can unblock it later under Blocked.",
    reasonLabel: "Reason (optional, included in the rejection email)",
    confirm: "Reject & block",
    success: "Request rejected and email blocked.",
  },
  block: {
    title: "Block email",
    body: "This email will no longer be able to send access requests to your company. You can unblock it later under Blocked.",
    reasonLabel: "Note (optional, only visible to your company)",
    confirm: "Block",
    success: "Email blocked.",
  },
};

/**
 * mode: "reject" | "rejectBlock" (both need a pending request) |
 *       "block" (any email, e.g. from History).
 */
export default function RejectAccessRequestModal({ request, mode, open, onClose }) {
  const [reason, setReason] = useState("");
  const [reject, { isLoading: rejecting }] = useRejectAccessRequestMutation();
  const [block, { isLoading: blocking }] = useBlockAccessRequestEmailMutation();
  const isLoading = rejecting || blocking;
  const copy = COPY[mode] || COPY.reject;

  useEffect(() => {
    if (open) setReason("");
  }, [open, request?._id]);

  const handleConfirm = async () => {
    const trimmed = reason.trim();
    try {
      if (mode === "block") {
        await block({ email: request.email, ...(trimmed && { reason: trimmed }) }).unwrap();
      } else {
        await reject({
          id: request._id,
          data: { ...(trimmed && { reason: trimmed }), block: mode === "rejectBlock" },
        }).unwrap();
      }
      toast.success(copy.success);
      onClose();
    } catch (error) {
      toast.error(accessRequestErrorMessage(error, "Something went wrong. Please try again."));
      if (error?.status === 409 || error?.status === 404) onClose();
    }
  };

  return (
    <Modal open={open} onClose={isLoading ? undefined : onClose}>
      <Box
        sx={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: { xs: "92vw", md: 520 },
          bgcolor: "background.paper",
          borderRadius: 1,
          boxShadow: 24,
          p: 4,
        }}
      >
        <p className="text-[#1c1c1c] font-medium text-2xl mb-2">{copy.title}</p>
        <p className="text-sm text-gray-700 mb-1">
          <span className="font-medium">{request?.name}</span>
          {request?.name ? " · " : ""}
          {request?.email}
        </p>
        <p className="text-sm text-gray-600 mb-2">{copy.body}</p>
        <TextField
          label={copy.reasonLabel}
          fullWidth
          multiline
          minRows={3}
          margin="normal"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          inputProps={{ maxLength: 500 }}
          helperText={`${reason.length}/500`}
        />
        <div className="flex justify-end gap-2 mt-4">
          <Button
            onClick={onClose}
            disabled={isLoading}
            sx={{
              bgcolor: "#f0f0f0",
              color: "black",
              textTransform: "none",
              width: "100px",
              padding: "10px",
              "&:hover": { bgcolor: "#e0e0e0" },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading}
            sx={{
              bgcolor: "#C0392B",
              color: "#fff",
              textTransform: "none",
              minWidth: "130px",
              padding: "10px",
              "&:hover": { bgcolor: "#a93226" },
            }}
          >
            {isLoading ? <CircularProgress size={22} sx={{ color: "#fff" }} /> : copy.confirm}
          </Button>
        </div>
      </Box>
    </Modal>
  );
}
