import { useState } from "react";
import {
  Search,
  Bell,
  MessageSquare,
  Calendar,
  DollarSign,
  Star,
  MapPin,
  Clock,
  Users,
  TrendingUp,
  Award,
  Heart,
  Briefcase,
  CheckCircle,
  AlertCircle,
  Settings,
  Menu,
  Shield,
  Upload,
} from "lucide-react";
import VacancyCard from "./VacancyCard";

import { useAuth } from "@/context/AuthContext";
// Custom useAuth hook

const CareTakerDashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  // Stats for caretaker
  const stats = [
    {
      label: "Available Jobs",
      value: "12",
      icon: Briefcase,
      color: "bg-blue-500",
      change: "+5 new today",
      trend: "up",
    },
    {
      label: "Active Assignments",
      value: "4",
      icon: Users,
      color: "bg-green-500",
      change: "2 ending this week",
      trend: "neutral",
    },
    {
      label: "This Month",
      value: `$${user?.monthlyEarnings || 0}`,
      icon: DollarSign,
      color: "bg-emerald-500",
      change: "+18% from last month",
      trend: "up",
    },
    {
      label: "Rating",
      value: user?.rating,
      icon: Star,
      color: "bg-yellow-500",
      change: `${user?.completedJobs || 0} reviews`,
      trend: "up",
    },
  ];

  // Available job opportunities
  const availableJobs = [
    {
      id: 1,
      title: "Elder Care - Live-in Position",
      client: "Mrs. Margaret Chen",
      description:
        "Seeking experienced caretaker for 82-year-old with mobility assistance needs",
      location: "Upper East Side, NYC",
      duration: "Full-time (Mon-Fri)",
      pay: "$55/hr",
      posted: "2 hours ago",
      requirements: [
        "CPR Certified",
        "2+ years experience",
        "Background check",
      ],
      urgency: "high",
    },
  ];

  // Current active assignments
  const activeAssignments = [
    {
      id: 1,
      client: "Mrs. Dorothy Martinez",
      service: "Elder Care - Daily Visit",
      schedule: "Mon-Fri, 9 AM - 3 PM",
      location: "Manhattan, NY",
      nextVisit: "Today, 9:00 AM",
      pay: "$50/hr",
      duration: "6 hours/day",
      status: "ongoing",
      daysRemaining: 45,
    },
  ];

  // Pending requests
  const pendingRequests = [
    {
      id: 1,
      client: "Mrs. Susan Park",
      service: "Elder Care",
      message: "Interested in hiring you for my mother's care",
      time: "30 min ago",
      amount: "$52/hr",
      type: "interview_request",
    },
  ];

  // Recent earnings
  const recentEarnings = [
    {
      date: "Jan 15, 2025",
      client: "Mr. Foster",
      amount: 360,
      hours: 8,
      status: "pending",
    },
    {
      date: "Jan 14, 2025",
      client: "Mrs. Martinez",
      amount: 300,
      hours: 6,
      status: "paid",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
              >
                <Menu className="w-6 h-6" />
              </button>

              <div className="flex items-center space-x-2">
                <Heart className="w-8 h-8 text-blue-600" fill="currentColor" />
                <div>
                  <h1 className="text-xl font-bold text-gray-900">
                    CareConnect
                  </h1>
                  <p className="text-xs text-gray-500">Caretaker Portal</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search jobs, clients..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
                />
              </div>

              <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <Bell className="w-6 h-6" />
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
              </button>

              <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <MessageSquare className="w-6 h-6" />
                <span className="absolute top-1 right-1 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  2
                </span>
              </button>

              <div className="flex items-center space-x-3 pl-3 border-l border-gray-200">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-gray-900">
                    {user?.name}
                  </p>
                  <div className="flex items-center space-x-1">
                    <Shield className="w-3 h-3 text-green-500" />
                    <p className="text-xs text-gray-500">Verified Caretaker</p>
                  </div>
                </div>
                <div className="w-10 h-10 bg-linear-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold shadow-md">
                  {user?.avatar}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">
                Welcome back, {user?.name}! 👋
              </h2>
              <p className="text-gray-600 mt-1">
                You have {availableJobs.length} new job opportunities and{" "}
                {pendingRequests.length} pending requests
              </p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold flex items-center space-x-2">
                <Calendar className="w-5 h-5" />
                <span>My Schedule</span>
              </button>
              <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 font-semibold flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span className="hidden sm:inline">Settings</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all hover:scale-105"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`${stat.color} p-3 rounded-lg shadow-md`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  {stat.trend === "up" && (
                    <TrendingUp className="w-5 h-5 text-green-500" />
                  )}
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">
                    {stat.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">{stat.change}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Available Job Opportunities */}

            <VacancyCard />

            {/* Active Assignments */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900 flex items-center">
                  <Users className="w-6 h-6 mr-2 text-green-600" />
                  My Active Assignments
                </h3>
                <button className="text-blue-600 text-sm font-semibold hover:text-blue-700">
                  View All
                </button>
              </div>

              <div className="space-y-4">
                {activeAssignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="border-2 border-gray-200 rounded-xl p-5 hover:border-green-300 transition-all"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900">
                          {assignment.client}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {assignment.service}
                        </p>
                      </div>
                      <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Active</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm text-gray-600 mb-3">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1 text-gray-400" />
                        {assignment.schedule}
                      </div>
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-1 text-gray-400" />
                        {assignment.location}
                      </div>
                      <div className="flex items-center font-bold text-green-600">
                        <DollarSign className="w-4 h-4" />
                        {assignment.pay}
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1 text-gray-400" />
                        {assignment.duration}
                      </div>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg mb-3">
                      <p className="text-sm font-semibold text-blue-900">
                        Next Visit: {assignment.nextVisit}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        {assignment.daysRemaining} days remaining in contract
                      </p>
                    </div>

                    <div className="flex space-x-2">
                      <button className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-bold">
                        View Details
                      </button>
                      <button className="px-4 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-bold">
                        Contact
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Pending Requests */}
            <div className="bg-linear-to-br from-orange-50 to-orange-100 rounded-xl shadow-sm border-2 border-orange-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2 text-orange-600" />
                  Pending Requests
                </h3>
                <span className="bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                  {pendingRequests.length}
                </span>
              </div>

              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div
                    key={request.id}
                    className="bg-white p-4 rounded-lg border-2 border-orange-200"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-sm text-gray-900">
                          {request.client}
                        </p>
                        <p className="text-xs text-gray-600">
                          {request.service}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-green-600">
                        {request.amount}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      "{request.message}"
                    </p>
                    <p className="text-xs text-gray-500 mb-3">{request.time}</p>
                    <div className="flex space-x-2">
                      <button className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-bold">
                        Accept
                      </button>
                      <button className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-xs font-bold">
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-linear-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg p-6 text-white">
              <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full bg-white text-blue-700 py-3 px-4 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <span>Update Availability</span>
                  <Calendar className="w-5 h-5" />
                </button>
                <button className="w-full bg-white text-blue-700 py-3 px-4 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <span>Upload Documents</span>
                  <Upload className="w-5 h-5" />
                </button>
                <button className="w-full bg-white text-blue-700 py-3 px-4 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <span>View Earnings</span>
                  <DollarSign className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Recent Earnings */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center">
                  <DollarSign className="w-5 h-5 mr-2 text-green-600" />
                  Recent Earnings
                </h3>
                <button className="text-xs text-blue-600 font-semibold hover:text-blue-700">
                  View All
                </button>
              </div>

              <div className="space-y-3">
                {recentEarnings.map((earning, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {earning.client}
                      </p>
                      <p className="text-xs text-gray-500">
                        {earning.date} • {earning.hours}h
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-600">
                        ${earning.amount}
                      </p>
                      <span
                        className={`text-xs ${
                          earning.status === "paid"
                            ? "text-green-600"
                            : "text-orange-600"
                        }`}
                      >
                        {earning.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t-2 border-gray-200">
                <div className="flex justify-between items-center">
                  <p className="text-sm font-semibold text-gray-700">
                    Total This Week
                  </p>
                  <p className="text-xl font-bold text-green-600">$1,112</p>
                </div>
              </div>
            </div>

            {/* Performance */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <Award className="w-5 h-5 mr-2 text-yellow-500" />
                Your Performance
              </h3>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 font-medium">
                      Profile Completeness
                    </span>
                    <span className="font-bold text-gray-900">95%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-green-500 h-2.5 rounded-full"
                      style={{ width: "95%" }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 font-medium">
                      Response Rate
                    </span>
                    <span className="font-bold text-gray-900">98%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-blue-500 h-2.5 rounded-full"
                      style={{ width: "98%" }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 font-medium">
                      Client Satisfaction
                    </span>
                    <span className="font-bold text-gray-900">4.9/5.0</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-yellow-500 h-2.5 rounded-full"
                      style={{ width: "98%" }}
                    ></div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 font-medium">
                      Acceptance Rate
                    </span>
                    <span className="font-bold text-gray-900">
                      {user?.acceptanceRate}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CareTakerDashboard;
