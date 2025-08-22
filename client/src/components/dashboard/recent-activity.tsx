import { useQuery } from "@tanstack/react-query";
import type { RecentActivity } from "@shared/api-types";

export default function RecentActivity() {
  const { data: recentActivity, isLoading } = useQuery<RecentActivity[]>({
    queryKey: ['/api/recent-activity'],
    refetchInterval: 10000 // Refresh every 10 seconds
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6" data-testid="card-recent-activity">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent User Activity</h3>
      
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-3 animate-pulse">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded mb-1"></div>
                <div className="h-3 bg-gray-200 rounded"></div>
              </div>
              <div className="h-3 bg-gray-200 rounded w-12"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {recentActivity && recentActivity.length > 0 ? (
            recentActivity.map((activity: any, index: number) => (
              <div key={index} className="flex items-center space-x-3" data-testid={`activity-${index}`}>
                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                  <i className={`fas ${activity.type === 'user_join' ? 'fa-user-plus' : 'fa-message'} text-gray-600`}></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {activity.type === 'user_join' 
                      ? `${activity.data.fullName || activity.data.username || 'New user'} joined`
                      : `Message from ${activity.data.telegramId}`
                    }
                  </p>
                  <p className="text-xs text-gray-600">
                    {activity.type === 'user_join' 
                      ? `via invite link ${activity.data.inviteLink || 'direct'}`
                      : activity.data.content?.substring(0, 50) + (activity.data.content?.length > 50 ? '...' : '')
                    }
                  </p>
                </div>
                <span className="text-xs text-gray-400">
                  {activity.timestamp ? new Date(activity.timestamp).toLocaleTimeString() : 'just now'}
                </span>
              </div>
            ))
          ) : (
            <div className="text-center text-gray-500 py-8" data-testid="text-no-activity">
              <i className="fas fa-inbox text-3xl text-gray-300 mb-2"></i>
              <p>No recent activity</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
