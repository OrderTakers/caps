"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import User from "@/models/User";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";
import jwt from "jsonwebtoken";

dotenv.config();

export async function login(formData: FormData) {
  const email = formData.get("email")?.toString().trim().toLowerCase();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    throw new Error("Email and password are required.");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || typeof mongoUri !== "string") {
    throw new Error("MongoDB connection string is not configured. Please set MONGODB_URI in .env.");
  }

  if (!mongoose.connection.readyState) {
    try {
      await mongoose.connect(mongoUri);
      console.log("Connected to MongoDB successfully");
    } catch (error) {
      console.error("MongoDB connection error:", error);
      throw new Error("Failed to connect to the database.");
    }
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new Error("Invalid email or password.");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Invalid email or password.");
  }

  // Generate a JWT token
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured. Please set it in .env.");
  }

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    jwtSecret,
    { expiresIn: "1d" }
  );

  // Set authentication cookie
  const cookieStore = cookies();
  (await cookieStore).set("auth_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    path: "/",
  });

  // Prepare plain user object
  const plainUser = {
    _id: user._id.toString(),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    year: user.year || 0,
    section: user.section || "",
    role: user.role,
  };

  console.log("User logged in:", plainUser);

  // Return user data for client-side store
  return plainUser;
}