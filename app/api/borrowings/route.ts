import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db"; // adjust your DB connection
import Borrowing from "@/models/Borrowing";

export async function GET() {
  try {
    await connectDB();
    const borrowings = await Borrowing.find().populate("item", "name");
    return NextResponse.json(borrowings);
  } catch (error) {
    console.error("❌ Error fetching borrowings:", error);
    return NextResponse.json({ error: "Failed to fetch borrowings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const { item, borrower } = body;

    const borrowing = new Borrowing({
      item,
      borrower,
      status: "pending",
      dateBorrowed: new Date(),
    });

    await borrowing.save();
    return NextResponse.json(borrowing, { status: 201 });
  } catch (error) {
    console.error("❌ Error creating borrowing:", error);
    return NextResponse.json({ error: "Failed to create borrowing" }, { status: 500 });
  }
}
