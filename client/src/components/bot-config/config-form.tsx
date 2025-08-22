import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { BotConfig } from "@shared/schema";

export default function ConfigForm() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    botToken: '',
    welcomeMessage: '🎉 Welcome to our bot!\n\nI\'m here to help you with any questions or support you might need. Feel free to send me a message anytime!\n\nType /help to see available commands.',
    autoResponse: 'Thank you for your message! I\'ve received it and will get back to you soon.',
    autoResponseEnabled: false,
    commands: [],
    notifyNewUsers: true,
    notifyNewMessages: true,
    soundNotifications: true
  });

  const { data: config, isLoading } = useQuery<BotConfig>({
    queryKey: ['/api/bot-config']
  });

  useEffect(() => {
    if (config) {
      setFormData({
        botToken: config.botToken || '',
        welcomeMessage: config.welcomeMessage || formData.welcomeMessage,
        autoResponse: config.autoResponse || formData.autoResponse,
        autoResponseEnabled: config.autoResponseEnabled || false,
        commands: config.commands || [],
        notifyNewUsers: config.notifyNewUsers ?? true,
        notifyNewMessages: config.notifyNewMessages ?? true,
        soundNotifications: config.soundNotifications ?? true
      });
    }
  }, [config]);

  const testConnectionMutation = useMutation({
    mutationFn: async (botToken: string) => {
      const response = await fetch('/api/bot-config/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken })
      });
      if (!response.ok) throw new Error('Connection test failed');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.valid ? "Success" : "Error",
        description: data.valid ? "Bot connection successful!" : "Invalid bot token",
        variant: data.valid ? "default" : "destructive"
      });
    }
  });

  const saveConfigMutation = useMutation({
    mutationFn: async (configData: any) => {
      const response = await fetch('/api/bot-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configData)
      });
      if (!response.ok) throw new Error('Failed to save configuration');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bot-config'] });
      toast({
        title: "Success",
        description: "Bot configuration saved successfully!"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save bot configuration",
        variant: "destructive"
      });
    }
  });

  const handleTestConnection = () => {
    if (!formData.botToken.trim()) {
      toast({
        title: "Error",
        description: "Please enter a bot token first",
        variant: "destructive"
      });
      return;
    }
    testConnectionMutation.mutate(formData.botToken.trim());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveConfigMutation.mutate(formData);
  };

  const handleReset = () => {
    setFormData({
      botToken: '',
      welcomeMessage: '🎉 Welcome to our bot!\n\nI\'m here to help you with any questions or support you might need. Feel free to send me a message anytime!\n\nType /help to see available commands.',
      autoResponse: 'Thank you for your message! I\'ve received it and will get back to you soon.',
      autoResponseEnabled: false,
      commands: [],
      notifyNewUsers: true,
      notifyNewMessages: true,
      soundNotifications: true
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-6 w-1/3"></div>
          <div className="space-y-6">
            {[...Array(6)].map((_, i) => (
              <div key={i}>
                <div className="h-4 bg-gray-200 rounded mb-2 w-1/4"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto" data-testid="config-form">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Bot Configuration</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Bot Token */}
          <div>
            <Label htmlFor="botToken" className="block text-sm font-medium text-gray-700 mb-2">
              Bot Token <span className="text-red-500">*</span>
            </Label>
            <div className="flex space-x-3">
              <Input
                id="botToken"
                type="password"
                placeholder="Enter your Telegram bot token"
                value={formData.botToken}
                onChange={(e) => setFormData(prev => ({ ...prev, botToken: e.target.value }))}
                className="flex-1"
                data-testid="input-bot-token"
              />
              <Button
                type="button"
                onClick={handleTestConnection}
                disabled={testConnectionMutation.isPending}
                variant="outline"
                data-testid="button-test-connection"
              >
                {testConnectionMutation.isPending ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>
            <p className="text-sm text-gray-500 mt-1">Get your bot token from @BotFather on Telegram</p>
          </div>

          {/* Welcome Message */}
          <div>
            <Label htmlFor="welcomeMessage" className="block text-sm font-medium text-gray-700 mb-2">
              Welcome Message
            </Label>
            <Textarea
              id="welcomeMessage"
              rows={4}
              placeholder="Enter the welcome message that users will receive when they start the bot..."
              value={formData.welcomeMessage}
              onChange={(e) => setFormData(prev => ({ ...prev, welcomeMessage: e.target.value }))}
              data-testid="textarea-welcome-message"
            />
          </div>

          {/* Auto Response Settings */}
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">Auto Response</Label>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="autoResponseEnabled"
                  checked={formData.autoResponseEnabled}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, autoResponseEnabled: !!checked }))}
                  data-testid="checkbox-auto-response"
                />
                <Label htmlFor="autoResponseEnabled" className="text-sm text-gray-700">
                  Enable auto response for new messages
                </Label>
              </div>
              <Textarea
                rows={3}
                placeholder="Auto response message..."
                value={formData.autoResponse}
                onChange={(e) => setFormData(prev => ({ ...prev, autoResponse: e.target.value }))}
                disabled={!formData.autoResponseEnabled}
                data-testid="textarea-auto-response"
              />
            </div>
          </div>

          {/* Notification Settings */}
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-3">Notification Settings</Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="notifyNewUsers"
                  checked={formData.notifyNewUsers}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, notifyNewUsers: !!checked }))}
                  data-testid="checkbox-notify-new-users"
                />
                <Label htmlFor="notifyNewUsers" className="text-sm text-gray-700">
                  Notify on new user joins
                </Label>
              </div>
              
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="notifyNewMessages"
                  checked={formData.notifyNewMessages}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, notifyNewMessages: !!checked }))}
                  data-testid="checkbox-notify-messages"
                />
                <Label htmlFor="notifyNewMessages" className="text-sm text-gray-700">
                  Notify on new messages
                </Label>
              </div>
              
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="soundNotifications"
                  checked={formData.soundNotifications}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, soundNotifications: !!checked }))}
                  data-testid="checkbox-sound-notifications"
                />
                <Label htmlFor="soundNotifications" className="text-sm text-gray-700">
                  Enable sound notifications
                </Label>
              </div>
            </div>
          </div>

          {/* Save Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              data-testid="button-reset-config"
            >
              Reset
            </Button>
            <Button
              type="submit"
              disabled={saveConfigMutation.isPending}
              className="bg-messenger-blue text-white hover:bg-blue-600 disabled:opacity-50"
              data-testid="button-save-config"
            >
              {saveConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
