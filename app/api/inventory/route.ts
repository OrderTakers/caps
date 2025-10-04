// api/inventory/route.ts
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Inventory from "@/models/Inventory";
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

// GET /api/inventory - fetch all inventory items
export async function GET() {
  try {
    await connectToDatabase();
    const inventory = await Inventory.find().select(
      "_id itemId name description specifications condition category cost yearPurchased maintenanceNeeds calibration roomAssigned calibrator image maintenanceHistory calibrationHistory"
    ).lean();
    return NextResponse.json(inventory, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching inventory:", error);
    return NextResponse.json({ error: "Failed to fetch inventory" }, { status: 500 });
  }
}

// POST /api/inventory - create a new inventory item
export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    
    const { 
      name, 
      description, 
      specifications, 
      condition, 
      category, 
      cost, 
      yearPurchased, 
      maintenanceNeeds, 
      calibration, 
      roomAssigned, 
      calibrator, 
      image 
    } = body;

    console.log("POST request body:", body);

    // Validation
    if (!name || cost === undefined) {
      return NextResponse.json({ error: "Missing required fields: name and cost are required" }, { status: 400 });
    }

    if (typeof cost !== "number" || cost < 0) {
      return NextResponse.json({ error: "Cost must be a non-negative number" }, { status: 400 });
    }

    let parsedDate: Date | undefined;
    if (yearPurchased) {
      parsedDate = new Date(yearPurchased);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Invalid date format for yearPurchased" }, { status: 400 });
      }
      const currentYear = new Date().getFullYear();
      if (parsedDate.getFullYear() < 1900 || parsedDate.getFullYear() > currentYear + 1) {
        return NextResponse.json({ error: "Year Purchased must be between 1900 and current year +1" }, { status: 400 });
      }
    }

    if (image && typeof image === "string" && !image.startsWith("data:image/")) {
      return NextResponse.json({ error: "Invalid image format: must be a base64-encoded image" }, { status: 400 });
    }

    // Validate specifications array
    const validatedSpecifications = Array.isArray(specifications) 
      ? specifications.filter(spec => 
          spec && 
          typeof spec.name === 'string' && 
          spec.name.trim() && 
          typeof spec.value === 'string' && 
          spec.value.trim()
        )
      : [];

    const newItem = new Inventory({
      name,
      description: description || "",
      specifications: validatedSpecifications,
      condition: condition || "Good",
      category: category || "Equipment",
      cost,
      yearPurchased: parsedDate || new Date(),
      maintenanceNeeds: maintenanceNeeds || "No",
      calibration: calibration || "No",
      roomAssigned: roomAssigned || "",
      calibrator: calibrator || "",
      image: image || "",
      maintenanceHistory: [],
      calibrationHistory: [],
    });

    const savedItem = await newItem.save();
    console.log("✅ Item created successfully:", savedItem);

    return NextResponse.json(savedItem, { status: 201 });
  } catch (error: any) {
    console.error("Error creating inventory item:", error);
    
    if (error.name === "ValidationError") {
      return NextResponse.json({ error: `Validation Error: ${error.message}` }, { status: 400 });
    }
    if (error.code === 11000) {
      return NextResponse.json({ error: "Duplicate item ID detected" }, { status: 400 });
    }
    
    return NextResponse.json({ error: "Failed to create inventory item" }, { status: 500 });
  }
}

// DELETE /api/inventory - delete an inventory item
export async function DELETE(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    
    if (!id) {
      return NextResponse.json({ error: "Item ID is required" }, { status: 400 });
    }
    
    const deletedItem = await Inventory.findByIdAndDelete(id);
    
    if (!deletedItem) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    
    return NextResponse.json({ message: "Item deleted successfully" }, { status: 200 });
  } catch (error: any) {
    console.error("Error deleting inventory item:", error);
    return NextResponse.json({ error: "Failed to delete inventory item" }, { status: 500 });
  }
}