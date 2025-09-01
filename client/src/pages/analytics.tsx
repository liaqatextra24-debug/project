import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  TrendingUp, 
  MessageCircle, 
  Clock, 
  Users, 
  CheckCircle,
  Download,
  Calendar
} from "lucide-react";

export default function Analytics() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/analytics/stats"],
    retry: false,
  });

  const { data: chatWidgets, isLoading: widgetsLoading } = useQuery({
    queryKey: ["/api/chat-widgets"],
    retry: false,
  });

  // Mock analytics data - in a real app this would come from the API
  const analyticsData = {
    conversationTrends: [
      { date: "Mon", conversations: 45 },
      { date: "Tue", conversations: 52 },
      { date: "Wed", conversations: 38 },
      { date: "Thu", conversations: 61 },
      { date: "Fri", conversations: 55 },
      { date: "Sat", conversations: 28 },
      { date: "Sun", conversations: 33 },
    ],
    topWidgets: chatWidgets?.slice(0, 5) || [],
    responseTimeData: [
      { hour: "00:00", avgTime: 2.1 },
      { hour: "06:00", avgTime: 1.8 },
      { hour: "12:00", avgTime: 3.2 },
      { hour: "18:00", avgTime: 2.7 },
    ]
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-hidden">
        <header className="bg-card border-b border-border px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Analytics</h2>
              <p className="text-muted-foreground">Track your chatbot performance and customer interactions</p>
            </div>
            <div className="flex items-center space-x-4">
              <Select defaultValue="7days">
                <SelectTrigger className="w-[150px]" data-testid="select-time-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">Last 7 days</SelectItem>
                  <SelectItem value="30days">Last 30 days</SelectItem>
                  <SelectItem value="90days">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" data-testid="button-export-analytics">
                <Download className="w-4 h-4 mr-2" />
                Export Report
              </Button>
            </div>
          </div>
        </header>

        <div className="p-8 overflow-y-auto">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Conversations</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-total-conversations">
                      {statsLoading ? "..." : stats?.totalConversations || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">+12.5%</span>
                  <span className="text-sm text-muted-foreground ml-2">vs last period</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Unique Visitors</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-unique-visitors">
                      1,847
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">+8.2%</span>
                  <span className="text-sm text-muted-foreground ml-2">vs last period</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Resolution Rate</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-resolution-rate">
                      {statsLoading ? "..." : `${stats?.resolutionRate || 0}%`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">+3.2%</span>
                  <span className="text-sm text-muted-foreground ml-2">improvement</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Avg Response Time</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-avg-response-time">
                      {statsLoading ? "..." : `${stats?.avgResponseTime || 0}s`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-amber-500/10 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">-0.5s</span>
                  <span className="text-sm text-muted-foreground ml-2">faster</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Conversation Trends */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5" />
                  <span>Conversation Trends</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-end justify-between space-x-2">
                  {analyticsData.conversationTrends.map((day, index) => (
                    <div key={day.date} className="flex flex-col items-center space-y-2 flex-1">
                      <div 
                        className="bg-primary rounded-t w-full transition-all hover:bg-primary/80"
                        style={{ height: `${(day.conversations / 70) * 100}%`, minHeight: '20px' }}
                        data-testid={`bar-${day.date}`}
                      />
                      <span className="text-xs text-muted-foreground">{day.date}</span>
                      <span className="text-xs font-medium">{day.conversations}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Widget Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Widgets</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {widgetsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
                    </div>
                  ) : analyticsData.topWidgets.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No widgets found</p>
                  ) : (
                    analyticsData.topWidgets.map((widget: any, index: number) => (
                      <div key={widget.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg" data-testid={`widget-performance-${widget.id}`}>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                            <MessageCircle className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{widget.name}</p>
                            <p className="text-sm text-muted-foreground">{widget.website || 'No website'}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-foreground">{Math.floor(Math.random() * 500) + 100}</p>
                          <p className="text-sm text-muted-foreground">conversations</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Customer Satisfaction */}
            <Card>
              <CardHeader>
                <CardTitle>Customer Satisfaction</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">5 Stars</span>
                    <div className="flex-1 mx-3 bg-muted rounded-full h-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{ width: '60%' }} />
                    </div>
                    <span className="text-sm font-medium">60%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">4 Stars</span>
                    <div className="flex-1 mx-3 bg-muted rounded-full h-2">
                      <div className="bg-green-400 h-2 rounded-full" style={{ width: '25%' }} />
                    </div>
                    <span className="text-sm font-medium">25%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">3 Stars</span>
                    <div className="flex-1 mx-3 bg-muted rounded-full h-2">
                      <div className="bg-yellow-400 h-2 rounded-full" style={{ width: '10%' }} />
                    </div>
                    <span className="text-sm font-medium">10%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">2 Stars</span>
                    <div className="flex-1 mx-3 bg-muted rounded-full h-2">
                      <div className="bg-orange-400 h-2 rounded-full" style={{ width: '3%' }} />
                    </div>
                    <span className="text-sm font-medium">3%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">1 Star</span>
                    <div className="flex-1 mx-3 bg-muted rounded-full h-2">
                      <div className="bg-red-400 h-2 rounded-full" style={{ width: '2%' }} />
                    </div>
                    <span className="text-sm font-medium">2%</span>
                  </div>
                </div>
                <div className="mt-6 p-4 bg-muted/30 rounded-lg">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground">4.4</p>
                    <p className="text-sm text-muted-foreground">Average Rating</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Response Times */}
            <Card>
              <CardHeader>
                <CardTitle>Response Times by Hour</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analyticsData.responseTimeData.map((data) => (
                    <div key={data.hour} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{data.hour}</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-20 bg-muted rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full" 
                            style={{ width: `${(data.avgTime / 4) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-12">{data.avgTime}s</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <span className="text-sm font-medium">Peak Hour</span>
                    <span className="text-sm text-muted-foreground">2:00 PM - 3:00 PM</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <span className="text-sm font-medium">Busiest Day</span>
                    <span className="text-sm text-muted-foreground">Thursday</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <span className="text-sm font-medium">Avg Messages/Conv</span>
                    <span className="text-sm text-muted-foreground">8.5</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <span className="text-sm font-medium">AI Resolution Rate</span>
                    <span className="text-sm text-muted-foreground">73%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
