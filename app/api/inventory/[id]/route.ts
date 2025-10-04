// app/api/inventory/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import Inventory from '@/models/Inventory';
import * as dotenv from 'dotenv';

dotenv.config();

// MongoDB connection utility
async function connectToDatabase() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || typeof mongoUri !== 'string') {
    throw new Error('MongoDB connection string not configured');
  }

  if (mongoose.connection.readyState === 0) {
    try {
      await mongoose.connect(mongoUri, { bufferCommands: false });
      console.log('✅ Connected to MongoDB');
    } catch (error) {
      console.error('❌ MongoDB connection error:', error);
      throw error;
    }
  }
}

// GET /api/inventory/[id] - fetch a single inventory item
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const { id } = params;

    if (!id) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 });
    }

    const item = await Inventory.findById(id).select(
      '_id itemId name condition category cost yearPurchased maintenanceNeeds calibration roomAssigned calibrator image maintenanceHistory calibrationHistory'
    ).lean();

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json(item, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching inventory item:', error);
    return NextResponse.json({ error: 'Failed to fetch inventory item' }, { status: 500 });
  }
}

// PUT /api/inventory/[id] - update an inventory item
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const { id } = params;
    const body = await request.json();

    const { name, condition, category, cost, yearPurchased, maintenanceNeeds, calibration, roomAssigned, calibrator, image } = body;

    console.log('PUT request body:', body);

    // Validation
    if (!name || cost === undefined) {
      return NextResponse.json({ error: 'Missing required fields: name and cost are required' }, { status: 400 });
    }

    if (typeof cost !== 'number' || cost < 0) {
      return NextResponse.json({ error: 'Cost must be a non-negative number' }, { status: 400 });
    }

    let parsedDate: Date | undefined;
    if (yearPurchased) {
      parsedDate = new Date(yearPurchased);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: 'Invalid date format for yearPurchased' }, { status: 400 });
      }
      const currentYear = new Date().getFullYear();
      if (parsedDate.getFullYear() < 1900 || parsedDate.getFullYear() > currentYear + 1) {
        return NextResponse.json({ error: 'Year Purchased must be between 1900 and current year +1' }, { status: 400 });
      }
    }

    if (image && typeof image === 'string' && !image.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Invalid image format: must be a base64-encoded image' }, { status: 400 });
    }

    const updateData = {
      name,
      condition: condition || 'Good',
      category: category || 'Equipment',
      cost,
      yearPurchased: parsedDate || new Date(),
      maintenanceNeeds: maintenanceNeeds || 'No',
      calibration: calibration || 'No',
      roomAssigned: roomAssigned || '',
      calibrator: calibrator || '',
      image: image || '',
    };

    const updatedItem = await Inventory.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select(
      '_id itemId name condition category cost yearPurchased maintenanceNeeds calibration roomAssigned calibrator image maintenanceHistory calibrationHistory'
    );

    if (!updatedItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    console.log('✅ Item updated successfully:', updatedItem);

    return NextResponse.json(updatedItem, { status: 200 });
  } catch (error: any) {
    console.error('Error updating inventory item:', error);

    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: `Validation Error: ${error.message}` }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to update inventory item' }, { status: 500 });
  }
}

// DELETE /api/inventory/[id] - delete an inventory item
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const { id } = params;

    if (!id) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 });
    }

    const deletedItem = await Inventory.findByIdAndDelete(id);

    if (!deletedItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Item deleted successfully' }, { status: 200 });
  } catch (error: any) {
    console.error('Error deleting inventory item:', error);
    return NextResponse.json({ error: 'Failed to delete inventory item' }, { status: 500 });
  }
}