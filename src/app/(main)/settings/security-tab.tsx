"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api, getErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff, Shield, Trash2, KeyRound, Copy, Check } from "lucide-react";

export default function SecuritySettingsTab() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();

  // Two-factor authentication state
  const twoFactorEnabled = user?.twoFactorEnabled ?? false;
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupStep, setSetupStep] = useState<"qr" | "backupCodes">("qr");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [isStartingSetup, setIsStartingSetup] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [disableOpen, setDisableOpen] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [isDisabling, setIsDisabling] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChangePassword = async () => {
    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("All password fields are required");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      toast.error("Password must contain at least one uppercase letter");
      return;
    }

    if (!/[a-z]/.test(newPassword)) {
      toast.error("Password must contain at least one lowercase letter");
      return;
    }

    if (!/[0-9]/.test(newPassword)) {
      toast.error("Password must contain at least one number");
      return;
    }

    try {
      setIsChangingPassword(true);

      await api.post("/auth/change-password", {
        currentPassword,
        newPassword,
      });

      toast.success("Password changed successfully");
      
      // Clear form
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to change password");
      console.error("Failed to change password:", error);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    // TODO: Implement account deletion
    toast.error("Account deletion is not yet implemented");
  };

  const handleStartSetup = async () => {
    setIsStartingSetup(true);
    try {
      const response = await api.post("/auth/2fa/setup");
      setQrCodeDataUrl(response.data.data.qrCodeDataUrl);
      setOtpauthUri(response.data.data.otpauthUri);
      setSetupStep("qr");
      setVerifyCode("");
      setSetupOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsStartingSetup(false);
    }
  };

  const handleVerifySetup = async () => {
    if (verifyCode.length !== 6) {
      toast.error("Enter the 6-digit code from your authenticator app");
      return;
    }
    setIsVerifying(true);
    try {
      const response = await api.post("/auth/2fa/verify", { code: verifyCode });
      setBackupCodes(response.data.data.backupCodes);
      setSetupStep("backupCodes");
      updateUser({ twoFactorEnabled: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCopyBackupCodes = async () => {
    await navigator.clipboard.writeText(backupCodes.join("\n"));
    setCopiedCodes(true);
    toast.success("Backup codes copied");
  };

  const handleFinishSetup = () => {
    setSetupOpen(false);
    setCopiedCodes(false);
    setBackupCodes([]);
    toast.success("Two-factor authentication enabled");
  };

  const handleDisable2FA = async () => {
    if (!disablePassword) {
      toast.error("Enter your password to disable two-factor authentication");
      return;
    }
    setIsDisabling(true);
    try {
      await api.post("/auth/2fa/disable", { password: disablePassword });
      updateUser({ twoFactorEnabled: false });
      toast.success("Two-factor authentication disabled");
      setDisableOpen(false);
      setDisablePassword("");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsDisabling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Change Password
          </CardTitle>
          <CardDescription>
            Update your password to keep your account secure
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Password */}
          <div className="space-y-2">
            <Label htmlFor="currentPassword">Current Password</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-2">
            <Label htmlFor="newPassword">New Password</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Must be at least 8 characters with uppercase, lowercase, and numbers
            </p>
          </div>

          {/* Confirm New Password */}
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Password Strength Indicator */}
          {newPassword && (
            <div className="space-y-2">
              <div className="text-xs font-medium">Password Strength:</div>
              <div className="space-y-1 text-xs">
                <div className={newPassword.length >= 8 ? "text-green-600" : "text-muted-foreground"}>
                  {newPassword.length >= 8 ? "✓" : "○"} At least 8 characters
                </div>
                <div className={/[A-Z]/.test(newPassword) ? "text-green-600" : "text-muted-foreground"}>
                  {/[A-Z]/.test(newPassword) ? "✓" : "○"} One uppercase letter
                </div>
                <div className={/[a-z]/.test(newPassword) ? "text-green-600" : "text-muted-foreground"}>
                  {/[a-z]/.test(newPassword) ? "✓" : "○"} One lowercase letter
                </div>
                <div className={/[0-9]/.test(newPassword) ? "text-green-600" : "text-muted-foreground"}>
                  {/[0-9]/.test(newPassword) ? "✓" : "○"} One number
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              onClick={handleChangePassword}
              disabled={isChangingPassword}
            >
              {isChangingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Changing Password...
                </>
              ) : (
                "Change Password"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Two-Factor Authentication */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription>
            Require a code from an authenticator app in addition to your password when signing in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="text-sm">
              Status:{" "}
              <span className={twoFactorEnabled ? "text-green-600 font-medium" : "text-muted-foreground"}>
                {twoFactorEnabled ? "Enabled" : "Disabled"}
              </span>
            </div>
            {twoFactorEnabled ? (
              <Button variant="outline" onClick={() => setDisableOpen(true)}>
                Disable
              </Button>
            ) : (
              <Button onClick={handleStartSetup} disabled={isStartingSetup}>
                {isStartingSetup ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : null}
                Enable 2FA
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2FA setup dialog */}
      <Dialog open={setupOpen} onOpenChange={(open) => !open && setSetupOpen(false)}>
        <DialogContent>
          {setupStep === "qr" ? (
            <>
              <DialogHeader>
                <DialogTitle>Scan this QR code</DialogTitle>
                <DialogDescription>
                  Scan with Google Authenticator, Authy, or any TOTP app, then enter the 6-digit
                  code it shows.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col items-center gap-3 py-2">
                {qrCodeDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- data: URL, not a static asset
                  <img src={qrCodeDataUrl} alt="2FA QR code" className="h-48 w-48" />
                )}
                <p className="text-xs text-muted-foreground break-all text-center">{otpauthUri}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="verifyCode">Verification code</Label>
                <Input
                  id="verifyCode"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.trim())}
                  placeholder="123456"
                  maxLength={6}
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button onClick={handleVerifySetup} disabled={isVerifying}>
                  {isVerifying && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Verify & Enable
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Save your backup codes</DialogTitle>
                <DialogDescription>
                  Each code can be used once to sign in if you lose access to your authenticator
                  app. Store them somewhere safe — they won't be shown again.
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-2 rounded-md bg-muted p-4 font-mono text-sm">
                {backupCodes.map((code) => (
                  <div key={code}>{code}</div>
                ))}
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={handleCopyBackupCodes}>
                  {copiedCodes ? (
                    <Check className="h-4 w-4 mr-2" />
                  ) : (
                    <Copy className="h-4 w-4 mr-2" />
                  )}
                  Copy codes
                </Button>
                <Button onClick={handleFinishSetup}>Done</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 2FA disable dialog */}
      <Dialog open={disableOpen} onOpenChange={(open) => !open && setDisableOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disable two-factor authentication</DialogTitle>
            <DialogDescription>
              Enter your password to confirm. This will remove the extra verification step at login.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="disablePassword">Password</Label>
            <Input
              id="disablePassword"
              type="password"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder="Enter your password"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="destructive" onClick={handleDisable2FA} disabled={isDisabling}>
              {isDisabling && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Disable 2FA
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account */}
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />
            Delete Account
          </CardTitle>
          <CardDescription>
            Permanently delete your account and all associated data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Delete Account</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete your
                  account and remove all your data from our servers, including:
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Your profile and settings</li>
                    <li>All your ratings and reviews</li>
                    <li>Your game lists</li>
                    <li>Your activity history</li>
                  </ul>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAccount}
                  className="bg-destructive hover:bg-destructive/90"
                >
                  Delete Account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
