"use server";

import bcrypt from "bcryptjs";
import User from "@/models/User";
import { connectDB } from "@/lib/db";
import { useAuthStore } from "@/lib/stores";
import { redirect } from "next/navigation";

// Register
export async function register(data: {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  year?: string;
  section?: string;
}) {
  await connectDB();

  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new Error("Email already registered.");
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);

  const user = await User.create({
    ...data,
    password: hashedPassword,
    role: "user",
  });

  return user;
}

// Login
export async function login(email: string, password: string) {
  await connectDB();

  const user = await User.findOne({ email }).select("-password"); // Exclude password
  if (!user) throw new Error("User not found.");

  const isValid = await bcrypt.compare(password, (await User.findOne({ email }).select("+password")).password);
  if (!isValid) throw new Error("Invalid password.");

  // Update auth store with user data
  const { setUser } = useAuthStore.getState();
  await setUser(user.toObject()); // Convert to plain object

  // Redirect based on role
  const redirectPath = user.role === "admin" ? "/admin/dashboard" : "/user/userdashboard";
  console.log("Redirecting to:", redirectPath);
  redirect(redirectPath);

  return user; // Unreachable due to redirect, but satisfies TypeScript
}