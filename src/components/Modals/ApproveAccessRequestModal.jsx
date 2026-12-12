import { useEffect, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Modal,
  TextField,
} from "@mui/material";
import { MdOutlineLock } from "react-icons/md";
import { IoEye, IoEyeOff } from "react-icons/io5";
import { toast } from "sonner";
import {
  accessRequestErrorMessage,
  useApproveAccessRequestMutation,
} from "../../Redux/api/accessRequestApi";

/**
 * Approving creates the employee account the same way "Add Employee" does:
 * the company checks the details the requester entered, sets a password,
 * and the employee receives their login details by email.
 */
export default function ApproveAccessRequestModal({ request, open, onClose }) {
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [approve, { isLoading }] = useApproveAccessRequestMutation();

  useEffect(() => {
    if (request) {
      setForm({
        name: request.name || "",
        phone: request.phone || "",
        designation: request.designation || "",
        address: "",
        password: "",
      });
      setErrors({});
      setShowPassword(false);
    }
  }, [request]);

  const set = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleApprove = async () => {
    const next = {};
    if (!form.name?.trim() || form.name.trim().length < 2)
      next.name = "Name is required";
    if (!form.phone?.trim()) next.phone = "Phone is required";
    if (!form.password || form.password.length < 6)
      next.password = "Password must be at least 6 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      await approve({
        id: request._id,
        data: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          password: form.password,
          ...(form.designation.trim() && { designation: form.designation.trim() }),
          ...(form.address.trim() && { address: form.address.trim() }),
        },
      }).unwrap();
      toast.success(`${form.name.trim()} has been added as an employee.`);
      onClose();
    } catch (error) {
      toast.error(accessRequestErrorMessage(error, "Failed to approve the request."));
      // 409: decided by someone else or the email got an account meanwhile;
      // the list refreshes, so close instead of leaving a stale form open.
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
          width: { xs: "92vw", md: 720 },
          bgcolor: "background.paper",
          borderRadius: 1,
          boxShadow: 24,
          p: 4,
        }}
      >
        <p className="text-[#1c1c1c] font-medium text-2xl mb-1">
          Approve access request
        </p>
        <p className="text-sm text-gray-600 mb-4">
          An employee account will be created for{" "}
          <span className="font-medium">{request?.email}</span>. They will get
          their login details by email.
        </p>
        <div className="flex flex-col md:flex-row gap-4">
          <TextField
            label="Name"
            fullWidth
            margin="normal"
            value={form.name || ""}
            onChange={set("name")}
            error={!!errors.name}
            helperText={errors.name}
          />
          <TextField
            label="Email"
            fullWidth
            margin="normal"
            value={request?.email || ""}
            disabled
            helperText="The email they verified; it becomes their login."
          />
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <TextField
            label="Phone"
            fullWidth
            margin="normal"
            value={form.phone || ""}
            onChange={set("phone")}
            error={!!errors.phone}
            helperText={errors.phone}
          />
          <TextField
            label="Designation"
            fullWidth
            margin="normal"
            value={form.designation || ""}
            onChange={set("designation")}
          />
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <TextField
            label="Address (optional)"
            fullWidth
            margin="normal"
            value={form.address || ""}
            onChange={set("address")}
          />
          <TextField
            label="Password"
            type={showPassword ? "text" : "password"}
            fullWidth
            required
            margin="normal"
            value={form.password || ""}
            onChange={set("password")}
            error={!!errors.password}
            helperText={errors.password || "Sent to the employee by email."}
            InputProps={{
              startAdornment: <MdOutlineLock className="mr-2" />,
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showPassword ? "hide the password" : "display the password"}
                    onClick={() => setShowPassword((s) => !s)}
                    edge="end"
                  >
                    {showPassword ? (
                      <IoEyeOff className="text-2xl text-[#3F80AE]" />
                    ) : (
                      <IoEye className="text-2xl text-[#3F80AE]" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </div>
        <div className="flex justify-end gap-2 mt-6">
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
            onClick={handleApprove}
            disabled={isLoading}
            sx={{
              bgcolor: "#3F80AE",
              color: "#fff",
              textTransform: "none",
              minWidth: "160px",
              padding: "10px",
              "&:hover": { bgcolor: "#70a4c7" },
            }}
          >
            {isLoading ? (
              <CircularProgress size={22} sx={{ color: "#fff" }} />
            ) : (
              "Approve & create account"
            )}
          </Button>
        </div>
      </Box>
    </Modal>
  );
}
