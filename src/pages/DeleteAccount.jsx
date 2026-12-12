import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
  FormControlLabel,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { getBaseUrl } from "../utils/baseUrl";

// Public page (no sign-in needed) so employees of the Alpha Track mobile app
// can delete their account from the web. Linked from Google Play's
// "Delete account URL" and the privacy policy.
const DeleteAccount = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!confirmed) {
      setError("Please confirm that you understand the deletion is permanent.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${getBaseUrl()}/auth/delete-account/public`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setDone(true);
        setPassword("");
        return;
      }
      if (body?.errorCode === "DELETE_ACCOUNT_NOT_EMPLOYEE") {
        setError(
          "This is a company account. Company accounts can't be deleted here; please contact support."
        );
      } else if (res.status === 429) {
        setError("Too many attempts. Please wait a few minutes and try again.");
      } else {
        setError(body?.message || "Something went wrong. Please try again.");
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={2} sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Delete your Alpha Track account
        </Typography>

        {done ? (
          <Alert severity="success" sx={{ mt: 2 }}>
            Your account has been deleted. You have been signed out on all
            devices and can no longer sign in with these details.
          </Alert>
        ) : (
          <>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Employees using the Alpha Track mobile app can delete their
              account here, or in the app under Settings → Delete account.
            </Typography>
            <Typography variant="subtitle2">What is deleted</Typography>
            <Box component="ul" sx={{ mt: 0.5, mb: 2, pl: 3, typography: "body2" }}>
              <li>Your name, email, phone number, profile photo, address and designation</li>
              <li>Your saved location and the devices registered for notifications</li>
              <li>Your ability to sign in; this cannot be undone</li>
            </Box>
            <Typography variant="subtitle2">What your employer keeps</Typography>
            <Typography variant="body2" sx={{ mb: 3 }}>
              Time entries, leave and project records you created belong to your
              employer and stay in their records, no longer linked to your
              personal details, as needed for payroll and legal obligations.
            </Typography>

            <Box component="form" onSubmit={onSubmit} noValidate>
              <TextField
                label="Email"
                type="email"
                fullWidth
                required
                margin="normal"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <TextField
                label="Password"
                type="password"
                fullWidth
                required
                margin="normal"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <FormControlLabel
                sx={{ mt: 1 }}
                control={
                  <Checkbox
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                }
                label="I understand my account will be permanently deleted."
              />
              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}
              <Button
                type="submit"
                variant="contained"
                color="error"
                fullWidth
                sx={{ mt: 3 }}
                disabled={loading || !email || !password}
              >
                {loading ? "Deleting…" : "Delete my account"}
              </Button>
            </Box>
            <Typography variant="caption" display="block" sx={{ mt: 3 }} color="text.secondary">
              Company accounts and anyone who can't sign in: please contact
              support from the email address on the account.
            </Typography>
          </>
        )}
      </Paper>
    </Container>
  );
};

export default DeleteAccount;
