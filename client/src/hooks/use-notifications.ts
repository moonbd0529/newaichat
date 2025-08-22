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
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioContextReady, setAudioContextReady] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize audio for notifications
  useEffect(() => {
    // Create a notification sound using Web Audio API
    audioRef.current = new Audio();
    
    // Check if user has enabled sound notifications
    const checkSoundSettings = async () => {
      try {
        const response = await fetch('/api/bot-config');
        if (response.ok) {
          const config = await response.json();
          setSoundEnabled(config.soundNotifications ?? true);
        } else {
          // Fallback to default settings if endpoint fails
          console.log('Bot config endpoint failed, using default sound settings');
          setSoundEnabled(true);
        }
      } catch (error) {
        console.log('Could not fetch sound settings, defaulting to enabled');
        setSoundEnabled(true);
      }
    };
    
    checkSoundSettings();

    // Initialize audio context on first user interaction
    const initAudioContext = () => {
      if (!audioContextRef.current) {
        try {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          setAudioContextReady(true);
          console.log('Audio context initialized successfully');
        } catch (error) {
          console.log('Audio context initialization failed:', error);
        }
      }
    };

    // Listen for user interactions to initialize audio
    const userInteractionEvents = ['click', 'touchstart', 'keydown', 'scroll'];
    userInteractionEvents.forEach(event => {
      document.addEventListener(event, initAudioContext, { once: true });
    });

    return () => {
      userInteractionEvents.forEach(event => {
        document.removeEventListener(event, initAudioContext);
      });
    };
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
    if (!soundEnabled) return;
    
    // Play notification sound using Web Audio API for better compatibility
    try {
      if (audioContextRef.current && audioContextReady) {
        const oscillator = audioContextRef.current.createOscillator();
        const gainNode = audioContextRef.current.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContextRef.current.destination);
        
        // Create a pleasant notification sound
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContextRef.current.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.5);
        
        oscillator.start(audioContextRef.current.currentTime);
        oscillator.stop(audioContextRef.current.currentTime + 0.5);
        
        console.log('🔔 Notification sound played!');
      } else {
        // Fallback: console notification if audio context not ready
        console.log('🔔 Notification! (Audio context not ready yet)');
      }
    } catch (error) {
      // Fallback: console notification
      console.log('🔔 Notification! (Sound not available)');
    }
  };

  // Check for new messages and show popup
  useEffect(() => {
    if (stats && stats.unreadMessages && stats.unreadMessages > previousUnreadCount.current) {
      const newMessageCount = stats.unreadMessages - previousUnreadCount.current;
      previousUnreadCount.current = stats.unreadMessages;
      
      // Play sound for each new message
      for (let i = 0; i < newMessageCount; i++) {
        setTimeout(() => playNotificationSound(), i * 200); // Stagger sounds
      }
      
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

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
  };

  return {
    showPopup,
    popupData,
    hidePopup,
    playNotificationSound,
    soundEnabled,
    toggleSound
  };
}
