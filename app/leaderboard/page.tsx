import { createServerClient } from "@/lib/supabaseClient";
import { Trophy, TrendingUp, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface LeaderboardEntry {
  rank: number;
  twin_id: string;
  score: number;
  total_conversations: number;
  unlocked_conversations: number;
  twin_name?: string;
  user_email?: string;
}

async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const supabase = await createServerClient();

  // Get top 100 twins by score
  const { data: stats, error } = await supabase
    .from("twin_stats")
    .select("twin_id, score, total_conversations, unlocked_conversations")
    .order("score", { ascending: false })
    .limit(100);

  if (error || !stats) {
    console.error("Error fetching leaderboard:", error);
    return [];
  }

  // Get twin details for each stat
  const twinIds = stats.map((s) => s.twin_id);
  const { data: twins } = await supabase
    .from("twins")
    .select("id, profile_json, user_id")
    .in("id", twinIds);

  // Get user emails
  const userIds = twins?.map((t) => t.user_id).filter(Boolean) || [];
  const { data: users } = await supabase
    .from("users")
    .select("id, email")
    .in("id", userIds);

  // Create lookup maps
  const twinMap = new Map(twins?.map((t) => [t.id, t]) || []);
  const userMap = new Map(users?.map((u) => [u.id, u]) || []);

  // Format leaderboard entries
  return stats.map((stat, index) => {
    const twin = twinMap.get(stat.twin_id);
    const user = twin ? userMap.get(twin.user_id) : null;
    const profile = (twin?.profile_json as any) || {};

    return {
      rank: index + 1,
      twin_id: stat.twin_id,
      score: stat.score,
      total_conversations: stat.total_conversations,
      unlocked_conversations: stat.unlocked_conversations,
      twin_name:
        profile.name ||
        profile.summary?.substring(0, 30) ||
        "Anonymous Twin",
      user_email: user?.email || "anonymous",
    };
  });
}

export default async function LeaderboardPage() {
  const leaderboard = await getLeaderboard();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="h-12 w-12 text-yellow-500" />
            <h1 className="text-4xl font-bold">Twin Leaderboard</h1>
          </div>
          <p className="text-muted-foreground text-lg">
            Top twins by unlock rate in the last 30 days
          </p>
        </div>

        {leaderboard.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                No data available yet. Check back soon!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {/* Top 3 Podium */}
            {leaderboard.length >= 3 && (
              <div className="grid grid-cols-3 gap-4 mb-6">
                {/* 2nd Place */}
                <div className="flex flex-col items-center pt-8">
                  <div className="text-2xl font-bold text-gray-400 mb-2">2</div>
                  <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center mb-2">
                    <Trophy className="h-8 w-8 text-gray-500" />
                  </div>
                  <div className="text-sm font-semibold text-center">
                    {leaderboard[1].twin_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {leaderboard[1].score.toFixed(1)}%
                  </div>
                </div>

                {/* 1st Place */}
                <div className="flex flex-col items-center">
                  <div className="text-3xl font-bold text-yellow-500 mb-2">1</div>
                  <div className="w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center mb-2">
                    <Trophy className="h-10 w-10 text-yellow-600" />
                  </div>
                  <div className="text-sm font-semibold text-center">
                    {leaderboard[0].twin_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {leaderboard[0].score.toFixed(1)}%
                  </div>
                </div>

                {/* 3rd Place */}
                <div className="flex flex-col items-center pt-12">
                  <div className="text-xl font-bold text-orange-400 mb-2">3</div>
                  <div className="w-14 h-14 bg-orange-300 rounded-full flex items-center justify-center mb-2">
                    <Trophy className="h-6 w-6 text-orange-500" />
                  </div>
                  <div className="text-sm font-semibold text-center">
                    {leaderboard[2].twin_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {leaderboard[2].score.toFixed(1)}%
                  </div>
                </div>
              </div>
            )}

            {/* Rest of leaderboard */}
            <div className="space-y-2">
              {leaderboard.slice(3).map((entry) => (
                <Card key={entry.twin_id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-2xl font-bold text-muted-foreground w-12">
                          #{entry.rank}
                        </div>
                        <div>
                          <div className="font-semibold">{entry.twin_name}</div>
                          <div className="text-sm text-muted-foreground">
                            {entry.unlocked_conversations} / {entry.total_conversations} unlocked
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        <div className="text-2xl font-bold">
                          {entry.score.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>
            Scores are calculated daily based on unlock rate in the last 30 days
          </p>
        </div>
      </div>
    </div>
  );
}

