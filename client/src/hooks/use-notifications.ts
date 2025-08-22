import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { User, Message } from '@shared/schema';
import type { StatsResponse, RecentActivity } from '@shared/api-types';

interface PopupData {
  user: User;
  message: Message;
}

export function useNotifications() {
  const [showPopup, setShowPopup] = useState(false);
  const [popupData, setPopupData] = useState<PopupData | null>(null);
  const previousUnreadCount = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio for notifications
  useEffect(() => {
    // Create a notification sound using Web Audio API or a simple audio element
    audioRef.current = new Audio();
    // You could use a notification sound URL here
    // audioRef.current.src = '/notification-sound.mp3';
  }, []);

  const { data: stats } = useQuery<StatsResponse>({
    queryKey: ['/api/stats'],
    refetchInterval: 5000
  });

  const { data: recentActivity } = useQuery<RecentActivity[]>({
    queryKey: ['/api/recent-activity'],
    refetchInterval: 5000
  });

  const playNotificationSound = () => {
    // Play notification sound
    if (audioRef.current) {
      audioRef.current.play().catch(() => {
        // Fallback: console notification sound
        console.log('🔔 Notification!');
      });
    } else {
      // Simple beep alternative using Web Audio API
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
      } catch (error) {
        console.log('🔔 Notification sound!');
      }
    }
  };

  // Check for new messages and show popup
  useEffect(() => {
    if (stats && stats.unreadMessages && stats.unreadMessages > previousUnreadCount.current) {
      previousUnreadCount.current = stats.unreadMessages;
      
      // Check if there's a recent message to show in popup
      if (recentActivity && recentActivity.length > 0) {
        const latestMessage = recentActivity.find((activity: any) => 
          activity.type === 'message' && !activity.data.isFromAdmin
        );
        
        if (latestMessage) {
          // Get user info from the message data itself or find from recent activity
          const userData = latestMessage.data.user || {
            telegramId: latestMessage.data.telegramId,
            fullName: `User ${latestMessage.data.telegramId}`,
            username: null
          };
          
          setPopupData({
            user: userData,
            message: latestMessage.data
          });
          setShowPopup(true);
          playNotificationSound();
          
          // Auto-hide popup after 10 seconds
          setTimeout(() => {
            setShowPopup(false);
          }, 10000);
        }
      }
    }
  }, [stats, recentActivity]);

  // Check for new users
  useEffect(() => {
    if (stats && stats.todayJoins > 0) {
      // Play sound for new user joins
      playNotificationSound();
    }
  }, [stats?.todayJoins]);

  const hidePopup = () => {
    setShowPopup(false);
    setPopupData(null);
  };

  return {
    showPopup,
    popupData,
    hidePopup,
    playNotificationSound
  };
}
