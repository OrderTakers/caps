"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/stores";
import { useEffect, useState } from "react";
import { Search, Filter, ArrowLeftRight, Calendar, MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { Toaster, toast } from "sonner";

interface MaintenanceHistory {
  date: string;
  action: string;
  performedBy: string;
  notes?: string;
}

interface CalibrationHistory {
  date: string;
  performedBy: string;
  calibrator: string;
  notes?: string;
}

interface InventoryItem {
  _id: string;
  itemId: string;
  name: string;
  condition: string;
  category: string;
  cost: number;
  maintenanceNeeds: string;
  calibration: string;
  roomAssigned: string;
  calibrator: string;
  image?: string;
  maintenanceHistory: MaintenanceHistory[];
  calibrationHistory: CalibrationHistory[];
}

interface Borrowing {
  _id: string;
  item: string | InventoryItem;
  borrower: string;
  dateBorrowed: string;
  dateReturned?: string;
  status: "pending" | "approved" | "declined" | "returned";
  remarks?: string;
}

export default function BorrowingPage({ pageTitle = "Borrowing Requests" }: { pageTitle?: string }) {
  const { user } = useAuthStore();
  const router = useRouter();
  const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
  const [filteredBorrowings, setFilteredBorrowings] = useState<Borrowing[]>([]);
  const [inventoryMap, setInventoryMap] = useState<Map<string, InventoryItem>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isActionDialogOpen, setIsActionDialogOpen] = useState(false);
  const [selectedBorrowingId, setSelectedBorrowingId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<"approved" | "declined" | "returned" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch borrowings and inventory
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        // Fetch inventory first to build inventoryMap
        const inventoryRes = await fetch("/api/inventory", { cache: "no-store" });
        if (!inventoryRes.ok) throw new Error("Failed to fetch inventory");
        const inventoryData = await inventoryRes.json();
        const inventoryMap = new Map<string, InventoryItem>();
        inventoryData.forEach((i: any) => {
          inventoryMap.set(i._id, {
            _id: i._id || "",
            itemId: i.itemId || "",
            name: i.name || "Unknown Item",
            condition: i.condition || "Good",
            category: i.category || "Equipment",
            cost: i.cost || 0,
            maintenanceNeeds: i.maintenanceNeeds || "No",
            calibration: i.calibration || "No",
            roomAssigned: i.roomAssigned || "",
            calibrator: i.calibrator || "",
            image: i.image || "",
            maintenanceHistory: i.maintenanceHistory || [],
            calibrationHistory: i.calibrationHistory || [],
          });
        });
        setInventoryMap(inventoryMap);

        // Fetch borrowings
        const borrowingsRes = await fetch("/api/borrowings", { cache: "no-store" });
        if (!borrowingsRes.ok) throw new Error("Failed to fetch borrowings");
        const borrowingsData = await borrowingsRes.json();
        const validatedBorrowings: Borrowing[] = borrowingsData.map((b: any) => {
          const item = typeof b.item === "object" && b.item?._id ? b.item : inventoryMap.get(b.item) || {
            _id: b.item || "",
            itemId: "",
            name: "Unknown Item",
            condition: "Good",
            category: "Equipment",
            cost: 0,
            maintenanceNeeds: "No",
            calibration: "No",
            roomAssigned: "",
            calibrator: "",
            image: "",
            maintenanceHistory: [],
            calibrationHistory: [],
          };
          return {
            _id: b._id || "",
            item: item._id ? item : b.item || "",
            borrower: b.borrower || "",
            dateBorrowed: b.dateBorrowed || new Date().toISOString(),
            dateReturned: b.dateReturned || undefined,
            status: b.status || "pending",
            remarks: b.remarks || "",
          };
        });
        setBorrowings(validatedBorrowings);
        setFilteredBorrowings(validatedBorrowings);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error(error instanceof Error ? error.message : "Failed to fetch data.");
        setError("Failed to fetch data. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Filters
  useEffect(() => {
    let result = borrowings;
    if (searchTerm) {
      result = result.filter((b) => {
        const item = typeof b.item === "object" ? b.item : inventoryMap.get(b.item as string) || {
          itemId: "",
          name: "Unknown Item",
        };
        return (
          item.itemId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          b.borrower.toLowerCase().includes(searchTerm.toLowerCase())
        );
      });
    }
    if (statusFilter !== "all") {
      result = result.filter((b) => b.status === statusFilter);
    }
    setFilteredBorrowings(result);
  }, [searchTerm, statusFilter, borrowings, inventoryMap]);

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Check item availability
  const isItemBorrowed = (itemId: string) => {
    return borrowings.some(
      (b) =>
        (typeof b.item === "object" ? b.item._id : b.item) === itemId &&
        (b.status === "approved" || b.status === "pending") &&
        (!b.dateReturned || new Date(b.dateReturned) > new Date())
    );
  };

  // Status badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-gray-600 text-white hover:bg-gray-700">Pending</Badge>;
      case "approved":
        return <Badge className="bg-black text-white hover:bg-gray-800">Approved</Badge>;
      case "declined":
        return <Badge className="bg-gray-900 text-white hover:bg-black">Declined</Badge>;
      case "returned":
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Returned</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Handle approve/decline/return
  const updateStatus = async () => {
    if (!selectedBorrowingId || !actionType) return;
    try {
      const res = await fetch(`/api/borrowings/${selectedBorrowingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: actionType,
          dateReturned: actionType === "returned" ? new Date().toISOString() : null,
        }),
      });
      if (!res.ok) throw new Error("Failed to update borrowing status");
      const updated = await res.json();
      const validatedUpdate: Borrowing = {
        _id: updated._id || selectedBorrowingId,
        item: updated.item?._id ? updated.item : (borrowings.find((b) => b._id === selectedBorrowingId)?.item || ""),
        borrower: updated.borrower || borrowings.find((b) => b._id === selectedBorrowingId)?.borrower || "",
        dateBorrowed: updated.dateBorrowed || borrowings.find((b) => b._id === selectedBorrowingId)?.dateBorrowed || new Date().toISOString(),
        dateReturned: updated.dateReturned || (actionType === "returned" ? new Date().toISOString() : undefined),
        status: updated.status || actionType,
        remarks: updated.remarks || "",
      };
      setBorrowings((prev) => prev.map((b) => (b._id === selectedBorrowingId ? validatedUpdate : b)));
      setFilteredBorrowings((prev) => prev.map((b) => (b._id === selectedBorrowingId ? validatedUpdate : b)));
      toast.success(`Borrowing request ${actionType} successfully!`);
      setIsActionDialogOpen(false);
      setSelectedBorrowingId(null);
      setActionType(null);
      setError(null);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(error instanceof Error ? error.message : "Failed to update borrowing status.");
      setError("Failed to update borrowing status. Please try again.");
    }
  };

  // Loader
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50 text-black">
        Loading borrowing requests...
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <Toaster />
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-black">{pageTitle}</h1>
          <p className="text-gray-600">Manage equipment borrowing requests for the lab</p>
        </div>
      </div>

      {/* Filters */}
      <Card className="border-gray-200 bg-gray-50">
        <CardHeader>
          <CardTitle className="text-lg text-black">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-600" />
              <Input
                type="search"
                placeholder="Search by equipment ID, name, or borrower..."
                className="pl-8 border-gray-200 focus-visible:ring-black"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="flex gap-2 border-gray-200 text-black hover:bg-gray-100"
                  >
                    <Filter className="h-4 w-4" />
                    Status: {statusFilter === "all" ? "All" : statusFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setStatusFilter("all")}>All Statuses</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("pending")}>Pending</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("approved")}>Approved</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("declined")}>Declined</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("returned")}>Returned</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="border-gray-200 text-black hover:bg-gray-100"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Borrowing Requests Table */}
      <Card className="border-gray-200 bg-gray-50">
        <CardHeader>
          <CardTitle className="text-black">Borrowing Requests</CardTitle>
          <CardDescription className="text-gray-600">
            {filteredBorrowings.length} request(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="text-black">Item ID</TableHead>
                <TableHead className="text-black">Item Name</TableHead>
                <TableHead className="text-black">Category</TableHead>
                <TableHead className="text-black">Condition</TableHead>
                <TableHead className="text-black">Borrower</TableHead>
                <TableHead className="text-black">Requested Date</TableHead>
                <TableHead className="text-black">Status</TableHead>
                <TableHead className="text-black">Availability</TableHead>
                <TableHead className="text-right text-black">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBorrowings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-gray-600">
                    No borrowing requests found
                  </TableCell>
                </TableRow>
              ) : (
                filteredBorrowings.map((b, index) => {
                  const item = typeof b.item === "object" ? b.item : inventoryMap.get(b.item as string) || {
                    itemId: "",
                    name: "Unknown Item",
                    condition: "Good",
                    category: "Equipment",
                    cost: 0,
                    maintenanceNeeds: "No",
                    calibration: "No",
                    roomAssigned: "",
                    calibrator: "",
                    image: "",
                    maintenanceHistory: [],
                    calibrationHistory: [],
                  };
                  return (
                    <TableRow
                      key={b._id}
                      className={index % 2 === 0 ? "bg-white hover:bg-gray-100" : "bg-gray-50 hover:bg-gray-100 transition-colors"}
                    >
                      <TableCell className="text-black">{item.itemId}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-black">
                          <ArrowLeftRight className="h-3 w-3" />
                          {item.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-black">{item.category}</TableCell>
                      <TableCell className="text-black">{item.condition}</TableCell>
                      <TableCell className="text-black">{b.borrower}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-black">
                          <Calendar className="h-3 w-3" />
                          {formatDate(b.dateBorrowed)}
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(b.status)}</TableCell>
                      <TableCell>
                        <Badge
                          className={`${
                            isItemBorrowed(typeof b.item === "object" ? b.item._id : b.item as string)
                              ? "bg-red-600 text-white hover:bg-red-700"
                              : "bg-green-600 text-white hover:bg-green-700"
                          }`}
                        >
                          {isItemBorrowed(typeof b.item === "object" ? b.item._id : b.item as string) ? "Borrowed" : "Available"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0 text-black hover:bg-gray-100"
                            >
                              <span className="sr-only">Open menu</span>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            {b.status === "pending" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedBorrowingId(b._id);
                                    setActionType("approved");
                                    setIsActionDialogOpen(true);
                                  }}
                                >
                                  <ArrowLeftRight className="h-4 w-4 mr-2 text-black" />
                                  Approve
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedBorrowingId(b._id);
                                    setActionType("declined");
                                    setIsActionDialogOpen(true);
                                  }}
                                >
                                  <ArrowLeftRight className="h-4 w-4 mr-2 text-red-600" />
                                  Decline
                                </DropdownMenuItem>
                              </>
                            )}
                            {b.status === "approved" && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedBorrowingId(b._id);
                                  setActionType("returned");
                                  setIsActionDialogOpen(true);
                                }}
                              >
                                <ArrowLeftRight className="h-4 w-4 mr-2 text-green-600" />
                                Mark Returned
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => navigator.clipboard.writeText(item.name)}
                            >
                              Copy Item Name
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Action Confirmation Dialog */}
      <Dialog open={isActionDialogOpen} onOpenChange={setIsActionDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-white border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-black">
              {actionType === "approved"
                ? "Approve Borrowing Request"
                : actionType === "declined"
                ? "Decline Borrowing Request"
                : "Mark Borrowing as Returned"}
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Are you sure you want to {actionType} this borrowing request?
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-gray-200 text-black hover:bg-gray-100"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              onClick={updateStatus}
              className={
                actionType === "approved"
                  ? "bg-black hover:bg-gray-800 text-white"
                  : actionType === "declined"
                  ? "bg-gray-900 hover:bg-black text-white"
                  : "bg-green-600 hover:bg-green-700 text-white"
              }
            >
              <ArrowLeftRight className="mr-2 h-4 w-4" />
              Confirm {actionType === "approved" ? "Approve" : actionType === "declined" ? "Decline" : "Return"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

BorrowingPage.pageTitle = "Borrowing Requests";