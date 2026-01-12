import React from "react";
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
  ChevronRight,
  Award,
  Heart,
} from "lucide-react";

// Custom useAuth hook
const useAuth = () => {
  const currentUser = {
    id: 4,
    name: "aabhushan",
    phone: "9825376245",
    email: "dammardhakal426@gmail.com",
    role: "careseeker",
  };

  return { currentUser };
};

const Dashboard = () => {
  const { currentUser } = useAuth();

  // Get initials for avatar
  const getInitials = (name) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Format role for display
  const formatRole = (role) => {
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  const user = {
    ...currentUser,
    displayRole: formatRole(currentUser.role),
    rating: 4.8,
    completedJobs: 127,
    earnings: 15420,
    avatar: getInitials(currentUser.name),
  };

  // Mock data
  const stats = [
    {
      label: "Active Jobs",
      value: "3",
      icon: Users,
      color: "bg-blue-500",
      change: "+2 this week",
    },
    {
      label: "This Month Earnings",
      value: "$2,340",
      icon: DollarSign,
      color: "bg-green-500",
      change: "+12% from last month",
    },
    {
      label: "Avg Rating",
      value: "4.8",
      icon: Star,
      color: "bg-yellow-500",
      change: "127 reviews",
    },
    {
      label: "Response Time",
      value: "2.5h",
      icon: Clock,
      color: "bg-purple-500",
      change: "Faster than 85%",
    },
  ];

  const upcomingJobs = [
    {
      id: 1,
      client: "Mrs. Anderson",
      service: "Elder Care",
      date: "Today, 2:00 PM",
      location: "Brooklyn, NY",
      pay: "$45/hr",
      status: "confirmed",
    },
    {
      id: 2,
      client: "The Wilson Family",
      service: "Child Care",
      date: "Tomorrow, 9:00 AM",
      location: "Manhattan, NY",
      pay: "$35/hr",
      status: "confirmed",
    },
    {
      id: 3,
      client: "Mr. Roberts",
      service: "Companion Care",
      date: "Jan 15, 3:00 PM",
      location: "Queens, NY",
      pay: "$40/hr",
      status: "pending",
    },
  ];

  const recentMessages = [
    {
      id: 1,
      from: "Mrs. Anderson",
      message: "Thank you for yesterday!",
      time: "10 min ago",
      unread: true,
    },
    {
      id: 2,
      from: "The Wilson Family",
      message: "Can we reschedule for 10 AM?",
      time: "1 hour ago",
      unread: true,
    },
    {
      id: 3,
      from: "Support Team",
      message: "Your profile has been verified",
      time: "2 hours ago",
      unread: false,
    },
  ];

  const jobRequests = [
    {
      id: 1,
      client: "Ms. Parker",
      service: "Elder Care - Full Time",
      location: "Brooklyn, NY",
      pay: "$50/hr",
      posted: "2 hours ago",
    },
    {
      id: 2,
      client: "Johnson Family",
      service: "Child Care - Weekend",
      location: "Manhattan, NY",
      pay: "$38/hr",
      posted: "5 hours ago",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Heart className="w-8 h-8 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">
                  CareConnect
                </h1>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search jobs, clients..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
                />
              </div>

              <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <Bell className="w-6 h-6" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <MessageSquare className="w-6 h-6" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              <div className="flex items-center space-x-3 pl-4 border-l border-gray-200">
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    {user.name}
                  </p>
                  <p className="text-xs text-gray-500">{user.displayRole}</p>
                  <p className="text-xs text-gray-400">{user.email}</p>
                </div>
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {user.avatar}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Welcome back, {user.name.split(" ")[0]}! 👋
          </h2>
          <p className="text-gray-600 mt-1">
            Here's what's happening with your care services today.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">{stat.label}</p>
                  <p className="text-xs text-gray-500 mt-2">{stat.change}</p>
                </div>
              </div>
            );
          })}
        </div>
          
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upcoming Jobs */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900 flex items-center">
                  <Calendar className="w-6 h-6 mr-2 text-blue-600" />
                  Upcoming Jobs
                </h3>
                <button className="text-blue-600 text-sm font-semibold hover:text-blue-700">
                  View All
                </button>
              </div>

              <div className="space-y-4">
                {upcomingJobs.map((job) => (
                  <div
                    key={job.id}
                    className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          {job.client}
                        </h4>
                        <p className="text-sm text-gray-600">{job.service}</p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          job.status === "confirmed"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {job.date}
                      </div>
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        {job.location}
                      </div>
                      <div className="flex items-center font-semibold text-green-600">
                        <DollarSign className="w-4 h-4" />
                        {job.pay}
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-gray-100 flex space-x-2">
                      <button className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold">
                        View Details
                      </button>
                      <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-semibold">
                        Contact
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* New Job Requests */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900 flex items-center">
                  <TrendingUp className="w-6 h-6 mr-2 text-blue-600" />
                  New Job Requests
                </h3>
                <button className="text-blue-600 text-sm font-semibold hover:text-blue-700">
                  Browse All
                </button>
              </div>

              <div className="space-y-4">
                {jobRequests.map((request) => (
                  <div
                    key={request.id}
                    className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">
                          {request.service}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {request.client}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">
                          {request.pay}
                        </p>
                        <p className="text-xs text-gray-500">
                          {request.posted}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-600 mb-3">
                      <MapPin className="w-4 h-4 mr-1" />
                      {request.location}
                    </div>

                    <div className="flex space-x-2">
                      <button className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold">
                        Accept Request
                      </button>
                      <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-semibold">
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-linear-to-br from-blue-600 to-blue-700 rounded-xl shadow-sm p-6 text-white">
              <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full bg-white text-blue-700 py-3 px-4 rounded-lg font-semibold hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <span>Update Availability</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button className="w-full bg-white text-blue-700 py-3 px-4 rounded-lg font-semibold hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <span>Browse Jobs</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button className="w-full bg-white text-blue-700 py-3 px-4 rounded-lg font-semibold hover:bg-blue-50 transition-colors flex items-center justify-between">
                  <span>View Earnings</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">
                  Recent Messages
                </h3>
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                  2
                </span>
              </div>

              <div className="space-y-3">
                {recentMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg hover:bg-gray-50 cursor-pointer ${
                      msg.unread ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-semibold text-sm text-gray-900">
                        {msg.from}
                      </p>
                      <span className="text-xs text-gray-500">{msg.time}</span>
                    </div>
                    <p className="text-sm text-gray-600 truncate">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>

              <button className="w-full mt-4 py-2 text-blue-600 text-sm font-semibold hover:bg-blue-50 rounded-lg">
                View All Messages
              </button>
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
                    <span className="text-gray-600">Profile Completeness</span>
                    <span className="font-semibold text-gray-900">95%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{ width: "95%" }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">Response Rate</span>
                    <span className="font-semibold text-gray-900">98%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: "98%" }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">Client Satisfaction</span>
                    <span className="font-semibold text-gray-900">4.8/5.0</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-yellow-500 h-2 rounded-full"
                      style={{ width: "96%" }}
                    ></div>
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

export default Dashboard;
