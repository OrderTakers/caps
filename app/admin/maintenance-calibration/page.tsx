"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, History, Search, Filter } from "lucide-react";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/lib/stores";

// Reuse types from InventoryPage.tsx
interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  lastLogin: string | null;
  loginCount: number;
}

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
  maintenanceHistory: MaintenanceHistory[];
  calibrationHistory: CalibrationHistory[];
}

export default function MaintenanceCalibrationPage() {
  const { user } = useAuthStore();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [filteredInventory, setFilteredInventory] = useState<InventoryItem[]>([]);
  const [facultyUsers, setFacultyUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<"maintenance" | "calibration">("maintenance");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [newMaintenanceRecord, setNewMaintenanceRecord] = useState<MaintenanceHistory>({
    date: "",
    action: "",
    performedBy: "",
    notes: "",
  });
  const [newCalibrationRecord, setNewCalibrationRecord] = useState<CalibrationHistory>({
    date: "",
    performedBy: "",
    calibrator: "",
    notes: "",
  });

  useEffect(() => {
    fetchInventory();
    fetchFacultyUsers();
  }, []);

  useEffect(() => {
    let result = inventory;

    if (searchTerm) {
      result = result.filter(
        (item) =>
          item.itemId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((item) => item.category === categoryFilter);
    }

    if (conditionFilter !== "all") {
      result = result.filter((item) => item.condition === conditionFilter);
    }

    setFilteredInventory(result);
  }, [inventory, searchTerm, categoryFilter, conditionFilter]);

  const fetchInventory = async () => {
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch inventory: ${response.status} ${errorText}`);
      }
      const data = await response.json();
      const validatedData: InventoryItem[] = data.map((item: any) => ({
        _id: item._id || "",
        itemId: item.itemId || "",
        name: item.name || "",
        condition: item.condition || "Good",
        category: item.category || "Equipment",
        cost: item.cost || 0,
        maintenanceNeeds: item.maintenanceNeeds || "No",
        calibration: item.calibration || "No",
        roomAssigned: item.roomAssigned || "",
        calibrator: item.calibrator || "",
        maintenanceHistory: item.maintenanceHistory || [],
        calibrationHistory: item.calibrationHistory || [],
      }));
      setInventory(validatedData);
      setFilteredInventory(validatedData);
    } catch (error: any) {
      console.error("Error fetching inventory:", error);
      setError(`Failed to load inventory: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchFacultyUsers = async () => {
    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch users: ${response.status} ${errorText}`);
      }
      const data = await response.json();
      const facultyUsers = data.filter((u: any) => u.role === "faculty");
      const validatedUsers: User[] = facultyUsers.map((u: any) => ({
        id: u.id,
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        email: u.email || "",
        role: u.role || "faculty",
        lastLogin: u.lastLogin || null,
        loginCount: u.loginCount || 0,
      }));
      setFacultyUsers(validatedUsers);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      setError(`Failed to load users: ${error.message}`);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    recordType: "maintenance" | "calibration"
  ) => {
    const { name, value } = e.target;
    if (recordType === "maintenance") {
      setNewMaintenanceRecord((prev) => ({ ...prev, [name]: value }));
    } else {
      setNewCalibrationRecord((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectChange = (name: string, recordType: "maintenance" | "calibration") => (value: string) => {
    if (recordType === "maintenance") {
      setNewMaintenanceRecord((prev) => ({ ...prev, [name]: value }));
    } else {
      setNewCalibrationRecord((prev) => ({ ...prev, [name]: value }));
    }
  };

  const addRecord = async () => {
    if (!selectedItem) {
      setError("No item selected");
      return;
    }
    if (selectedTab === "maintenance" && (!newMaintenanceRecord.date || !newMaintenanceRecord.performedBy || !newMaintenanceRecord.action)) {
      setError("Please fill in all required maintenance fields");
      return;
    }
    if (selectedTab === "calibration" && (!newCalibrationRecord.date || !newCalibrationRecord.performedBy || !newCalibrationRecord.calibrator)) {
      setError("Please fill in all required calibration fields");
      return;
    }

    try {
      const body = selectedTab === "maintenance"
        ? { maintenanceHistory: newMaintenanceRecord }
        : { calibrationHistory: newCalibrationRecord };

      const response = await fetch(`/api/inventory/${selectedItem._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to add record: ${response.status}`);
      }

      await fetchInventory();
      setSuccess("Record added successfully!");
      setIsAddDialogOpen(false);
      setNewMaintenanceRecord({ date: "", action: "", performedBy: "", notes: "" });
      setNewCalibrationRecord({ date: "", performedBy: "", calibrator: "", notes: "" });
    } catch (error: any) {
      console.error("Error adding record:", error);
      setError(error.message || "Failed to add record");
    }
  };

  const viewHistory = (item: InventoryItem) => {
    setSelectedItem(item);
    setHistoryDialogOpen(true);
  };

  const getFacultyName = (email: string) => {
    const faculty = facultyUsers.find((f) => f.email === email);
    return faculty ? `${faculty.firstName} ${faculty.lastName}` : "Not Assigned";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading Maintenance and Calibration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Error/Success Messages */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-md">
          {error}
          <button onClick={() => setError(null)} className="float-right font-bold">×</button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded-md">
          {success}
          <button onClick={() => setSuccess(null)} className="float-right font-bold">×</button>
        </div>
      )}

      {/* Tabs for Maintenance and Calibration */}
      <Tabs defaultValue="maintenance" className="space-y-4" onValueChange={(value) => setSelectedTab(value as "maintenance" | "calibration")}>
        <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="calibration">Calibration</TabsTrigger>
        </TabsList>

        <TabsContent value="maintenance" className="space-y-4">
          <Card className="border-border bg-card mb-6">
            <CardHeader>
              <CardTitle className="text-lg text-foreground">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search by item ID or name..."
                    className="pl-8 border-border focus-visible:ring-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="flex gap-2 border-border text-foreground hover:bg-gray-100">
                        <Filter className="h-4 w-4" />
                        Category: {categoryFilter === "all" ? "All" : categoryFilter}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setCategoryFilter("all")}>All Categories</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Equipment")}>Equipment</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Supplies")}>Supplies</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Tools")}>Tools</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Consumables")}>Consumables</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="flex gap-2 border-border text-foreground hover:bg-gray-100">
                        <Filter className="h-4 w-4" />
                        Condition: {conditionFilter === "all" ? "All" : conditionFilter}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setConditionFilter("all")}>All Conditions</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConditionFilter("Good")}>Good</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConditionFilter("Needs Repair")}>Needs Repair</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConditionFilter("Out of Stock")}>Out of Stock</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchTerm("");
                      setCategoryFilter("all");
                      setConditionFilter("all");
                    }}
                    className="border-border text-foreground hover:bg-gray-100"
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border shadow-md bg-card">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Maintenance Management</CardTitle>
              <CardDescription className="text-muted-foreground">
                Track and manage maintenance records for lab equipment ({filteredInventory.length} items)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50">
                    <TableHead className="text-foreground font-medium">ID</TableHead>
                    <TableHead className="text-foreground font-medium">Name</TableHead>
                    <TableHead className="text-foreground font-medium">Condition</TableHead>
                    <TableHead className="text-foreground font-medium">Maintenance Needed</TableHead>
                    <TableHead className="text-foreground font-medium">Category</TableHead>
                    <TableHead className="text-foreground font-medium">Room</TableHead>
                    <TableHead className="text-foreground font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInventory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No items found matching your criteria
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInventory.map((item, index) => (
                      <TableRow
                        key={item._id}
                        className={index % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-blue-50/50 hover:bg-blue-100/50 transition-colors"}
                      >
                        <TableCell className="py-3 text-foreground font-mono">{item.itemId}</TableCell>
                        <TableCell className="py-3 text-foreground">{item.name}</TableCell>
                        <TableCell className="py-3">
                          <span className={
                            item.condition === "Good" ? "text-green-600" :
                            item.condition === "Needs Repair" ? "text-red-600" :
                            "text-gray-600"
                          }>
                            {item.condition}
                          </span>
                        </TableCell>
                        <TableCell className="py-3">
                          <span className={item.maintenanceNeeds === "Yes" ? "text-red-600" : "text-green-600"}>
                            {item.maintenanceNeeds}
                          </span>
                        </TableCell>
                        <TableCell className="py-3 text-foreground">{item.category}</TableCell>
                        <TableCell className="py-3 text-foreground">{item.roomAssigned || "Not Assigned"}</TableCell>
                        <TableCell className="py-3 flex space-x-2">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setSelectedItem(item);
                                    setIsAddDialogOpen(true);
                                  }}
                                  className="h-8 w-8 hover:bg-blue-100"
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Add Maintenance Record</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => viewHistory(item)}
                                  className="h-8 w-8 hover:bg-blue-100"
                                >
                                  <History className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>View History</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calibration" className="space-y-4">
          <Card className="border-border bg-card mb-6">
            <CardHeader>
              <CardTitle className="text-lg text-foreground">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search by item ID or name..."
                    className="pl-8 border-border focus-visible:ring-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="flex gap-2 border-border text-foreground hover:bg-gray-100">
                        <Filter className="h-4 w-4" />
                        Category: {categoryFilter === "all" ? "All" : categoryFilter}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setCategoryFilter("all")}>All Categories</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Equipment")}>Equipment</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Supplies")}>Supplies</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Tools")}>Tools</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCategoryFilter("Consumables")}>Consumables</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="flex gap-2 border-border text-foreground hover:bg-gray-100">
                        <Filter className="h-4 w-4" />
                        Condition: {conditionFilter === "all" ? "All" : conditionFilter}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setConditionFilter("all")}>All Conditions</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConditionFilter("Good")}>Good</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConditionFilter("Needs Repair")}>Needs Repair</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConditionFilter("Out of Stock")}>Out of Stock</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchTerm("");
                      setCategoryFilter("all");
                      setConditionFilter("all");
                    }}
                    className="border-border text-foreground hover:bg-gray-100"
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border shadow-md bg-card">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-foreground">Calibration Management</CardTitle>
              <CardDescription className="text-muted-foreground">
                Track and manage calibration records for lab equipment ({filteredInventory.length} items)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50">
                    <TableHead className="text-foreground font-medium">ID</TableHead>
                    <TableHead className="text-foreground font-medium">Name</TableHead>
                    <TableHead className="text-foreground font-medium">Condition</TableHead>
                    <TableHead className="text-foreground font-medium">Calibration Needed</TableHead>
                    <TableHead className="text-foreground font-medium">Category</TableHead>
                    <TableHead className="text-foreground font-medium">Room</TableHead>
                    <TableHead className="text-foreground font-medium">Calibrator</TableHead>
                    <TableHead className="text-foreground font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInventory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No items found matching your criteria
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInventory.map((item, index) => (
                      <TableRow
                        key={item._id}
                        className={index % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-blue-50/50 hover:bg-blue-100/50 transition-colors"}
                      >
                        <TableCell className="py-3 text-foreground font-mono">{item.itemId}</TableCell>
                        <TableCell className="py-3 text-foreground">{item.name}</TableCell>
                        <TableCell className="py-3">
                          <span className={
                            item.condition === "Good" ? "text-green-600" :
                            item.condition === "Needs Repair" ? "text-red-600" :
                            "text-gray-600"
                          }>
                            {item.condition}
                          </span>
                        </TableCell>
                        <TableCell className="py-3">
                          <span className={item.calibration === "Yes" ? "text-red-600" : "text-green-600"}>
                            {item.calibration}
                          </span>
                        </TableCell>
                        <TableCell className="py-3 text-foreground">{item.category}</TableCell>
                        <TableCell className="py-3 text-foreground">{item.roomAssigned || "Not Assigned"}</TableCell>
                        <TableCell className="py-3 text-foreground">{getFacultyName(item.calibrator)}</TableCell>
                        <TableCell className="py-3 flex space-x-2">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setSelectedItem(item);
                                    setIsAddDialogOpen(true);
                                  }}
                                  className="h-8 w-8 hover:bg-blue-100"
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Add Calibration Record</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => viewHistory(item)}
                                  className="h-8 w-8 hover:bg-blue-100"
                                >
                                  <History className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>View History</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Record Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-background border border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Add {selectedTab === "maintenance" ? "Maintenance" : "Calibration"} Record</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Add a new record for {selectedItem?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="date" className="text-sm font-medium text-foreground">
                Date *
              </Label>
              <Input
                id="date"
                name="date"
                type="date"
                value={selectedTab === "maintenance" ? newMaintenanceRecord.date : newCalibrationRecord.date}
                onChange={(e) => handleInputChange(e, selectedTab)}
                className="border-border focus-visible:ring-blue-500"
              />
            </div>
            {selectedTab === "maintenance" && (
              <div className="grid gap-2">
                <Label htmlFor="action" className="text-sm font-medium text-foreground">
                  Action *
                </Label>
                <Input
                  id="action"
                  name="action"
                  value={newMaintenanceRecord.action}
                  onChange={(e) => handleInputChange(e, "maintenance")}
                  placeholder="e.g., Routine Cleaning"
                  className="border-border focus-visible:ring-blue-500"
                />
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="performedBy" className="text-sm font-medium text-foreground">
                Performed By *
              </Label>
              <Select onValueChange={handleSelectChange("performedBy", selectedTab)}>
                <SelectTrigger className="border-border focus:ring-blue-500">
                  <SelectValue placeholder="Select faculty" />
                </SelectTrigger>
                <SelectContent>
                  {facultyUsers.map((faculty) => (
                    <SelectItem key={faculty.id} value={faculty.email}>
                      {`${faculty.firstName} ${faculty.lastName} (${faculty.email})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedTab === "calibration" && (
              <div className="grid gap-2">
                <Label htmlFor="calibrator" className="text-sm font-medium text-foreground">
                  Calibrator *
                </Label>
                <Select onValueChange={handleSelectChange("calibrator", "calibration")}>
                  <SelectTrigger className="border-border focus:ring-blue-500">
                    <SelectValue placeholder="Select calibrator" />
                  </SelectTrigger>
                  <SelectContent>
                    {facultyUsers.map((faculty) => (
                      <SelectItem key={faculty.id} value={faculty.email}>
                        {`${faculty.firstName} ${faculty.lastName} (${faculty.email})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="notes" className="text-sm font-medium text-foreground">
                Notes
              </Label>
              <textarea
                id="notes"
                name="notes"
                value={selectedTab === "maintenance" ? newMaintenanceRecord.notes : newCalibrationRecord.notes}
                onChange={(e) => handleInputChange(e, selectedTab)}
                placeholder="Additional notes..."
                className="border border-border rounded-md p-2 focus-visible:ring-2 focus-visible:ring-blue-500 min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="border-border text-foreground hover:bg-gray-100">
                Cancel
              </Button>
            </DialogClose>
            <Button onClick={addRecord} className="bg-blue-600 hover:bg-blue-700 text-white">
              Add Record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="sm:max-w-[800px] bg-background border border-border max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-foreground">
              {selectedTab === "maintenance" ? "Maintenance" : "Calibration"} History for {selectedItem?.name}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              View records for this item.
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-6">
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50">
                    <TableHead className="text-foreground font-medium">Date</TableHead>
                    {selectedTab === "maintenance" ? (
                      <TableHead className="text-foreground font-medium">Action</TableHead>
                    ) : (
                      <TableHead className="text-foreground font-medium">Calibrator</TableHead>
                    )}
                    <TableHead className="text-foreground font-medium">Performed By</TableHead>
                    <TableHead className="text-foreground font-medium">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(selectedTab === "maintenance" ? selectedItem.maintenanceHistory : selectedItem.calibrationHistory).length > 0 ? (
                    (selectedTab === "maintenance" ? selectedItem.maintenanceHistory : selectedItem.calibrationHistory).map((history, index) => (
                      <TableRow key={index} className={index % 2 === 0 ? "bg-white" : "bg-blue-50/50"}>
                        <TableCell className="py-3 text-foreground">{new Date(history.date).toLocaleDateString()}</TableCell>
                        {selectedTab === "maintenance" ? (
                          <TableCell className="py-3 text-foreground">{(history as MaintenanceHistory).action}</TableCell>
                        ) : (
                          <TableCell className="py-3 text-foreground">{getFacultyName((history as CalibrationHistory).calibrator)}</TableCell>
                        )}
                        <TableCell className="py-3 text-foreground">{getFacultyName(history.performedBy)}</TableCell>
                        <TableCell className="py-3 text-foreground">{history.notes || "N/A"}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        No records found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <footer className="bg-muted border-t border-border py-4 px-6 mt-auto">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Fisheries Lab Management System. All rights reserved.
          </p>
          <div className="flex items-center space-x-4 mt-2 md:mt-0">
            <span className="text-sm text-muted-foreground">Admin Dashboard v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

MaintenanceCalibrationPage.pageTitle = "Maintenance & Calibration";