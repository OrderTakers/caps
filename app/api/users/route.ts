// api/users/route.ts
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";

dotenv.config();

// MongoDB connection utility
async function connectToDatabase() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || typeof mongoUri !== "string") {
    throw new Error("MongoDB connection string not configured");
  }

  if (mongoose.connection.readyState === 0) {
    try {
      await mongoose.connect(mongoUri, { bufferCommands: false });
      console.log("✅ Connected to MongoDB");
    } catch (error) {
      console.error("❌ MongoDB connection error:", error);
      throw error;
    }
  }
}

// GET /api/users - fetch all users
export async function GET() {
  try {
    await connectToDatabase();
    const users = await User.find().select("-password").lean();
    
    // Transform the data to ensure consistent structure
    const transformedUsers = users.map((user: any) => ({
      _id: user._id.toString(),
      schoolID: user.schoolID || "",
      email: user.email || "",
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      schoolYear: user.schoolYear || "",
      section: user.section || "",
      profileImage: user.profileImage || "",
      role: user.role || "student",
      status: user.status || "inactive",
      lastLogin: user.lastLogin || null,
      createdAt: user.createdAt || new Date().toISOString(),
      loginCount: user.loginCount || 0,
    }));
    
    return NextResponse.json(transformedUsers, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

// POST /api/users - create a new user
export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { schoolID, firstName, lastName, email, role, schoolYear, section, password, profileImage } = body;

    console.log("POST request body:", body);

    if (!schoolID || !firstName || !lastName || !email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Check if schoolID already exists
    const existingUserBySchoolID = await User.findOne({ schoolID });
    if (existingUserBySchoolID) {
      return NextResponse.json({ error: "School ID already registered" }, { status: 400 });
    }

    // Check if email already exists
    const existingUserByEmail = await User.findOne({ email });
    if (existingUserByEmail) {
      return NextResponse.json({ error: "Email already registered" }, { status: 400 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Prepare user data based on role
    const userData: any = {
      schoolID,
      firstName,
      lastName,
      email,
      role: role || "student",
      password: hashedPassword,
      status: "inactive",
      profileImage: profileImage || "",
    };

    // Only add schoolYear and section for students
    if (role === "student") {
      if (!schoolYear || !section) {
        return NextResponse.json({ error: "School Year and section are required for students" }, { status: 400 });
      }
      userData.schoolYear = schoolYear;
      userData.section = section;
    } else {
      // Clear student fields for non-students
      userData.schoolYear = "";
      userData.section = "";
    }

    // Validate profile image if provided
    if (profileImage && profileImage.trim() !== "") {
      if (!profileImage.startsWith('data:image/')) {
        return NextResponse.json({ error: "Invalid image format. Please upload a valid image." }, { status: 400 });
      }
    }

    const newUser = new User(userData);
    await newUser.save();

    // Return user without password
    const userObject = newUser.toObject();
    const { password: _, ...userWithoutPassword } = userObject;
    
    console.log("✅ User created successfully:", { 
      id: userWithoutPassword._id,
      name: `${userWithoutPassword.firstName} ${userWithoutPassword.lastName}`,
      hasProfileImage: !!userWithoutPassword.profileImage,
      profileImageLength: userWithoutPassword.profileImage?.length
    });

    return NextResponse.json(userWithoutPassword, { status: 201 });
  } catch (error: any) {
    console.error("Error creating user:", error);
    
    if (error.name === 'ValidationError') {
      const validationErrors: string[] = [];
      if (error.errors) {
        for (const field in error.errors) {
          validationErrors.push(error.errors[field].message);
        }
      }
      return NextResponse.json({ 
        error: "Validation failed", 
        details: validationErrors 
      }, { status: 400 });
    }
    
    return NextResponse.json({ error: "Failed to create user: " + error.message }, { status: 500 });
  }
}

// PUT /api/users - update a user (using save() method for better validation control)
export async function PUT(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { userId, updates } = body;

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    // Validate user ID format
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Invalid user ID format" }, { status: 400 });
    }

    // Get the user document
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    console.log("PUT request for user ID:", userId, "Current role:", user.role, "Updates:", updates);

    // Validate profile image if provided
    if (updates.profileImage && updates.profileImage.trim() !== "") {
      if (!updates.profileImage.startsWith('data:image/')) {
        return NextResponse.json({ error: "Invalid image format. Please upload a valid image." }, { status: 400 });
      }
    }

    // Remove password from updates if present
    if (updates.password) {
      delete updates.password;
    }

    // Determine the target role
    const targetRole = updates.role || user.role;

    // Update user fields
    Object.keys(updates).forEach(key => {
      if (key !== 'password' && updates[key] !== undefined) {
        user[key] = updates[key];
      }
    });

    // Handle student fields based on role
    if (targetRole !== "student") {
      // For non-student roles, clear student fields
      user.schoolYear = "";
      user.section = "";
    } else {
      // For student role, ensure required fields
      if (!user.schoolYear) {
        return NextResponse.json({ error: "School Year is required for students" }, { status: 400 });
      }
      if (!user.section) {
        return NextResponse.json({ error: "Section is required for students" }, { status: 400 });
      }
    }

    // Check uniqueness for schoolID
    if (updates.schoolID && updates.schoolID !== user.schoolID) {
      const existingUser = await User.findOne({ schoolID: updates.schoolID });
      if (existingUser && existingUser._id.toString() !== userId) {
        return NextResponse.json({ error: "School ID already exists" }, { status: 400 });
      }
    }

    // Check uniqueness for email
    if (updates.email && updates.email !== user.email) {
      const existingUser = await User.findOne({ email: updates.email });
      if (existingUser && existingUser._id.toString() !== userId) {
        return NextResponse.json({ error: "Email already exists" }, { status: 400 });
      }
    }

    console.log("Saving user with data:", {
      role: user.role,
      schoolYear: user.schoolYear,
      section: user.section,
      schoolID: user.schoolID,
      email: user.email
    });

    // Save the user - this will run validators
    await user.save();

    // Remove password from response
    const userObject = user.toObject();
    const { password: _, ...userWithoutPassword } = userObject;

    // Ensure consistent response format
    const responseData = {
      _id: userWithoutPassword._id.toString(),
      schoolID: userWithoutPassword.schoolID || "",
      email: userWithoutPassword.email || "",
      firstName: userWithoutPassword.firstName || "",
      lastName: userWithoutPassword.lastName || "",
      schoolYear: userWithoutPassword.schoolYear || "",
      section: userWithoutPassword.section || "",
      profileImage: userWithoutPassword.profileImage || "",
      role: userWithoutPassword.role || "student",
      status: userWithoutPassword.status || "inactive",
      lastLogin: userWithoutPassword.lastLogin || null,
      createdAt: userWithoutPassword.createdAt || new Date().toISOString(),
      loginCount: userWithoutPassword.loginCount || 0,
    };

    console.log("✅ User updated successfully:", {
      id: responseData._id,
      name: `${responseData.firstName} ${responseData.lastName}`,
      role: responseData.role,
      schoolYear: responseData.schoolYear,
      section: responseData.section
    });

    return NextResponse.json(responseData, { status: 200 });
  } catch (error: any) {
    console.error("Error updating user:", error);
    
    if (error.name === 'ValidationError') {
      const validationErrors: string[] = [];
      if (error.errors) {
        for (const field in error.errors) {
          validationErrors.push(`${field}: ${error.errors[field].message}`);
        }
      }
      return NextResponse.json({ 
        error: "Validation failed", 
        details: validationErrors 
      }, { status: 400 });
    }
    
    if (error.name === 'CastError') {
      return NextResponse.json({ error: "Invalid user ID format" }, { status: 400 });
    }
    
    if (error.code === 11000) {
      // MongoDB duplicate key error
      if (error.keyPattern?.schoolID) {
        return NextResponse.json({ error: "School ID already exists" }, { status: 400 });
      }
      if (error.keyPattern?.email) {
        return NextResponse.json({ error: "Email already exists" }, { status: 400 });
      }
    }
    
    return NextResponse.json({ error: "Failed to update user: " + error.message }, { status: 500 });
  }
}