import PendingVerifications from "../../components/DashboardComponents/PendingVerifications";
import TopCareseekers from "../../components/DashboardComponents/TopCareseekers";
import TopCaretakers from "../../components/DashboardComponents/TopCaretakers";
import CaretakerChart from "../../components/DashboardComponents/CaretakerChart";

function AdminDashboard() {
  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Admin Dashboard
          </h1>
          <p className="text-gray-600">
            Monitor caretakers, careseekers, and platform activity
          </p>
        </div>

        {/* Chart */}
        <CaretakerChart />

        {/* Top Lists */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <TopCaretakers />
          <TopCareseekers />
          <PendingVerifications />
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
