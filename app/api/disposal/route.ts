import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import * as dotenv from "dotenv";
import Disposal from "@/models/Disposal";
import { useAuthStore } from "@/lib/stores";

dotenv.config();

export async function POST(request: NextRequest) {
  const { user } = useAuthStore.getState();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Connect to MongoDB
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || typeof mongoUri !== "string") {
    return NextResponse.json({ error: "MongoDB connection string is not configured." }, { status: 500 });
  }

  if (!mongoose.connection.readyState) {
    try {
      await mongoose.connect(mongoUri);
      console.log("Connected to MongoDB successfully");
    } catch (error) {
      console.error("MongoDB connection error:", error);
      return NextResponse.json({ error: "Failed to connect to the database." }, { status: 500 });
    }
  }

  // Parse request body
  const { type, quantity, location } = await request.json();

  // Validate inputs
  if (!type || !quantity || !location) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }

  const quantityNum = Number(quantity);
  if (isNaN(quantityNum) || quantityNum < 0) {
    return NextResponse.json({ error: "Quantity must be a valid number greater than or equal to 0." }, { status: 400 });
  }

  // Generate unique disposal ID
  const disposalId = new mongoose.Types.ObjectId().toString();

  // Create new disposal
  const newDisposal = new Disposal({
    id: disposalId,
    type: type.trim(),
    quantity: quantityNum,
    location: location.trim(),
    userId: user.id, // Link to the logged-in student
    status: "Pending",
  });

  // Save to database
  try {
    await newDisposal.save();
    return NextResponse.json({ message: "Disposal added successfully!" }, { status: 201 });
  } catch (error) {
    console.error("Disposal creation error:", error);
    return NextResponse.json({ error: "Failed to add disposal." }, { status: 500 });
  }
}

export async function GET() {
  const { user } = useAuthStore.getState();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Connect to MongoDB
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || typeof mongoUri !== "string") {
    return NextResponse.json({ error: "MongoDB connection string is not configured." }, { status: 500 });
  }

  if (!mongoose.connection.readyState) {
    try {
      await mongoose.connect(mongoUri);
      console.log("Connected to MongoDB successfully");
    } catch (error) {
      console.error("MongoDB connection error:", error);
      return NextResponse.json({ error: "Failed to connect to the database." }, { status: 500 });
    }
  }

  // Fetch disposals for the logged-in user
  try {
    const disposals = await Disposal.find({ userId: user.id }).sort({ createdAt: -1 });
    return NextResponse.json(
      disposals.map((d) => ({
        id: d.id,
        type: d.type,
        quantity: d.quantity,
        location: d.location,
        date: d.createdAt,
        status: d.status,
      })),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching disposals:", error);
    return NextResponse.json({ error: "Failed to fetch disposals." }, { status: 500 });
  }
}
