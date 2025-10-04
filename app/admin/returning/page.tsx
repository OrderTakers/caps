"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/lib/stores";
import { useEffect, useState } from "react";
import { Search, Filter, MoreVertical, Package, Calendar, Clock } from "lucide-react";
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
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

interface EquipmentLoan {
  _id: string;
  equipmentName: string;
  userId: string;
  userName: string;
  borrowDate: string;
  dueDate: string;
  status: "borrowed" | "returned" | "overdue";
  returnDetails?: {
    condition: "good" | "damaged";
    notes: string;
    checklist: { cleaned: boolean; complete: boolean; functional: boolean };
  };
}

export default function EquipmentReturnPage() {
  const { user } = useAuthStore();
  const [loans, setLoans] = useState<EquipmentLoan[]>([]);
  const [filteredLoans, setFilteredLoans] = useState<EquipmentLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isReturnDialogOpen, setIsReturnDialogOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [returnDetails, setReturnDetails] = useState({
    condition: "good" as "good" | "damaged",
    notes: "",
    checklist: { cleaned: true, complete: true, functional: true },
  });

  // ✅ Fetch equipment loans from API
  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const response = await fetch("/api/equipment-loans", { cache: "no-store" });
        if (!response.ok) throw new Error("Failed to fetch equipment loans");
        const data = await response.json();
        const validatedData: EquipmentLoan[] = data.map((loan: any) => ({
          _id: loan._id || loan.id || "",
          equipmentName: loan.equipmentName || "",
          userId: loan.userId || "",
          userName: loan.userName || "",
          borrowDate: loan.borrowDate || new Date().toISOString(),
          dueDate: loan.dueDate || new Date().toISOString(),
          status: loan.status || "borrowed",
          returnDetails: loan.returnDetails || undefined,
        }));
        setLoans(validatedData);
        setFilteredLoans(validatedData);
      } catch (error) {
        console.error("Error fetching equipment loans:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchLoans();
  }, []);

  // ✅ Filters
  useEffect(() => {
    let result = loans;
    if (searchTerm) {
      result = result.filter(
        (loan) =>
          loan.equipmentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          loan.userName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== "all") {
      result = result.filter((loan) => loan.status === statusFilter);
    }
    setFilteredLoans(result);
  }, [searchTerm, statusFilter, loans]);

  // ✅ Formatters
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // ✅ Badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "borrowed":
        return <Badge className="bg-gray-600 text-white hover:bg-gray-700">Borrowed</Badge>;
      case "returned":
        return <Badge className="bg-black text-white hover:bg-gray-800">Returned</Badge>;
      case "overdue":
        return <Badge className="bg-gray-900 text-white hover:bg-black">Overdue</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // ✅ Handle equipment return (PATCH)
  const handleReturnEquipment = async () => {
    if (!selectedLoanId) return;
    try {
      const response = await fetch(`/api/equipment-loans/${selectedLoanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "returned",
          returnDetails,
        }),
      });
      if (!response.ok) throw new Error("Failed to process equipment return");
      setLoans((prev) =>
        prev.map((loan) =>
          loan._id === selectedLoanId
            ? { ...loan, status: "returned" as const, returnDetails }
            : loan
        )
      );
      setFilteredLoans((prev) =>
        prev.map((loan) =>
          loan._id === selectedLoanId
            ? { ...loan, status: "returned" as const, returnDetails }
            : loan
        )
      );
      setReturnDetails({
        condition: "good",
        notes: "",
        checklist: { cleaned: true, complete: true, functional: true },
      });
      setIsReturnDialogOpen(false);
      setSelectedLoanId(null);
    } catch (error) {
      console.error("Error processing equipment return:", error);
      alert("Failed to process return. Please try again.");
    }
  };

  // ✅ Loader
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50 text-black">
        Loading equipment loans...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-black">Equipment Returns</h1>
          <p className="text-gray-600">Manage and process equipment returns for the lab</p>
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
                placeholder="Search by equipment or user..."
                className="pl-8 border-gray-300 focus-visible:ring-black"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="flex gap-2 border-gray-300 text-black hover:bg-gray-100"
                  >
                    <Filter className="h-4 w-4" />
                    Status: {statusFilter === "all" ? "All" : statusFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                    All Statuses
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("borrowed")}>
                    Borrowed
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("overdue")}>
                    Overdue
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("returned")}>
                    Returned
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="border-gray-300 text-black hover:bg-gray-100"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Equipment Loans Table */}
      <Card className="border-gray-200 bg-gray-50">
        <CardHeader>
          <CardTitle className="text-black">Equipment Loans</CardTitle>
          <CardDescription className="text-gray-600">
            {filteredLoans.length} loan(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="text-black">Equipment</TableHead>
                <TableHead className="text-black">User</TableHead>
                <TableHead className="text-black">Borrow Date</TableHead>
                <TableHead className="text-black">Due Date</TableHead>
                <TableHead className="text-black">Status</TableHead>
                <TableHead className="text-right text-black">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLoans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No equipment loans found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                filteredLoans.map((loan) => (
                  <TableRow key={loan._id} className="hover:bg-gray-100 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-1 text-black">
                        <Package className="h-3 w-3" />
                        {loan.equipmentName}
                      </div>
                    </TableCell>
                    <TableCell className="text-black">{loan.userName}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-black">
                        <Calendar className="h-3 w-3" />
                        {formatDate(loan.borrowDate)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-black">
                        <Calendar className="h-3 w-3" />
                        {formatDate(loan.dueDate)}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(loan.status)}</TableCell>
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
                          {loan.status !== "returned" && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedLoanId(loan._id);
                                setIsReturnDialogOpen(true);
                              }}
                            >
                              <Package className="h-4 w-4 mr-2 text-black" />
                              Process Return
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => navigator.clipboard.writeText(loan.equipmentName)}
                          >
                            Copy Equipment Name
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Return Equipment Dialog */}
      <Dialog open={isReturnDialogOpen} onOpenChange={setIsReturnDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-white border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-black">Process Equipment Return</DialogTitle>
            <DialogDescription className="text-gray-600">
              Complete the checklist and provide details for the equipment return.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="condition" className="text-sm font-medium text-black">
                Condition
              </Label>
              <select
                id="condition"
                value={returnDetails.condition}
                onChange={(e) =>
                  setReturnDetails({
                    ...returnDetails,
                    condition: e.target.value as "good" | "damaged",
                  })
                }
                className="flex h-10 w-full rounded-md border border-gray-300 bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
              >
                <option value="good">Good</option>
                <option value="damaged">Damaged</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label className="text-sm font-medium text-black">Checklist</Label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="cleaned"
                    checked={returnDetails.checklist.cleaned}
                    onCheckedChange={(checked) =>
                      setReturnDetails({
                        ...returnDetails,
                        checklist: { ...returnDetails.checklist, cleaned: !!checked },
                      })
                    }
                  />
                  <Label htmlFor="cleaned" className="text-black">
                    Cleaned and sanitized
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="complete"
                    checked={returnDetails.checklist.complete}
                    onCheckedChange={(checked) =>
                      setReturnDetails({
                        ...returnDetails,
                        checklist: { ...returnDetails.checklist, complete: !!checked },
                      })
                    }
                  />
                  <Label htmlFor="complete" className="text-black">
                    All parts included
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="functional"
                    checked={returnDetails.checklist.functional}
                    onCheckedChange={(checked) =>
                      setReturnDetails({
                        ...returnDetails,
                        checklist: { ...returnDetails.checklist, functional: !!checked },
                      })
                    }
                  />
                  <Label htmlFor="functional" className="text-black">
                    Fully functional
                  </Label>
                </div>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="notes" className="text-sm font-medium text-black">
                Notes
              </Label>
              <Textarea
                id="notes"
                placeholder="Enter any additional notes (e.g., damage details)"
                value={returnDetails.notes}
                onChange={(e) =>
                  setReturnDetails({ ...returnDetails, notes: e.target.value })
                }
                className="border-gray-300 focus-visible:ring-black"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="outline"
                className="border-gray-300 text-black hover:bg-gray-100"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              onClick={handleReturnEquipment}
              className="bg-black hover:bg-gray-800 text-white"
            >
              <Package className="mr-2 h-4 w-4" />
              Confirm Return
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

EquipmentReturnPage.pageTitle = "Equipment Returns";