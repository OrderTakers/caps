"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useModalStore, useAuthStore } from "@/lib/stores";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { Toaster, toast } from "sonner";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { register } from "@/action/register";

export default function SignupModal() {
  const { isCreateAccountOpen, setIsCreateAccountOpen, setIsLoginOpen } = useModalStore();
  const { setUser } = useAuthStore();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [year, setYear] = useState("");
  const [section, setSection] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (formData: FormData) => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      // Client-side validation for better UX
      const normalizedEmail = formData.get("email")?.toString().trim().toLowerCase() || "";
      const firstName = formData.get("firstName")?.toString().trim() || "";
      const lastName = formData.get("lastName")?.toString().trim() || "";
      const year = formData.get("year")?.toString() || "";
      const section = formData.get("section")?.toString().trim() || "";
      const schoolId = formData.get("schoolId")?.toString().trim() || "";
      const password = formData.get("password")?.toString() || "";
      const role = "student"; // Hardcode role to student

      if (!firstName || !lastName) throw new Error("Please enter both first and last name.");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) throw new Error("Please enter a valid email address.");
      if (!year || isNaN(Number(year)) || Number(year) < 1 || Number(year) > 5)
        throw new Error("Please enter a valid year (1-5).");
      if (!section) throw new Error("Please enter your section.");
      if (!schoolId) throw new Error("Please enter your school ID.");
      if (password.length < 6) throw new Error("Password must be at least 6 characters long.");

      // Add role to formData since it's no longer in the form
      formData.set("role", role);
      // Ensure schoolId is included in formData
      formData.set("schoolId", schoolId);

      // Submit to server action
      await register(formData);

      toast.success(`Account created for ${firstName} ${lastName} as ${role}!`, {
        className: "bg-green-100 text-green-800 border border-green-600 rounded-md shadow-sm py-2 px-4 text-sm font-medium",
        duration: 4000,
        position: "top-right",
      });
      
      setIsCreateAccountOpen(false);
      
      // Clear form
      setEmail("");
      setFirstName("");
      setLastName("");
      setYear("");
      setSection("");
      setSchoolId("");
      setPassword("");
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Signup failed.", {
        className: "bg-red-50 text-red-700 border border-red-200 rounded-md shadow-sm py-2 px-4 text-sm font-medium",
        duration: 4000,
        position: "top-right",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Toaster />
      <AnimatePresence>
        {isCreateAccountOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md relative max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 50 }}
            >
              {/* Close button */}
              <motion.button
                className="absolute top-4 right-4 text-black hover:text-gray-600"
                onClick={() => setIsCreateAccountOpen(false)}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                disabled={isLoading}
              >
                ✕
              </motion.button>

              <div className="text-center mb-6">
                <h1 className="text-xl font-bold text-black mb-2">CHMSU Fisheries System</h1>
                <h1 className="text-2xl font-bold text-black">Register for your Account</h1>
                <p className="text-sm text-black mt-1">Provide your details to complete registration.</p>
              </div>

              <form action={handleSignup} className="space-y-4">
                {/* First + Last name */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>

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

                {/* School ID */}
                <div>
                  <Label htmlFor="schoolId">School ID</Label>
                  <Input
                    id="schoolId"
                    name="schoolId"
                    value={schoolId}
                    onChange={(e) => setSchoolId(e.target.value)}
                    disabled={isLoading}
                    required
                  />
                </div>

                {/* Year + Section */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="year">School Year</Label>
                    <Input
                      id="year"
                      name="year"
                      type="number"
                      min="1"
                      max="5"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="section">Section</Label>
                    <Input
                      id="section"
                      name="section"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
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
                  {isLoading ? "Creating Account..." : "Register"}
                </Button>

                <div className="text-center mt-3">
                  <p className="text-sm text-black">
                    Already have an account?{" "}
                    <button
                      type="button"
                      className="text-[#16a34a] font-medium hover:underline disabled:opacity-50"
                      onClick={() => {
                        setIsCreateAccountOpen(false);
                        setIsLoginOpen(true);
                      }}
                      disabled={isLoading}
                    >
                      Sign In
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