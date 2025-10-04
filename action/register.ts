"use server";

import { redirect } from "next/navigation";
import { useAuthStore } from "@/lib/stores";
import User from "@/models/User";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";

dotenv.config();

export async function register(formData: FormData) {
  // Extract form data
  const email = formData.get("email") as string;
  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const schoolYear = formData.get("year") as string;
  const section = formData.get("section") as string;
  const schoolID = formData.get("schoolId") as string;
  const password = formData.get("password") as string;
  const role = formData.get("role") as string;

  // Validate inputs
  if (!email || !firstName || !lastName || !schoolYear || !section || !schoolID || !password || !role) {
    throw new Error("All fields are required.");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim().toLowerCase())) {
    throw new Error("Please enter a valid email address.");
  }

  const yearNum = Number(schoolYear);
  if (isNaN(yearNum) || yearNum < 1 || yearNum > 5) {
    throw new Error("Please enter a valid year (1-5).");
  }

  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  if (role.toLowerCase() !== "student") {
    throw new Error("Only student role is allowed.");
  }

  // Check and connect to MongoDB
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

  // Check for existing email
  const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
  if (existingUser) {
    throw new Error("Email already registered. Please sign in.");
  }

  // Check for existing school ID
  const existingSchoolID = await User.findOne({ schoolID: schoolID.trim() });
  if (existingSchoolID) {
    throw new Error("School ID already registered.");
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create new user - REMOVE the id field completely
  const newUser = new User({
    firstName,
    lastName,
    email: email.trim().toLowerCase(),
    schoolID: schoolID.trim(),
    schoolYear: schoolYear,
    section,
    password: hashedPassword,
    role: "student",
    status: "inactive",
    lastLogin: null,
    loginCount: 0,
  });

  // Save user to database
  try {
    await newUser.save();
    console.log("User created successfully:", newUser);
  } catch (error) {
    console.error("User creation error:", error);
    throw new Error("Failed to create user. Please try again.");
  }

  // Update auth store
  const { setUser } = useAuthStore.getState();
  await setUser(newUser.toObject());

  // Redirect to user dashboard
  redirect("/user/userdashboard");
}