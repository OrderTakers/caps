"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Toaster, toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Search, Filter, MoreVertical, Trash2, Plus } from "lucide-react";
import { useAuthStore } from "@/lib/stores";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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

interface Disposal {
  id: string;
  type: string;
  quantity: number;
  location: string;
  date: Date;
  status: "Pending" | "Processed" | "Disposed";
}

interface ChartData {
  name: string;
  count: number;
}

export default function DisposalTracking({ pageTitle = "Disposal Tracking Dashboard" }: { pageTitle?: string }) {
  const { user } = useAuthStore();
  const [disposals, setDisposals] = useState<Disposal[]>([]);
  const [filteredDisposals, setFilteredDisposals] = useState<Disposal[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [newDisposal, setNewDisposal] = useState({
    type: "",
    quantity: "",
    location: "",
  });
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedDisposalId, setSelectedDisposalId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);

  // Fetch disposals
  useEffect(() => {
    if (user) {
      fetchDisposals();
    }
  }, [user]);

  const fetchDisposals = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/disposal", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to fetch disposals.");
      const data = await response.json();
      setDisposals(data);
      setFilteredDisposals(data);
      updateChartData(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load disposals.");
      setError("Failed to fetch data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle filters
  useEffect(() => {
    let result = disposals;
    if (searchTerm) {
      result = result.filter(
        (d) =>
          d.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
          d.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== "all") {
      result = result.filter((d) => d.status === statusFilter);
    }
    setFilteredDisposals(result);
  }, [searchTerm, statusFilter, disposals]);

  // Add disposal
  const handleAddDisposal = async () => {
    if (!newDisposal.type || !newDisposal.quantity || !newDisposal.location) {
      toast.error("Please fill all fields.");
      return;
    }
    setIsLoading(true);
    try {
      const quantityNum = Number(newDisposal.quantity);
      if (isNaN(quantityNum) || quantityNum < 0) {
        throw new Error("Quantity must be a valid number greater than or equal to 0.");
      }
      const response = await fetch("/api/disposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newDisposal.type,
          quantity: quantityNum,
          location: newDisposal.location,
        }),
      });
      if (!response.ok) throw new Error("Failed to add disposal.");
      toast.success("Disposal added successfully!");
      setNewDisposal({ type: "", quantity: "", location: "" });
      fetchDisposals();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add disposal.");
      setError("Failed to add disposal. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Delete disposal
  const handleDeleteDisposal = async () => {
    if (!selectedDisposalId) return;
    try {
      const response = await fetch(`/api/disposal?id=${selectedDisposalId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to delete disposal.");
      toast.success("Disposal deleted successfully!");
      setIsDeleteDialogOpen(false);
      setSelectedDisposalId(null);
      setError(null);
      fetchDisposals();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete disposal.");
      setError("Failed to delete disposal. Please try again.");
    }
  };

  // Update chart data
  const updateChartData = (data: Disposal[]) => {
    const types = [...new Set(data.map((d) => d.type))];
    const chart: ChartData[] = types.map((type) => ({
      name: type,
      count: data.filter((d) => d.type === type).length,
    }));
    setChartData(chart);
  };

  // Status badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Pending":
        return <Badge className="bg-yellow-600 text-white hover:bg-yellow-700">Pending</Badge>;
      case "Processed":
        return <Badge className="bg-blue-600 text-white hover:bg-blue-700">Processed</Badge>;
      case "Disposed":
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Disposed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Loader
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full bg-background text-foreground">
        Loading dashboard...
      </div>
    );
  }

  return (
    <>
      <Toaster />
      <motion.div
        className="space-y-6 min-h-full p-6 bg-background"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <motion.div
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <h1 className="text-3xl font-bold text-foreground">{pageTitle} - CHMSU Fisheries System</h1>
            <p className="text-muted-foreground">Track and manage disposal records</p>
          </div>
        </motion.div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Total Disposals</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">Total recorded disposals</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-600">{disposals.length}</p>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Pending Disposals</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">Disposals awaiting processing</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-yellow-600">
                {disposals.filter((d) => d.status === "Pending").length}
              </p>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Disposed</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">Successfully disposed items</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-600">
                {disposals.filter((d) => d.status === "Disposed").length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Add Disposal Form */}
        <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg text-foreground flex items-center">
              <Plus className="mr-2 h-5 w-5" /> Add New Disposal
            </CardTitle>
            <CardDescription className="text-muted-foreground">Enter details to log a new disposal</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="type" className="text-foreground">Type</Label>
                <Select
                  value={newDisposal.type}
                  onValueChange={(value) => setNewDisposal({ ...newDisposal, type: value })}
                >
                  <SelectTrigger className="border-border focus-visible:ring-blue-500">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fish Waste">Fish Waste</SelectItem>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Chemicals">Chemicals</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="quantity" className="text-foreground">Quantity (kg)</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={newDisposal.quantity}
                  onChange={(e) => setNewDisposal({ ...newDisposal, quantity: e.target.value })}
                  disabled={isLoading}
                  className="border-border focus-visible:ring-blue-500"
                />
              </div>
              <div>
                <Label htmlFor="location" className="text-foreground">Location</Label>
                <Input
                  id="location"
                  value={newDisposal.location}
                  onChange={(e) => setNewDisposal({ ...newDisposal, location: e.target.value })}
                  disabled={isLoading}
                  className="border-border focus-visible:ring-blue-500"
                />
              </div>
            </div>
            <Button
              onClick={handleAddDisposal}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              disabled={isLoading}
            >
              {isLoading ? "Adding..." : "Add Disposal"}
            </Button>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search disposals by type or location..."
                  className="pl-8 border-border focus-visible:ring-blue-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="flex gap-2 border-border text-foreground hover:bg-gray-100"
                    >
                      <Filter className="h-4 w-4" />
                      Status: {statusFilter === "all" ? "All" : statusFilter}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => setStatusFilter("all")}>All Statuses</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setStatusFilter("Pending")}>Pending</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setStatusFilter("Processed")}>Processed</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setStatusFilter("Disposed")}>Disposed</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("");
                    setStatusFilter("all");
                  }}
                  className="border-border text-foreground hover:bg-gray-100"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Disposal Table */}
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Disposal Management</CardTitle>
            <CardDescription className="text-muted-foreground">
              {filteredDisposals.length} disposal(s) found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-blue-50">
                  <TableHead className="text-foreground">Type</TableHead>
                  <TableHead className="text-foreground">Quantity (kg)</TableHead>
                  <TableHead className="text-foreground">Location</TableHead>
                  <TableHead className="text-foreground">Date</TableHead>
                  <TableHead className="text-foreground">Status</TableHead>
                  <TableHead className="text-right text-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDisposals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No disposals found matching your criteria
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDisposals.map((disposal, index) => (
                    <TableRow
                      key={disposal.id}
                      className={index % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-blue-50/50 hover:bg-blue-100/50 transition-colors"}
                    >
                      <TableCell className="text-foreground">{disposal.type}</TableCell>
                      <TableCell className="text-foreground">{disposal.quantity}</TableCell>
                      <TableCell className="text-foreground">{disposal.location}</TableCell>
                      <TableCell className="text-foreground">{new Date(disposal.date).toLocaleDateString()}</TableCell>
                      <TableCell>{getStatusBadge(disposal.status)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0 text-foreground hover:bg-blue-100"
                            >
                              <span className="sr-only">Open menu</span>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedDisposalId(disposal.id);
                                setIsDeleteDialogOpen(true);
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Disposal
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

        {/* Analytics Chart */}
        <Card className="border-border bg-card shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">Disposal Analytics</CardTitle>
            <CardDescription className="text-muted-foreground">Distribution of disposal types</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#16a34a" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-[500px] bg-background border border-border">
            <DialogHeader>
              <DialogTitle className="text-foreground">Delete Disposal</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Are you sure you want to delete this disposal record? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <DialogFooter>
              <DialogClose asChild>
                <Button
                  variant="outline"
                  className="border-border text-foreground hover:bg-gray-100"
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                onClick={handleDeleteDisposal}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Confirm Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </>
  );
}