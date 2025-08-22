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

  const createLinkMutation = useMutation({
    mutationFn: async (data: { botToken: string; label: string }) => {
      const response = await fetch('/api/invite-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create invite link');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/invite-links'] });
      setBotToken("");
      setLinkLabel("");
      toast({
        title: "Success",
        description: "Invite link created successfully!"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create invite link",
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
    return `https://t.me/YOUR_BOT_USERNAME?start=${linkCode}`;
  };

  return (
    <div className="space-y-6" data-testid="link-generator">
      {/* Create New Link Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Create New Invite Link</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="botToken" className="block text-sm font-medium text-gray-700 mb-2">
                Bot Token <span className="text-red-500">*</span>
              </Label>
              <Input
                id="botToken"
                type="password"
                placeholder="Enter your Telegram bot token"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                required
                data-testid="input-bot-token"
              />
              <p className="text-xs text-gray-500 mt-1">Get this from @BotFather on Telegram</p>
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
                          <code className="text-sm text-gray-800 font-mono break-all" data-testid={`text-link-url-${link.id}`}>
                            {generateTelegramUrl(link.linkCode)}
                          </code>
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
