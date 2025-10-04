import { NextRequest, NextResponse } from 'next/server';
import { Laboratory, ILaboratory } from '@/models/Laboratory'; // Adjust path

// DTO: Plain interface for API responses (matches frontend)
interface LaboratoryDTO {
  id: string;
  name: string;
  location?: string;
}

// Helper: Transform Mongoose doc/raw to DTO
const transformToLaboratoryDTO = (doc: any): LaboratoryDTO => ({
  id: doc._id.toString(),
  name: doc.name,
  location: doc.location,
});

export async function GET() {
  try {
    const rawLabs: any[] = await Laboratory.find({}).lean();
    const laboratories: LaboratoryDTO[] = rawLabs.map(transformToLaboratoryDTO).filter(lab => lab.id && lab.name);
    return NextResponse.json(laboratories);
  } catch (error) {
    console.error('Fetch laboratories error:', error);
    return NextResponse.json({ error: 'Failed to fetch laboratories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: Partial<ILaboratory> = await request.json();
    // TODO: Add auth check (e.g., admin only)
    const newLab = new Laboratory(body);
    const savedLab = await newLab.save();
    const labDTO = transformToLaboratoryDTO(savedLab);
    return NextResponse.json(labDTO, { status: 201 });
  } catch (error: any) {
    console.error('Create laboratory error:', error);
    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create laboratory' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Laboratory ID required' }, { status: 400 });
    }
    const body: Partial<ILaboratory> = await request.json();
    // TODO: Auth check
    const updatedLab = await Laboratory.findByIdAndUpdate(id, body, { 
      new: true, 
      runValidators: true 
    });
    if (!updatedLab) {
      return NextResponse.json({ error: 'Laboratory not found' }, { status: 404 });
    }
    const labDTO = transformToLaboratoryDTO(updatedLab);
    return NextResponse.json(labDTO);
  } catch (error: any) {
    console.error('Update laboratory error:', error);
    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update laboratory' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Laboratory ID required' }, { status: 400 });
    }
    // TODO: Auth check + cascade delete rooms if needed
    const deletedLab = await Laboratory.findByIdAndDelete(id);
    if (!deletedLab) {
      return NextResponse.json({ error: 'Laboratory not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Laboratory deleted successfully' });
  } catch (error) {
    console.error('Delete laboratory error:', error);
    return NextResponse.json({ error: 'Failed to delete laboratory' }, { status: 500 });
  }
}