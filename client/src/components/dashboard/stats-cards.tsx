import { useQuery } from "@tanstack/react-query";
import type { StatsResponse } from "@shared/api-types";

export default function StatsCards() {
  const { data: stats, isLoading } = useQuery<StatsResponse>({
    queryKey: ['/api/stats'],
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-2"></div>
            <div className="h-8 bg-gray-200 rounded mb-4"></div>
            <div className="h-3 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6" data-testid="card-today-joins">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Today's Joins</p>
            <p className="text-3xl font-bold text-gray-900" data-testid="text-today-joins">
              {stats?.todayJoins || 0}
            </p>
          </div>
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <i className="fas fa-user-plus text-green-600 text-xl"></i>
          </div>
        </div>
        <div className="mt-4 flex items-center">
          <span className="text-green-600 text-sm font-medium">Live</span>
          <span className="text-gray-600 text-sm ml-2">real-time data</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6" data-testid="card-weekly-joins">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">This Week</p>
            <p className="text-3xl font-bold text-gray-900" data-testid="text-weekly-joins">
              {stats?.weeklyJoins || 0}
            </p>
          </div>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <i className="fas fa-chart-line text-blue-600 text-xl"></i>
          </div>
        </div>
        <div className="mt-4 flex items-center">
          <span className="text-blue-600 text-sm font-medium">+8%</span>
          <span className="text-gray-600 text-sm ml-2">from last week</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6" data-testid="card-total-users">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Users</p>
            <p className="text-3xl font-bold text-gray-900" data-testid="text-total-users">
              {stats?.totalUsers || 0}
            </p>
          </div>
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
            <i className="fas fa-users text-purple-600 text-xl"></i>
          </div>
        </div>
        <div className="mt-4 flex items-center">
          <span className="text-purple-600 text-sm font-medium">All time</span>
          <span className="text-gray-600 text-sm ml-2">registered users</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6" data-testid="card-online-users">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Online Now</p>
            <p className="text-3xl font-bold text-gray-900" data-testid="text-online-users">
              {stats?.onlineUsers || 0}
            </p>
          </div>
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <i className="fas fa-circle text-online-green text-xl"></i>
          </div>
        </div>
        <div className="mt-4 flex items-center">
          <span className="text-green-600 text-sm font-medium">Live</span>
          <span className="text-gray-600 text-sm ml-2">real-time data</span>
        </div>
      </div>
    </div>
  );
}
