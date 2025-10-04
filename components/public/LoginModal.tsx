"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useModalStore, useAuthStore } from "@/lib/stores";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { login } from "@/action/login";

export default function LoginModal() {
  const { isLoginOpen, setIsLoginOpen, setIsCreateAccountOpen } = useModalStore();
  const { user, setUser, clearAuth } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (formData: FormData) => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      // Client-side validation
      const normalizedEmail = formData.get("email")?.toString().trim().toLowerCase() || "";
      const password = formData.get("password")?.toString() || "";

      if (!normalizedEmail) throw new Error("Email is required.");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) throw new Error("Please enter a valid email address.");
      if (!password) throw new Error("Password is required.");

      // Submit to server action
      const userData = await login(formData);

      // Set user data in store
      setUser({
        id: userData._id,
        ...userData
      });

      // Show success notification
      toast.success(`Login successful as ${userData.role}!`, {
        className: "bg-green-100 text-green-800 border border-green-600 rounded-md shadow-sm py-2 px-4 text-sm font-medium",
        duration: 4000,
        position: "top-right",
      });

      // Close modal
      setIsLoginOpen(false);

      // Clear form
      setEmail("");
      setPassword("");

      // Redirect based on role
      router.replace(userData.role === "admin" ? "/admin/dashboard" : "/user/userdashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed.", {
        className: "bg-red-50 text-red-700 border border-red-200 rounded-md shadow-sm py-2 px-4 text-sm font-medium",
        duration: 4000,
        position: "top-right",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Clear auth state if modal is reopened (handles logout case)
  useEffect(() => {
    if (isLoginOpen) {
      clearAuth();
      setEmail("");
      setPassword("");
    }
  }, [isLoginOpen, clearAuth]);

  return (
    <>
      <Toaster />
      <AnimatePresence>
        {isLoginOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md relative"
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
            >
              {/* Close button */}
              <motion.button
                className="absolute top-4 right-4 text-black hover:text-gray-600"
                onClick={() => setIsLoginOpen(false)}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                disabled={isLoading}
              >
                ✕
              </motion.button>

              <div className="text-center mb-6">
                <h1 className="text-xl font-bold text-black mb-2">CHMSU Fisheries System</h1>
                <h1 className="text-2xl font-bold text-black">Sign In to your Account</h1>
                <p className="text-sm text-black mt-1">Enter your credentials to access fisheries system.</p>
              </div>

              <form action={handleLogin} className="space-y-4">
                {/* Email */}
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    required
                  />
                </div>

                {/* Password */}
                <div className="relative">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-6 text-black hover:text-gray-600 disabled:opacity-50"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? "Hide password" : "Show password"}
                    disabled={isLoading}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-[#16a34a] text-white hover:bg-green-700"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing In..." : "Sign In"}
                </Button>

                <div className="text-center mt-3">
                  <p className="text-sm text-black">
                    Don't have an account?{" "}
                    <button
                      type="button"
                      className="text-[#16a34a] font-medium hover:underline disabled:opacity-50"
                      onClick={() => {
                        setIsLoginOpen(false);
                        setIsCreateAccountOpen(true);
                      }}
                      disabled={isLoading}
                    >
                      Sign Up
                    </button>
                  </p>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}