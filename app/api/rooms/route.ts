import { NextRequest, NextResponse } from 'next/server';
import { Room, IRoom } from '@/models/Room'; // Adjust path

// DTO for Room (plain, with populated lab)
interface RoomDTO {
  id: string;
  name: string;
  laboratoryId: string;
  location?: string;
  metadata?: {
    roomNumber: string;
    building: string;
    floor: string;
    capacity?: number;
  };
  laboratory?: {  // Populated lab details
    id: string;
    name: string;
    location?: string;
  };
}

// Helper: Transform to DTO
const transformToRoomDTO = (doc: any): RoomDTO => ({
  id: doc._id.toString(),
  name: doc.name,
  laboratoryId: doc.laboratoryId,
  location: doc.location,
  metadata: doc.metadata,
  laboratory: doc.laboratoryId ? {
    id: doc.laboratoryId._id?.toString() || doc.laboratoryId,
    name: doc.laboratoryId.name,
    location: doc.laboratoryId.location,
  } : undefined,
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const laboratoryId = searchParams.get('laboratoryId');
    const conditions: any = laboratoryId ? { laboratoryId } : {};
    const rawRooms: any[] = await Room.find(conditions)
      .populate('laboratoryId', 'name location')
      .lean();
    const rooms: RoomDTO[] = rawRooms.map(transformToRoomDTO).filter(room => room.id && room.name);
    return NextResponse.json(rooms);
  } catch (error) {
    console.error('Fetch rooms error:', error);
    return NextResponse.json({ error: 'Failed to fetch rooms' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: Partial<IRoom> = await request.json();
    // TODO: Auth check
    const newRoom = new Room(body);
    const savedRoom = await newRoom.save();
    const populatedRoom = await Room.findById(savedRoom._id).populate('laboratoryId', 'name location');
    const roomDTO = transformToRoomDTO(populatedRoom);
    return NextResponse.json(roomDTO, { status: 201 });
  } catch (error: any) {
    console.error('Create room error:', error);
    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Room ID required' }, { status: 400 });
    }
    const body: Partial<IRoom> = await request.json();
    // TODO: Auth check
    const updatedRoom = await Room.findByIdAndUpdate(id, body, { 
      new: true, 
      runValidators: true 
    }).populate('laboratoryId', 'name location');
    if (!updatedRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }
    const roomDTO = transformToRoomDTO(updatedRoom);
    return NextResponse.json(roomDTO);
  } catch (error: any) {
    console.error('Update room error:', error);
    if (error.name === 'ValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update room' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Room ID required' }, { status: 400 });
    }
    // TODO: Auth check
    const deletedRoom = await Room.findByIdAndDelete(id);
    if (!deletedRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Room deleted successfully' });
  } catch (error) {
    console.error('Delete room error:', error);
    return NextResponse.json({ error: 'Failed to delete room' }, { status: 500 });
  }
}