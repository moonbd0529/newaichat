import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { InviteLink } from "@shared/schema";

export default function LinkGenerator() {
  const [botToken, setBotToken] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: inviteLinks, isLoading } = useQuery<InviteLink[]>({
    queryKey: ['/api/invite-links']
  });

  const { data: botUsernameData } = useQuery<{ username: string }>({
    queryKey: ['/api/bot-username'],
    retry: false
  });

  const createLinkMutation = useMutation({
    mutationFn: async (data: { botToken: string; label: string }) => {
      const response = await fetch('/api/invite-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to create invite link' }));
        throw new Error(errorData.message || 'Failed to create invite link');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/invite-links'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bot-username'] });
      setBotToken("");
      setLinkLabel("");
      toast({
        title: "Success",
        description: "Invite link created successfully!"
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create invite link",
        variant: "destructive"
      });
    }
  });

  const deleteLinkMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/invite-links/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete invite link');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/invite-links'] });
      toast({
        title: "Success",
        description: "Invite link deleted successfully!"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!botToken.trim() || !linkLabel.trim()) return;
    
    createLinkMutation.mutate({
      botToken: botToken.trim(),
      label: linkLabel.trim()
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Link copied to clipboard"
    });
  };

  const generateTelegramUrl = (linkCode: string) => {
    const botUsername = botUsernameData?.username;
    if (!botUsername) {
      return `https://t.me/YOUR_BOT_USERNAME?start=${linkCode}`;
    }
    return `https://t.me/${botUsername}?start=${linkCode}`;
  };

  const getBotUsernameStatus = () => {
    if (botUsernameData?.username) {
      return { status: 'success', text: `@${botUsernameData.username}` };
    }
    return { status: 'loading', text: 'Fetching bot username...' };
  };

  return (
    <div className="space-y-6" data-testid="link-generator">
      {/* Create New Link Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Create New Invite Link</h2>
        
        {/* Bot Status Indicator */}
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Bot Status:</span>
            {getBotUsernameStatus().status === 'success' ? (
              <span className="text-sm text-green-600 font-medium">
                ✅ {getBotUsernameStatus().text}
              </span>
            ) : (
              <span className="text-sm text-yellow-600 font-medium">
                ⏳ {getBotUsernameStatus().text}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {getBotUsernameStatus().status === 'success' 
              ? 'Bot is configured and ready. Invite links will use the correct bot username.'
              : 'Bot username will be fetched automatically when you create an invite link with a valid token.'
            }
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>💡 Tip:</strong> When you create an invite link with a valid bot token, the system will automatically:
            </p>
            <ul className="text-sm text-blue-700 mt-1 ml-4 list-disc">
              <li>Validate your bot token</li>
              <li>Initialize the bot connection</li>
              <li>Fetch the bot username</li>
              <li>Generate proper Telegram invite URLs</li>
            </ul>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="botToken" className="block text-sm font-medium text-gray-700 mb-2">
                Bot Token <span className="text-red-500">*</span>
              </Label>
              <Input
                id="botToken"
                type="password"
                placeholder="1234567890:ABCDEF123456789..."
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                required
                data-testid="input-bot-token"
              />
              <p className="text-xs text-gray-500 mt-1">Get this from @BotFather on Telegram. Format: 123456789:ABC-DEF1234...</p>
            </div>
            
            <div>
              <Label htmlFor="linkLabel" className="block text-sm font-medium text-gray-700 mb-2">
                Link Label <span className="text-red-500">*</span>
              </Label>
              <Input
                id="linkLabel"
                type="text"
                placeholder="e.g., Marketing Campaign 1"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                required
                data-testid="input-link-label"
              />
            </div>
          </div>
          
          <Button 
            type="submit"
            disabled={createLinkMutation.isPending}
            className="bg-messenger-blue text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
            data-testid="button-generate-link"
          >
            <i className="fas fa-plus mr-2"></i>
            {createLinkMutation.isPending ? 'Generating...' : 'Generate Unique Link'}
          </Button>
        </form>
      </div>

      {/* Existing Links */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Active Invite Links</h3>
        </div>
        
        <div className="p-6">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="border border-gray-200 rounded-lg p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded mb-4 w-3/4"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {inviteLinks && inviteLinks.length > 0 ? (
                inviteLinks
                  .filter((link: any) => link.isActive)
                  .map((link: any) => (
                    <div key={link.id} className="border border-gray-200 rounded-lg p-4" data-testid={`link-card-${link.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900" data-testid={`text-link-label-${link.id}`}>
                            {link.label}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">
                            Created on {link.createdAt ? new Date(link.createdAt).toLocaleDateString() : 'Unknown'}
                          </p>
                          <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                            <span data-testid={`text-usage-count-${link.id}`}>
                              <i className="fas fa-users mr-1"></i>{link.usageCount || 0} users joined
                            </span>
                            <span data-testid={`text-click-count-${link.id}`}>
                              <i className="fas fa-click mr-1"></i>{link.clickCount || 0} clicks
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button 
                            className="text-messenger-blue hover:text-blue-600"
                            onClick={() => copyToClipboard(generateTelegramUrl(link.linkCode))}
                            title="Copy Link"
                            data-testid={`button-copy-link-${link.id}`}
                          >
                            <i className="fas fa-copy"></i>
                          </button>
                          <button 
                            className="text-gray-600 hover:text-gray-900"
                            title="View Statistics"
                            data-testid={`button-view-stats-${link.id}`}
                          >
                            <i className="fas fa-chart-bar"></i>
                          </button>
                          <button 
                            className="text-red-600 hover:text-red-800"
                            onClick={() => deleteLinkMutation.mutate(link.id)}
                            title="Delete Link"
                            data-testid={`button-delete-link-${link.id}`}
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </div>
                      
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <code className="text-sm text-gray-800 font-mono break-all" data-testid={`text-link-url-${link.id}`}>
                              {generateTelegramUrl(link.linkCode)}
                            </code>
                            {!botUsernameData?.username && (
                              <p className="text-xs text-yellow-600 mt-1">
                                ⚠️ Bot username not available. Create a link with a valid bot token to get the correct URL.
                              </p>
                            )}
                          </div>
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(generateTelegramUrl(link.linkCode))}
                            className="ml-2 flex-shrink-0"
                            data-testid={`button-copy-url-${link.id}`}
                          >
                            Copy
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="text-center text-gray-500 py-8" data-testid="text-no-links">
                  <i className="fas fa-link text-3xl text-gray-300 mb-2"></i>
                  <p>No invite links created yet.</p>
                  <p className="text-sm">Create your first invite link above to get started.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
