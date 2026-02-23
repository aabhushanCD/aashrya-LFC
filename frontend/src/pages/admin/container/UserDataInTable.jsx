// components/UserTable.jsx
import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const UserDataInTable = ({ data }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const totalPages = Math.ceil(data?.length / rowsPerPage);

  const currentData = data?.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  const goToPrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-700";
      case "caretaker":
        return "bg-blue-100 text-blue-700";
      case "careseeker":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="space-y-4 border-4 rounded-2xl">
      <div className="border rounded-lg shadow-sm max-h-150 overflow-y-auto">
        <Table className="min-w-full">
          <TableHeader className="sticky top-0 bg-gray-50 dark:bg-gray-900 z-10">
            <TableRow>
              <TableHead className="w-16 text-left">S.N</TableHead>
              <TableHead className="w-20">Profile</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right w-32">Action</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {currentData?.length > 0 ? (
              currentData.map((req, index) => (
                <TableRow
                  key={index}
                  className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <TableCell className="font-medium text-gray-700">
                    {(currentPage - 1) * rowsPerPage + index + 1}
                  </TableCell>

                  <TableCell>
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        src={req?.user?.imageUrl || ""}
                        alt={req?.user?.name}
                        className="object-cover"
                      />
                      <AvatarFallback>
                        {req?.user?.name?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>

                  <TableCell className="font-medium text-gray-900">
                    {req?.user?.name}
                  </TableCell>

                  <TableCell className="text-gray-600 truncate max-w-[200px]">
                    {req?.user?.email}
                  </TableCell>

                  <TableCell className="text-gray-600">
                    {req?.user?.phone || "N/A"}
                  </TableCell>

                  <TableCell>
                    <Badge
                      className={`px-2 py-1 rounded-full ${getRoleBadgeColor(req?.user?.role)}`}
                    >
                      {req?.user?.role || "N/A"}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right space-x-2">
                    {(req?.user?.role === "caretaker" ||
                      req?.user?.role === "careseeker") && (
                      <Link to={`/admin/view-user/${req?.user?._id}`}>
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 rounded-md"
                        >
                          View
                        </Button>
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center p-6">
                  <p className="text-gray-500 text-sm">No users found.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-end items-center gap-3 mt-4">
          <Button
            onClick={goToPrevPage}
            disabled={currentPage === 1}
            size="sm"
            className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            Previous
          </Button>
          <span className="text-gray-700 dark:text-gray-300">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
            size="sm"
            className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default UserDataInTable;
